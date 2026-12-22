import type { ApiValue, Layout, LayoutComponent } from "./types.ts";
// Dependencies
import { getDataForComponent, getDefaultTextResources } from "@arkitektum/altinn-studio-custom-components-utils";

// Data
import appFrontendTextKeys from "../../src/data/altinn/app-frontend-text-keys.json";

// Classes
import ValidationMessages from "../../src/classes/system-classes/ValidationMessages.ts";

// Local functions
import { getDataModels, getLayoutCode, getTextResources } from "./localStorage.ts";

// Global functions
import { READ_BY_EVERY_APP, getAltinnAnsweredTextIds } from "../../src/functions/textUsageRules.ts";
import { getFormDataResourceIdPatternsByTagName, instantiateComponent } from "../../src/functions/componentHelpers.ts";
import { getDefaultValueForResource } from "./textResourceGetters.ts";

// The keys app-frontend has texts of its own for, at the version src/data/altinn/app-frontend-text-keys.json was read from.
const APP_FRONTEND_TEXT_KEYS: Set<string> = new Set(appFrontendTextKeys.keys);

// Every id Altinn answers itself, by the rules the package also publishes as dist/textUsageRules.json.
const ALTINN_ANSWERED_TEXT_IDS: Set<string> = new Set(getAltinnAnsweredTextIds(appFrontendTextKeys.keys));

/**
 * Whether a binding on one of Altinn's own components names a text resource rather than being the text itself.
 * app-frontend shows a binding it finds no text resource for as it is, so "Signer", "Prøv igjen" or a URL is literal
 * text. A text resource id is made of parts of letters, digits, "_" and "-", joined by dots, like
 * "resource.fakturamottaker.title".
 *
 * @param {unknown} binding - The binding's value.
 * @returns {boolean}
 */
export function isTextResourceId(binding: unknown): binding is string {
    return typeof binding === "string" && /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)+$/.test(binding);
}

/**
 * Whether app-frontend has a text of its own for an id, such as "general.accessibility", so it needs no text in the
 * app or the package. An app can still have its own text for the id, to replace app-frontend's.
 *
 * @param {string} id - The text resource id.
 * @returns {boolean}
 */
export function isAppFrontendTextKey(id: string) {
    return APP_FRONTEND_TEXT_KEYS.has(id);
}

/**
 * Whether Altinn has a text of its own for an id, or reads it without a component binding it, such as "appName", so
 * no layout needs to name it.
 *
 * @param {string} id - The text resource id.
 * @returns {boolean}
 */
export function isAltinnAnsweredTextId(id: string) {
    return ALTINN_ANSWERED_TEXT_IDS.has(id);
}

/**
 * Adds resource bindings from a custom component's properties to a set of all resource bindings.
 *
 * This function collects resource bindings defined directly in the component's properties,
 * from table columns (if applicable), and from the component's `getResourceBindings` method.
 *
 * @param {Object} componentProps - The properties of the custom component.
 * @param {Set<string>} allResourceBindings - A set containing all collected resource bindings.
 * @returns {void}
 */
function addResourceBindingsFromCustomComponent(componentProps: ApiValue, allResourceBindings: ApiValue) {
    const component = instantiateComponent(componentProps);
    // Add resource bindings added directly to the component
    for (const bindingValue of Object.values(componentProps?.resourceBindings || {})) {
        allResourceBindings.add(bindingValue);
    }

    // Add resource bindings from table columns if applicable
    addTableColumnsResourceBindingsFromCustomComponent(componentProps, allResourceBindings);

    // Add resource bindings from the getResourceBindings function
    // Only some component classes work their bindings out for themselves; the rest carry them as given.
    const resourceBindings = (component as { getResourceBindings?: (props: ApiValue) => ApiValue })?.getResourceBindings?.(componentProps);
    if (resourceBindings && typeof resourceBindings === "object" && !Array.isArray(resourceBindings)) {
        for (const bindingCategory of Object.values(resourceBindings)) {
            if (!bindingCategory || typeof bindingCategory !== "object" || Array.isArray(bindingCategory)) {
                continue;
            }
            for (const bindingValue of Object.values(bindingCategory)) {
                allResourceBindings.add(bindingValue);
            }
        }
    }
}

/**
 * Adds resource binding values from the table columns of a custom component to a provided Set.
 *
 * Iterates over the `tableColumns` property in `componentProps`, and for each column,
 * adds all values from its `resourceBindings` object to the `allResourceBindings` Set.
 *
 * @param {Object} componentProps - The properties of the custom component, potentially containing table columns.
 * @param {Set<string>} allResourceBindings - A Set to which all discovered resource binding values will be added.
 */
function addTableColumnsResourceBindingsFromCustomComponent(componentProps: ApiValue, allResourceBindings: ApiValue) {
    if (componentProps?.tableColumns) {
        for (const tableColumn of Object.values(componentProps.tableColumns) as ApiValue[]) {
            for (const bindingValue of Object.values(tableColumn?.resourceBindings || {})) {
                allResourceBindings.add(bindingValue);
            }
        }
    }
}

/**
 * Adds the text resource id of every ["text", id] expression in a value, at any depth, to a set. app-frontend looks
 * these up when it evaluates the expression, so they are text resources a component uses, wherever in the component
 * the expression sits. The form data a component is read with is not looked through.
 *
 * @param {unknown} value - The component, or a part of it.
 * @param {Set<string>} allResourceBindings - The set to add the ids to.
 */
function addTextExpressionBindings(value: unknown, allResourceBindings: ApiValue) {
    if (Array.isArray(value)) {
        if (value[0] === "text" && typeof value[1] === "string") {
            allResourceBindings.add(value[1]);
        }
        value.forEach((item) => addTextExpressionBindings(item, allResourceBindings));
    } else if (value && typeof value === "object") {
        Object.entries(value).forEach(([key, item]) => {
            if (key !== "formData") {
                addTextExpressionBindings(item, allResourceBindings);
            }
        });
    }
}

/**
 * The text ids a text resource binding can name: the binding itself when it is a string, and every value an `if`
 * expression can give, at any depth. app-frontend looks up whatever such an expression gives as a text id. The
 * strings in its conditions, such as "BEGR" in ["equals", ..., "BEGR"], are compared, never looked up.
 *
 * @param {unknown} bindingValue - The binding's value.
 * @returns {string[]} The ids.
 */
function getPossibleTextIds(bindingValue: unknown): string[] {
    if (typeof bindingValue === "string") {
        return [bindingValue];
    }
    if (Array.isArray(bindingValue) && bindingValue[0] === "if") {
        const results = bindingValue[3] === "else" ? [bindingValue[2], bindingValue[4]] : [bindingValue[2]];
        return results.flatMap(getPossibleTextIds);
    }
    return [];
}

/**
 * Adds the ids in a component's `textResourceBindings` to a set. app-frontend looks these up itself, on Altinn's own
 * components and on custom components alike: a custom component gets the texts as `texts`.
 *
 * @param {Object} componentProps - The properties of the component.
 * @param {Set<string>} allResourceBindings - The set to add the ids to.
 */
function addTextResourceBindings(componentProps: ApiValue, allResourceBindings: ApiValue) {
    for (const bindingValue of Object.values(componentProps?.textResourceBindings ?? {})) {
        getPossibleTextIds(bindingValue).forEach((id) => allResourceBindings.add(id));
    }
}

/**
 * Where Altinn's own components have texts outside `textResourceBindings` that app-frontend looks up as text ids, as the
 * path below the component. `*` is every item of a list or every property. From Altinn's `layout.schema.v1.json`.
 */
const ALTINN_COMPONENT_TEXT_PATHS: string[][] = [
    // Options written in the layout, and options made from a repeating group
    ...["label", "description", "helpText"].flatMap((key) => [
        ["options", "*", key],
        ["source", key]
    ]),
    // Subform
    ["tableColumns", "*", "headerContent"],
    // Tabs
    ["tabs", "*", "title"],
    // Cards
    ["cards", "*", "title"],
    ["cards", "*", "description"],
    ["cards", "*", "footer"],
    // SimpleTable
    ["columns", "*", "header"],
    // List
    ["tableHeaders", "*"],
    // Grid, and the rows around a RepeatingGroup
    ...["rows", "rowsBefore", "rowsAfter"].flatMap((rows) => [
        [rows, "*", "cells", "*", "text"],
        [rows, "*", "cells", "*", "help"]
    ])
];

/**
 * The texts at a path in a value, without the empty ones.
 *
 * @param {unknown} value - The value to read.
 * @param {string[]} path - The path, where `*` is every item of a list or every property.
 * @returns {string[]} The texts.
 */
function getTextsAtPath(value: unknown, path: string[]): string[] {
    const [step, ...rest] = path;
    if (step === undefined) {
        return typeof value === "string" && value.length ? [value] : [];
    }
    if (!value || typeof value !== "object") {
        return [];
    }
    const next = step === "*" ? Object.values(value) : [(value as Record<string, unknown>)[step]];
    return next.flatMap((item) => getTextsAtPath(item, rest));
}

/**
 * Adds every text id one of Altinn's own components can name to a set: its `textResourceBindings`, the texts it has
 * elsewhere, such as an option's label or a tab's title, and its text expressions.
 *
 * @param {Object} componentProps - The properties of the component.
 * @param {Set<string>} allResourceBindings - The set to add the ids to.
 */
function addResourceBindingsFromAltinnComponent(componentProps: ApiValue, allResourceBindings: ApiValue) {
    addTextResourceBindings(componentProps, allResourceBindings);
    for (const path of ALTINN_COMPONENT_TEXT_PATHS) {
        getTextsAtPath(componentProps, path).forEach((text) => allResourceBindings.add(text));
    }
    addTextExpressionBindings(componentProps, allResourceBindings);
}

/**
 * The patterns of the text ids the given components build from the form data, such as the header of each utfall type in
 * custom-grouplist-utfall-svar-type. No layout names those ids, since they depend on the answers.
 *
 * @param {Array<Object>} components - The components to read.
 * @returns {RegExp[]} The patterns.
 */
function getFormDataResourceIdPatterns(components: ApiValue[]): RegExp[] {
    const patterns = getFormDataResourceIdPatternsByTagName();
    return Object.entries(patterns)
        .filter(([tagName]) => components.some((component) => String(component?.tagName).toLowerCase() === tagName))
        .map(([, pattern]) => pattern);
}

/**
 * Returns an array of text resource IDs that are present in the provided text resources
 * but not used in the given set of resource bindings, built from the form data or answered by Altinn itself.
 *
 * @param {Set<string>} allResourceBindings - A set containing all used resource binding IDs.
 * @param {Object} textResources - An object containing text resources, expected to have a `resources` array.
 * @param {Array<{id: string}>} [textResources.resources] - Array of text resource objects, each with an `id` property.
 * @param {RegExp[]} [formDataResourceIdPatterns] - The patterns of the ids the components build from the form data.
 * @returns {string[]} An array of unused text resource IDs.
 */
export function getUnusedResourceBindings(allResourceBindings: ApiValue, textResources: ApiValue, formDataResourceIdPatterns: RegExp[] = []) {
    const unusedResourceBindings = [];
    const textResourceIds = textResources?.resources?.map((res: ApiValue) => res.id) || [];
    for (const resId of textResourceIds) {
        const readByAltinn = resId.startsWith("altinn.") || isAltinnAnsweredTextId(resId);
        const builtFromFormData = formDataResourceIdPatterns.some((pattern) => pattern.test(resId));
        if (!allResourceBindings.has(resId) && !readByAltinn && !builtFromFormData) {
            unusedResourceBindings.push(resId);
        }
    }
    return unusedResourceBindings;
}

/**
 * Returns an array of duplicate text resource IDs from the provided text resources object.
 *
 * @param {Object} textResources - The object containing text resources.
 * @param {Array<{id: string}>} textResources.resources - The array of text resource objects, each with an `id` property.
 * @returns {string[]} An array of resource IDs that appear more than once.
 */
function getDuplicateTextResources(textResources: ApiValue) {
    const duplicateResourceBindings = [];
    const textResourceIds = textResources?.resources?.map((res: ApiValue) => res.id) || [];
    const resourceIdCounts = new Map();
    for (const id of textResourceIds) {
        const currentCount = resourceIdCounts.get(id) || 0;
        resourceIdCounts.set(id, currentCount + 1);
    }
    for (const [resId, count] of resourceIdCounts.entries()) {
        if (count > 1) {
            duplicateResourceBindings.push(resId);
        }
    }
    return duplicateResourceBindings;
}

/**
 * Identifies missing resource bindings and literal values from a list of resource binding IDs.
 *
 * @param {string[]} allResourceBindings - Array of all resource binding IDs to check.
 * @param {Object} textResources - Object containing text resources, expected to have a `resources` array with `id` properties.
 * @param {Object} defaultTextResources - Object containing default text resources, expected to have a `resources` array with `id` properties.
 * @returns {{ missingResourceBindings: string[], literalValues: string[] }}
 *   An object containing:
 *     - missingResourceBindings: IDs not found in either textResources or defaultTextResources and not literal values.
 *     - literalValues: IDs containing spaces, considered as literal values.
 */
export function getMissingResourceBindings(allResourceBindings: ApiValue, textResources: ApiValue, defaultTextResources: ApiValue) {
    const missingResourceBindings: string[] = [];
    const literalValues: string[] = [];
    const textResourceIds = textResources?.resources?.map((res: ApiValue) => res.id) || [];
    const defaultTextResourceIds = defaultTextResources?.map((res: ApiValue) => res.id) || [];
    // Combine text resource IDs from both provided and default text resources without mutating either array
    const textResourceIdSet = new Set([...textResourceIds, ...defaultTextResourceIds]);
    const allResourceBindingsArray = Array.isArray(allResourceBindings) ? allResourceBindings : Array.from(allResourceBindings || []);
    for (const resId of allResourceBindingsArray) {
        if (typeof resId === "string" && resId.length > 0 && !textResourceIdSet.has(resId)) {
            if (resId.includes(" ")) {
                literalValues.push(resId);
                continue;
            }
            missingResourceBindings.push(resId);
        }
    }
    return { missingResourceBindings, literalValues };
}

/**
 * Returns an array of IDs for text resources that have an empty string as their value.
 *
 * @param {Object} textResources - The object containing text resources, expected to have a `resources` array property.
 * @param {Array<{id: string, value: string}>} [textResources.resources] - The array of text resource objects.
 * @returns {string[]} An array of resource IDs where the value is an empty string.
 */
function getTextResourcesWithEmptyValue(textResources: ApiValue) {
    const resourcesWithEmptyValue = [];
    const textResourceEntries = textResources?.resources || [];
    for (const res of textResourceEntries) {
        if (res.value === "") {
            resourcesWithEmptyValue.push(res.id);
        }
    }
    return resourcesWithEmptyValue;
}

/**
 * Extracts and adds resource bindings from a component to the provided resourceBindingsSet.
 *
 * Depending on the component type (custom or Altinn), it delegates to the appropriate handler to add resource bindings. The component is read with its form data taken from `dataModels`, on a copy, so the object passed in is left as it is.
 *
 * @param {Set} resourceBindingsSet - The set to which resource bindings will be added.
 * @param {Object} componentProps - The properties of the component, including tagName, type, and others.
 * @param {string} [componentType="all"] - The type of component to process ("custom", "altinn", or "all").
 * @param {Array} [dataModels=[]] - The data models the component's form data is read from.
 */
export function getResourceBindingsFromComponent(
    resourceBindingsSet: ApiValue,
    componentProps: ApiValue,
    componentType = "all",
    dataModels: ApiValue = []
) {
    const isCustomComponent = componentProps?.tagName?.length && componentProps?.type === "Custom";
    const componentWithData = { ...componentProps, formData: getDataForComponent(componentProps, dataModels) };

    if (isCustomComponent) {
        if (componentType === "custom" || componentType === "all") {
            addResourceBindingsFromCustomComponent(componentWithData, resourceBindingsSet);
        }
        // app-frontend looks up a custom component's textResourceBindings, as it does an Altinn component's.
        if (componentType === "altinn" || componentType === "all") {
            addTextResourceBindings(componentWithData, resourceBindingsSet);
        }
    } else if (!isCustomComponent && (componentType === "altinn" || componentType === "all")) {
        addResourceBindingsFromAltinnComponent(componentWithData, resourceBindingsSet);
    }
}

/**
 * Extracts resource bindings from an array of component properties and adds them to the provided Set.
 *
 * @param {Set} resourceBindingsSet - A Set to collect unique resource bindings.
 * @param {Array<Object>} componentsArray - An array of component property objects to process.
 * @param {string} [componentType="all"] - Optional. The type of components to filter by, "all" by default.
 * @param {Array} [dataModels=[]] - The data models the components' form data is read from.
 * @returns {Set} The updated Set containing all found resource bindings.
 */
export function getResourceBindingsFromComponents(
    resourceBindingsSet: ApiValue,
    componentsArray: ApiValue,
    componentType = "all",
    dataModels: ApiValue = []
) {
    for (const componentProps of componentsArray) {
        getResourceBindingsFromComponent(resourceBindingsSet, componentProps, componentType, dataModels);
    }
    return resourceBindingsSet;
}

/**
 * Extracts resource bindings from a layout and adds them to the provided resourceBindingsSet.
 *
 * @param {Set} resourceBindingsSet - A set to collect resource bindings.
 * @param {Object} layout - The layout object containing component data.
 * @param {string} [componentType="all"] - The type of components to filter by, or "all" for no filtering.
 * @returns {Set} The updated set of resource bindings.
 */
export function getResourceBindingsFromLayout(resourceBindingsSet: ApiValue, layout: Layout | undefined, componentType = "all") {
    const componentsArray = Array.isArray(layout?.layout?.data?.layout) ? layout.layout.data.layout : null;
    if (componentsArray) {
        getResourceBindingsFromComponents(resourceBindingsSet, componentsArray, componentType);
    }
    return resourceBindingsSet;
}

/**
 * Retrieves a set of resource bindings used in the provided applications, optionally filtered by component type.
 *
 * @param {Array<Object>} applications - An array of application objects to extract resource bindings from.
 * @param {string} [componentType="all"] - The type of component to filter resource bindings by. Defaults to "all".
 * @returns {Set<any>} A set containing the resource bindings found in the applications.
 */
export function getResourceBindingsWithUsageFromApplications(applications: ApiValue, componentType = "all") {
    const resourceBindingsSet = new Set();
    for (const application of applications) {
        getResourceBindingsFromLayout(resourceBindingsSet, application, componentType);
    }
    return resourceBindingsSet;
}

/**
 * The texts app-frontend looks up itself in some components: the text resource bindings and other texts of Altinn's own
 * components, a custom component's text resource bindings, and the text expressions on either.
 *
 * @param {Array<Object>} components - The components to read.
 * @returns {Set<unknown>} The texts, each an id or literal text (see isTextResourceId).
 */
function getAltinnTexts(components: ApiValue): Set<unknown> {
    const altinnTexts: Set<unknown> = getResourceBindingsFromComponents(new Set(), components, "altinn");
    components.forEach((component: ApiValue) => addTextExpressionBindings(component, altinnTexts));
    return altinnTexts;
}

/**
 * The ids a layout names that have no text, and the literal texts it has in place of an id. A custom component's binding
 * is an id unless it has a space in it. app-frontend shows a text it finds no resource for as it is, so a text it looks
 * up is only a missing id when it has the shape of one (see isTextResourceId) and Altinn does not answer it itself.
 *
 * @param {Set<unknown>} customBindings - The bindings custom components read.
 * @param {Set<unknown>} altinnTexts - The texts app-frontend looks up, see getAltinnTexts.
 * @param {Object} textResources - The app's text resources.
 * @param {Array<{id: string}>} defaultTextResources - The package's text resources.
 * @returns {{ missingResourceBindings: string[], literalValues: string[] }}
 */
function getMissingTexts(customBindings: Set<unknown>, altinnTexts: Set<unknown>, textResources: ApiValue, defaultTextResources: ApiValue) {
    const { missingResourceBindings, literalValues } = getMissingResourceBindings(customBindings, textResources, defaultTextResources);
    const idsWithText = new Set([...(textResources?.resources ?? []), ...(defaultTextResources ?? [])].map((resource: ApiValue) => resource?.id));
    for (const text of altinnTexts) {
        if (typeof text !== "string" || !text || idsWithText.has(text) || customBindings.has(text) || isAltinnAnsweredTextId(text)) {
            continue;
        }
        (isTextResourceId(text) ? missingResourceBindings : literalValues).push(text);
    }
    return { missingResourceBindings, literalValues };
}

/**
 * Validates resource bindings and text resources used in the application.
 *
 * This function collects all resource bindings from both Altinn and custom components,
 * compares them with the available text resources and default text resources,
 * and returns validation results including unused, missing, duplicate, and empty text resources.
 * Text resources without an id are left out.
 *
 * @returns {Object} validationResults - An object containing the following properties:
 *   @property {Array<string>} unusedResourceBindings - Resource bindings that are not used in text resources.
 *   @property {Array<string>} missingResourceBindings - Resource bindings that are missing from text resources and default text resources.
 *   @property {Array<string>} duplicateTextResources - Text resource keys that are duplicated.
 *   @property {Array<string>} emptyTextResources - Text resource keys that have empty values.
 */
export function validateResources() {
    const componentCode = getLayoutCode();
    // A text still being written can be without an id, and there is nothing to check it by until it has one.
    const textResources = { resources: (getTextResources()?.resources ?? []).filter((res: ApiValue) => typeof res.id === "string") };
    const defaultTextResources = getDefaultTextResources() as ApiValue;

    const normalizedComponentCode = componentCode ?? [];
    const components = Array.isArray(normalizedComponentCode) ? normalizedComponentCode : [componentCode];

    const customBindings = getResourceBindingsFromComponents(new Set(), components, "custom", getDataModels());
    const altinnTexts = getAltinnTexts(components);
    const usedTextIds = new Set([...customBindings, ...altinnTexts]);
    const unusedResourceBindings = getUnusedResourceBindings(usedTextIds, textResources, getFormDataResourceIdPatterns(components));
    const { missingResourceBindings, literalValues } = getMissingTexts(customBindings, altinnTexts, textResources, defaultTextResources?.resources);
    const duplicateTextResources = getDuplicateTextResources(textResources);
    const emptyTextResources = getTextResourcesWithEmptyValue(textResources);
    const validationResults = {
        unusedResourceBindings,
        missingResourceBindings,
        literalValues,
        duplicateTextResources,
        emptyTextResources
    };
    return validationResults;
}

/**
 * Renders validation messages based on the provided validation results.
 *
 * @param {Object} validationResults - The results of the validation process.
 * @param {string[]} validationResults.missingResourceBindings - List of resource IDs that are missing.
 * @param {string[]} validationResults.duplicateTextResources - List of resource IDs that are duplicated.
 * @param {string[]} validationResults.unusedResourceBindings - List of resource IDs that are unused.
 * @param {string[]} validationResults.literalValues - List of resource IDs that are literal values.
 * @param {string[]} validationResults.emptyTextResources - List of resource IDs that are empty.
 * @returns {ValidationMessages} An instance of ValidationMessages containing error, warning, and info messages.
 */
export function renderValidationMessages(validationResults: ApiValue) {
    const validationMessages = new ValidationMessages({
        error: validationResults.missingResourceBindings
            .map((resId: string) => {
                const defaultValue = getDefaultValueForResource(resId);
                if (defaultValue !== null) {
                    return `Missing resource: ${resId}\nDefault value: "${defaultValue}"`;
                }
                return `Missing resource: ${resId}`;
            })
            .concat(validationResults.duplicateTextResources.map((resId: string) => `Duplicate resource: ${resId}`)),
        warning: validationResults.unusedResourceBindings
            .map((resId: string) => `Unused resource: ${resId}`)
            .concat(validationResults.literalValues.map((resId: string) => `Literal value: ${resId}`)),
        info: validationResults.emptyTextResources.map((resId: string) => `Empty resource: ${resId}`)
    });
    return validationMessages;
}

/**
 * Checks if a given resource is used in a component: through a custom component's resource bindings, or through the
 * text resource bindings and other texts of one of Altinn's own components, which since
 * Dibk.Ftpb.Common.AltinnApps 1.9.0 read the package's text resources too.
 *
 * @param {Object} component - The component object to check.
 * @param {Object} resource - The resource object to look for, expected to have an `id` property.
 * @returns {boolean} Returns true if the resource is used in the component, false otherwise.
 */
export function resourceIsUsedInComponent(component: LayoutComponent | undefined, resource: ApiValue) {
    return getComponentTextIds(component).has(resource?.id);
}

/**
 * The text resource bindings of a component: a custom component's resource bindings, text resource bindings and text
 * expressions, or the text resource bindings, other texts (option labels, column headers, tab titles and so on) and text
 * expressions of one of Altinn's own components. A text resource binding can be literal text rather than an id (see isTextResourceId).
 *
 * @param {Object} component - The component.
 * @returns {Set<unknown>} The bindings.
 */
export function getComponentTextIds(component: LayoutComponent | undefined) {
    const isCustomComponent = component?.tagName?.length && component?.type === "Custom";
    const allResourceBindings: Set<unknown> = new Set();
    if (isCustomComponent) {
        addResourceBindingsFromCustomComponent(component, allResourceBindings);
        addTextResourceBindings(component, allResourceBindings);
        addTextExpressionBindings(component, allResourceBindings);
    } else {
        addResourceBindingsFromAltinnComponent(component, allResourceBindings);
    }
    return allResourceBindings;
}

/**
 * Retrieves all components from a layout that use a specified resource.
 *
 * @param {Object} layout - The layout object containing component data.
 * @param {*} resource - The resource to check for usage within components.
 * @returns {Array<Object>} An array of components that use the specified resource.
 */
export function getResourceUsageForLayout(layout: Layout | undefined, resource: ApiValue) {
    const componentsInLayout = Array.isArray(layout?.layout?.data?.layout) ? layout.layout.data.layout : null;
    const componentsUsingResource = [];
    if (componentsInLayout) {
        for (const component of componentsInLayout) {
            if (resourceIsUsedInComponent(component, resource)) {
                componentsUsingResource.push(component);
            }
        }
    }
    return componentsUsingResource;
}

/**
 * Retrieves the usage of a specific resource across multiple layouts.
 *
 * @param {Array<Object>} layouts - An array of layout objects to search through.
 * @param {string} resource - The resource identifier to look for in the layouts.
 * @returns {Array<Object>} An array of objects, each containing:
 *   - {string} appOwner: The owner of the app.
 *   - {string} appName: The name of the app.
 *   - {Array} layouts: Per display layout usage, each containing a `layoutName` and the `componentsUsingResource` list.
 */
export function getResourceUsage(layouts: ApiValue, resource: ApiValue) {
    const appUsageMap: Record<string, ApiValue> = {};
    layouts.forEach((layout: Layout | undefined) => {
        const componentsUsingResource = getResourceUsageForLayout(layout, resource);
        if (componentsUsingResource.length === 0) {
            return;
        }
        const appKey = `${layout!.appOwner}/${layout!.appName}`;
        if (!appUsageMap[appKey]) {
            appUsageMap[appKey] = {
                appOwner: layout!.appOwner,
                appName: layout!.appName,
                layouts: []
            };
        }
        appUsageMap[appKey].layouts.push({
            layoutName: layout!.layoutName,
            ...(layout!.subformAppName ? { subformAppName: layout!.subformAppName } : {}),
            componentsUsingResource
        });
    });
    return Object.values(appUsageMap);
}

/** An app's own text resources by id, and the languages the app has texts in. */
type AppTexts = { languages: string[]; valuesById: Map<string, Record<string, unknown>> };

/**
 * Indexes each app's own text resources by app and id. An app's languages are every language any of its own text
 * resources has a value in, which are the resource.<lang>.json files it ships.
 *
 * @param {Array<Object>} appResourceValues - Each app's own text resources: { appOwner, appName, resourceValues: [{ id, values }] }.
 * @returns {Map<string, AppTexts>} The texts of each app, keyed by "appOwner/appName".
 */
export function getAppTextsByApp(appResourceValues: ApiValue) {
    const appTextsByApp: Map<string, AppTexts> = new Map();
    if (!Array.isArray(appResourceValues)) {
        return appTextsByApp;
    }
    appResourceValues.forEach((app: ApiValue) => {
        const languages: Set<string> = new Set();
        const valuesById: Map<string, Record<string, unknown>> = new Map();
        (Array.isArray(app?.resourceValues) ? app.resourceValues : []).forEach((resource: ApiValue) => {
            if (!resource?.id || typeof resource.values !== "object" || resource.values === null) {
                return;
            }
            Object.keys(resource.values).forEach((language) => languages.add(language));
            valuesById.set(resource.id, resource.values);
        });
        appTextsByApp.set(`${app?.appOwner}/${app?.appName}`, { languages: [...languages], valuesById });
    });
    return appTextsByApp;
}

/**
 * Whether an app's own texts replace a package text resource, so the app never shows the package's value.
 * The app's own resource with the same id wins in -components, even with an empty value, so a resource is
 * replaced when the app has it in every language the app has texts in. A language the app lacks it in falls
 * back to the package's value.
 *
 * @param {AppTexts|undefined} appTexts - The app's own texts, from getAppTextsByApp.
 * @param {string} resourceId - The id of the package text resource.
 * @returns {boolean} True when the app has its own value for the id in each of its languages.
 */
export function appOverridesResource(appTexts: AppTexts | undefined, resourceId: string) {
    const values = appTexts?.valuesById.get(resourceId);
    if (!appTexts || !values || appTexts.languages.length === 0) {
        return false;
    }
    return appTexts.languages.every((language) => Object.prototype.hasOwnProperty.call(values, language));
}

/**
 * Whether an app's own copy of a package text resource repeats the package's text, so removing the copy from the app
 * changes nothing it shows. That holds when the app has the id in at least one language, and in each language it has
 * it in, its value is exactly the package's value in that language.
 *
 * @param {AppTexts|undefined} appTexts - The app's own texts, from getAppTextsByApp.
 * @param {Object} resource - The package text resource: { id, values }.
 * @returns {boolean} True when every value the app gives the id is the package's value.
 */
export function appRepeatsResourceValue(appTexts: AppTexts | undefined, resource: ApiValue) {
    const values = appTexts?.valuesById.get(resource?.id);
    const packageValues = resource?.values;
    if (!values || typeof packageValues !== "object" || packageValues === null) {
        return false;
    }
    const languages = Object.keys(values);
    return languages.length > 0 && languages.every((language) => values[language] === packageValues[language]);
}

/**
 * Returns an array describing the usage of each resource within the provided layouts.
 *
 * Each app usage is marked `overridden` when the app's own texts replace the resource, and a resource whose every
 * app usage is overridden is marked `overriddenEverywhere`: no app shows its value. Each app usage is marked
 * `sameValue` when the app's own copy repeats the package's text, and a resource with any such app usage is marked
 * `overriddenWithSameValue`. An id Altinn reads in every app, such as pdfPreviewText, is used by every app, and an app
 * no layout of which names it is marked `answeredByAltinn`.
 *
 * @param {Object} layouts - The layout definitions to search for resource usage.
 * @param {Array} resources - An array of resource identifiers to check usage for.
 * @param {Array<Object>} [appResourceValues] - Each app's own text resources: { appOwner, appName, resourceValues: [{ id, values }] }.
 * @returns {Array<Object>} An array of objects, each containing a `resource`, its `usage`, `overriddenEverywhere` and `overriddenWithSameValue`.
 */
export function getUsageForResources(layouts: ApiValue, resources: ApiValue, appResourceValues: ApiValue = []) {
    const appTextsByApp = getAppTextsByApp(appResourceValues);
    const apps = Array.isArray(appResourceValues) ? appResourceValues : [];
    return resources.map((resource: ApiValue) => {
        const layoutUsage = getResourceUsage(layouts, resource);
        // Altinn reads such an id in every app, so an app no layout of which names it still uses it.
        const readByAltinnUsage = READ_BY_EVERY_APP.has(resource?.id)
            ? apps
                  .filter(
                      (app: ApiValue) =>
                          !layoutUsage.some((appUsage: ApiValue) => appUsage.appOwner === app?.appOwner && appUsage.appName === app?.appName)
                  )
                  .map((app: ApiValue) => ({ appOwner: app?.appOwner, appName: app?.appName, layouts: [], answeredByAltinn: true }))
            : [];
        const usage = [...layoutUsage, ...readByAltinnUsage].map((appUsage: ApiValue) => {
            const appTexts = appTextsByApp.get(`${appUsage.appOwner}/${appUsage.appName}`);
            return {
                ...appUsage,
                ...(appOverridesResource(appTexts, resource?.id) ? { overridden: true } : {}),
                ...(appRepeatsResourceValue(appTexts, resource) ? { sameValue: true } : {})
            };
        });
        return {
            resource,
            usage,
            overriddenEverywhere: usage.length > 0 && usage.every((appUsage: ApiValue) => appUsage.overridden === true),
            overriddenWithSameValue: usage.some((appUsage: ApiValue) => appUsage.sameValue === true)
        };
    });
}

/**
 * The text resource ids Altinn's own components and text expressions bind that neither the package nor any custom
 * component's resource bindings account for. Only bindings that are text resource ids count (see isTextResourceId),
 * and the ids Altinn answers itself, such as appName and app-frontend's own texts, are left out. Whether an app has its own text for an id is for getUsageForMissingResources to tell.
 *
 * @param {Array<Object>} layouts - The layouts to read, one entry per layout.
 * @param {Array<{id: string}>} defaultTextResources - The package's text resources.
 * @param {Set<string>} customResourceBindings - The ids custom components bind, which are checked as custom bindings.
 * @returns {string[]} The ids, in the order they were first found.
 */
export function getMissingAltinnResourceBindings(layouts: ApiValue, defaultTextResources: ApiValue, customResourceBindings: Set<unknown>) {
    const packageIds = new Set((Array.isArray(defaultTextResources) ? defaultTextResources : []).map((resource: ApiValue) => resource?.id));
    const altinnResourceBindings = getResourceBindingsWithUsageFromApplications(layouts, "altinn");
    // A text expression is looked up by app-frontend whatever component it sits on, so a custom component's count too.
    for (const layout of layouts ?? []) {
        for (const component of Array.isArray(layout?.layout?.data?.layout) ? layout.layout.data.layout : []) {
            if (component?.tagName?.length && component?.type === "Custom") {
                addTextExpressionBindings(component, altinnResourceBindings);
            }
        }
    }
    return [...altinnResourceBindings].filter(
        (binding): binding is string =>
            isTextResourceId(binding) && !isAltinnAnsweredTextId(binding) && !customResourceBindings.has(binding) && !packageIds.has(binding)
    );
}

/**
 * A text's values by language in a fixed order, so two texts can be compared as a string.
 *
 * @param {Object} values - The values by language.
 * @returns {string} The key.
 */
export function textValuesKey(values: Record<string, unknown>) {
    return JSON.stringify(Object.entries(values).sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * The usage of the ids the package does not have, one row per id and value. The apps that name an id and have no
 * text for it share one "missing" row, and the apps that have their own text for it share a "localValue" row per value
 * they give, compared in every language. Each app is listed once, with every layout that names the id.
 *
 * @param {Array<Object>} layouts - The layouts to read, one entry per layout.
 * @param {string[]} missingResourceBindings - The ids the package does not have.
 * @param {Array<Object>} appResourceValues - Each app's own text resources: { appOwner, appName, resourceValues: [{ id, values }] }.
 * @returns {Object} An object containing:
 *   - {Array} missingResourcesUsage: One row per id, for the apps with no text for it.
 *   - {Array} missingResourcesWithLocalValueUsage: One row per id and value, for the apps with their own text for it.
 */
export function getUsageForMissingResources(layouts: ApiValue, missingResourceBindings: ApiValue, appResourceValues: ApiValue) {
    const appTextsByApp = getAppTextsByApp(appResourceValues);
    const missingResourcesUsage: ApiValue[] = [];
    const missingResourcesWithLocalValueUsage: ApiValue[] = [];
    missingResourceBindings.forEach((id: string) => {
        const appsWithoutText: ApiValue[] = [];
        const rowsByValue: Map<string, ApiValue> = new Map();
        getResourceUsage(layouts, { id }).forEach((appUsage: ApiValue) => {
            const values = appTextsByApp.get(`${appUsage.appOwner}/${appUsage.appName}`)?.valuesById.get(id);
            if (!values) {
                appsWithoutText.push(appUsage);
                return;
            }
            const key = textValuesKey(values);
            if (!rowsByValue.has(key)) {
                rowsByValue.set(key, { resource: { id, values }, usage: [], presence: "localValue" });
            }
            rowsByValue.get(key).usage.push(appUsage);
        });
        if (appsWithoutText.length > 0) {
            missingResourcesUsage.push({ resource: { id }, usage: appsWithoutText, presence: "missing" });
        }
        missingResourcesWithLocalValueUsage.push(...rowsByValue.values());
    });
    return { missingResourcesUsage, missingResourcesWithLocalValueUsage };
}
