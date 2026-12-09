import type { ApiValue, LayoutComponent } from "./types.ts";
/**
 * Filters an array of resource objects based on the specified filter value.
 *
 * @param {Array<Object>} resources - The array of resource objects to filter.
 * @param {string} filterValue - The filter criteria. Can be one of:
 *   - "unused": Returns resources with no usage, other than those the package itself shows (usedByPackage), and the texts apps have on their own that at least one of those apps does not name.
 *   - "overridden": Returns resources every app using them replaces with its own text.
 *   - "overridden-with-same-value": Returns resources some app using them has its own copy of with the same text.
 *   - "used-once": Returns the package's resources used by exactly one app.
 *   - "with-duplicates": Returns resources that have duplicate values.
 *   - "missing": Returns the ids layouts name that neither the package nor the app has a text for.
 *   - "missing-with-local-value": Returns resources that are missing but have a local value.
 *   - "missing-nb-translations": Returns the package's resources missing Norwegian Bokmål translations.
 *   - "missing-nn-translations": Returns the package's resources missing Norwegian Nynorsk translations.
 *   - "missing-en-translations": Returns the package's resources missing English translations.
 *   - "deprecated": Returns resources that are deprecated.
 *   - "local": Returns the texts apps have that the package does not.
 *   - "local-with-shared-duplicate": Returns those of them with the same value as one of the package's resources.
 *   - "all", or anything else: Returns every resource.
 * @returns {Array<Object>} The filtered array of resources.
 */
export function filterResources(resources: ApiValue, filterValue: string) {
    // The package's own resources are the rows with no presence. Missing ids and apps' own texts are not the
    // package's, so the checks of the package's resources leave them out.
    const isPackageResource = (res: ApiValue) => !res?.presence;
    switch (filterValue) {
        case "unused":
            return resources.filter((res: ApiValue) =>
                res?.presence === "local"
                    ? res?.usage?.some((usage: ApiValue) => usage?.unused === true)
                    : res?.usage?.length === 0 && res?.resource?.usedByPackage !== true
            );
        case "overridden":
            return resources.filter((res: ApiValue) => res?.overriddenEverywhere === true);
        case "overridden-with-same-value":
            return resources.filter((res: ApiValue) => res?.overriddenWithSameValue === true);
        case "used-once":
            return resources.filter((res: ApiValue) => res?.usage?.length === 1 && isPackageResource(res));
        case "with-duplicates":
            return resources.filter((res: ApiValue) => getResourcesWithSameValue(resources, res).length > 0);
        case "deprecated":
            return resources.filter((res: ApiValue) => res?.resource?.replacedWithId?.length > 0);
        case "missing":
            return resources.filter((res: ApiValue) => res?.presence === "missing");
        case "missing-with-local-value":
            return resources.filter((res: ApiValue) => res?.presence === "localValue");
        case "local":
            return resources.filter((res: ApiValue) => res?.presence === "local");
        case "local-with-shared-duplicate":
            return resources.filter((res: ApiValue) => res?.presence === "local" && getResourcesWithSameValue(resources, res).length > 0);
        case "missing-nb-translations":
            return resources.filter((res: ApiValue) => !res?.resource?.values?.nb && isPackageResource(res));
        case "missing-nn-translations":
            return resources.filter((res: ApiValue) => !res?.resource?.values?.nn && isPackageResource(res));
        case "missing-en-translations":
            return resources.filter((res: ApiValue) => !res?.resource?.values?.en && isPackageResource(res));
        default:
            return resources;
    }
}

/**
 * The form filter value selecting an app's main form, as opposed to one of its subforms. The colon keeps it from ever
 * matching a subform app's name, which is what every other form filter value is.
 */
export const MAIN_FORM_FILTER_VALUE = ":main";

/**
 * Whether a layout is the form a form filter value selects.
 *
 * @param {Object} layout - A layout usage entry, carrying `subformAppName` when it is a subform an app carries.
 * @param {string} form - `MAIN_FORM_FILTER_VALUE` for the main form, otherwise the subform app's name.
 * @returns {boolean} True if the layout is the selected form.
 */
export function isSelectedForm(layout: ApiValue, form: string) {
    return form === MAIN_FORM_FILTER_VALUE ? !layout?.subformAppName : layout?.subformAppName === form;
}

/**
 * Filters a list of resources to include only those used by a specific application, and optionally in a specific form.
 *
 * An application is identified by the combination of its owner and name, since the same app name can exist under
 * different owners. When both are falsy any application matches; when only one is provided, only that field is matched.
 *
 * The form is matched within the same application usage, so an app and a subform together select the resources that
 * app uses in that subform, not the ones it uses anywhere while some app uses them in the subform.
 *
 * @param {Array<Object>} resources - The array of resource objects to filter.
 * @param {string} appOwner - The owner of the application to filter resources by.
 * @param {string} appName - The name of the application to filter resources by.
 * @param {string} [form] - `MAIN_FORM_FILTER_VALUE`, a subform app's name, or falsy for every form.
 * @returns {Array<Object>} The filtered array of resources used by the specified application and form.
 */
export function filterResourcesByApplication(resources: ApiValue, appOwner: string | undefined, appName: string | undefined, form?: string) {
    if (!appOwner && !appName && !form) {
        return resources;
    }
    return resources.filter((res: ApiValue) => {
        return res?.usage?.some(
            (usage: ApiValue) =>
                (!appOwner || usage.appOwner === appOwner) &&
                (!appName || usage.appName === appName) &&
                (!form || usage.layouts?.some((layout: ApiValue) => isSelectedForm(layout, form)))
        );
    });
}

/**
 * The usage filters that, with an app chosen, read that app's own usage rather than every app's: the flag on its
 * usage each one reads. Each app's own copy of a text is its own, so only its own flag says whether the filter holds
 * for it.
 */
const APP_USAGE_FLAGS: Record<string, string> = {
    unused: "unused",
    overridden: "overridden",
    "overridden-with-same-value": "sameValue"
};

/**
 * The flag a usage filter reads on the chosen app's usage, for the filters that read that app's own usage.
 *
 * @param {string} filterValue - The usage filter.
 * @returns {string|undefined} The flag, or undefined for a filter that reads every app.
 */
export function getAppUsageFlag(filterValue: string): string | undefined {
    return APP_USAGE_FLAGS[filterValue];
}

/**
 * Keeps the resources whose usage by the chosen app carries a flag: `unused` on a text the app has on its own that
 * nothing in it names, `overridden` where the app's own texts replace a package resource, and `sameValue` where its
 * own copy repeats the package's text.
 *
 * @param {Array<Object>} resources - The resources to filter.
 * @param {string} flag - The flag to look for, as getAppUsageFlag answers it.
 * @param {string} appOwner - The owner of the chosen app, or falsy for any.
 * @param {string} appName - The name of the chosen app, or falsy for any.
 * @returns {Array<Object>} The resources the chosen app's usage carries the flag on.
 */
export function filterResourcesByAppUsageFlag(resources: ApiValue, flag: string, appOwner: string | undefined, appName: string | undefined) {
    return resources.filter((res: ApiValue) =>
        res?.usage?.some(
            (usage: ApiValue) => usage?.[flag] === true && (!appOwner || usage.appOwner === appOwner) && (!appName || usage.appName === appName)
        )
    );
}

/**
 * Filters an array of text resource objects based on a text input and a matching criterion.
 *
 * @param {Array<Object>} resources - The array of resource objects to filter.
 * @param {string} textFilter - The text input to filter resources by.
 * @param {'id'|'value'} matchBy - The property to match the filter against ('id' or 'value').
 * @returns {Array<Object>} The filtered array of resource objects.
 */
export function filterTextResourcesByTextInput(resources: ApiValue, textFilter: string, matchBy: string) {
    if (!textFilter?.length) {
        return resources;
    }
    const lowerCaseTextFilter = textFilter.toLowerCase();
    return resources.filter((res: ApiValue) => {
        if (matchBy === "id") {
            return res?.resource?.id?.toString().toLowerCase().includes(lowerCaseTextFilter);
        } else if (matchBy === "value") {
            return Object.values(res?.resource?.values || {}).some((value: ApiValue) =>
                value?.toString().toLowerCase().includes(lowerCaseTextFilter)
            );
        }
        return false;
    });
}

/**
 * Returns an array of resources from the given list that have the same `resource.values.nb`
 * as the specified resource, but a different `resource.id`.
 *
 * For one of the package's resources and for a text an app has on its own (presence "local"), only the package's
 * resources count: those are the shared texts that could be used instead. For an app's own text for a missing id
 * (presence "localValue"), the other such texts and missing ids count too, but never a text an app has on its own.
 *
 * @param {Array<Object>} resources - The array of resource objects to search through.
 * @param {Object} resource - The resource object to compare against.
 * @returns {Array<Object>} An array of resources matching the criteria, or an empty array if none found.
 */
export function getResourcesWithSameValue(resources: ApiValue, resource: ApiValue) {
    return Array.isArray(resources) && resources.length > 0
        ? resources.filter((res: ApiValue) => {
              return (
                  resource?.resource?.values?.nb?.length > 0 &&
                  res?.resource?.values?.nb === resource?.resource?.values?.nb &&
                  res?.resource?.id !== resource?.resource?.id &&
                  (resource?.presence === "localValue" ? res?.presence !== "local" : !res?.presence)
              );
          })
        : [];
}

/**
 * Tag names of the base components. Source of truth: the directories under src/components/base-components.
 * Any component that is neither a base nor a layout component is treated as a data component (the catch-all),
 * so only these two smaller sets need to be listed explicitly.
 */
const BASE_COMPONENT_TAG_NAMES = [
    "custom-description-list",
    "custom-divider",
    "custom-feedback",
    "custom-field",
    "custom-header",
    "custom-list",
    "custom-matrix",
    "custom-paragraph",
    "custom-summation",
    "custom-table"
];

/**
 * Tag names of the layout components. Source of truth: the directories under src/components/layout-components
 * (their tag names are the directory name prefixed with "custom-").
 */
const LAYOUT_COMPONENT_TAG_NAMES = [
    "custom-dispensasjon",
    "custom-dispensasjonsvarsel",
    "custom-endring-av-rolle-i-byggesaken",
    "custom-gjennomfoeringsplan",
    "custom-gjenpart-nabovarsel"
];

/**
 * Resolves the category of a component from its tag name.
 *
 * @param {string} tagName - The component tag name (e.g. "custom-field").
 * @returns {"base"|"layout"|"data"} The component category. Anything not explicitly a base or layout component is "data".
 */
export function getComponentType(tagName: string) {
    if (BASE_COMPONENT_TAG_NAMES.includes(tagName)) {
        return "base";
    }
    if (LAYOUT_COMPONENT_TAG_NAMES.includes(tagName)) {
        return "layout";
    }
    return "data";
}

/**
 * Filters an array of component usage objects based on how many times each component is used.
 *
 * @param {Array<Object>} components - The array of component usage objects, each with a `usages` array.
 * @param {string} filterValue - The filter criteria. Can be one of:
 *   - "unused": Returns components with no usages.
 *   - "used-once": Returns components used exactly once.
 *   - "all": Returns all components (default).
 * @returns {Array<Object>} The filtered array of components.
 */
export function filterComponentsByUsage(components: LayoutComponent[] | undefined, filterValue: string) {
    switch (filterValue) {
        case "unused":
            return components!.filter((component: LayoutComponent | undefined) => (component?.usages?.length || 0) === 0);
        case "used-once":
            return components!.filter((component: LayoutComponent | undefined) => (component?.usages?.length || 0) === 1);
        default:
            return components;
    }
}

/**
 * Filters a list of components to include only those used by a specific application, and optionally in a specific form.
 *
 * An application is identified by the combination of its owner and name. When both are falsy any application matches;
 * when only one is provided, only that field is matched. The form is matched on the same usage as the application.
 *
 * @param {Array<Object>} components - The array of component usage objects to filter.
 * @param {string} appOwner - The owner of the application to filter components by.
 * @param {string} appName - The name of the application to filter components by.
 * @param {string} [form] - `MAIN_FORM_FILTER_VALUE`, a subform app's name, or falsy for every form.
 * @returns {Array<Object>} The filtered array of components used by the specified application and form.
 */
export function filterComponentsByApplication(
    components: LayoutComponent[] | undefined,
    appOwner: string | undefined,
    appName: string | undefined,
    form?: string
) {
    if (!appOwner && !appName && !form) {
        return components;
    }
    return components!.filter((component: LayoutComponent | undefined) => {
        return component?.usages?.some(
            (usage: ApiValue) =>
                (!appOwner || usage.appOwner === appOwner) && (!appName || usage.appName === appName) && (!form || isSelectedForm(usage, form))
        );
    });
}

/**
 * Filters a list of components by their category ("base", "data" or "layout").
 *
 * @param {Array<Object>} components - The array of component usage objects to filter.
 * @param {string} type - The component category to keep. When falsy, all components are returned.
 * @returns {Array<Object>} The filtered array of components.
 */
export function filterComponentsByType(components: LayoutComponent[] | undefined, type: string) {
    if (!type) {
        return components;
    }
    return components!.filter((component: LayoutComponent | undefined) => getComponentType(component?.tagName as string) === type);
}

/**
 * Filters an array of components based on a text input and a matching criterion.
 *
 * @param {Array<Object>} components - The array of component usage objects to filter.
 * @param {string} textFilter - The text input to filter components by.
 * @param {'tag'|'id'} matchBy - Whether to match against the component tag name ('tag') or the ids of its usages ('id').
 * @returns {Array<Object>} The filtered array of components.
 */
export function filterComponentsByTextInput(components: LayoutComponent[] | undefined, textFilter: string, matchBy: string) {
    if (!textFilter?.length) {
        return components;
    }
    const lowerCaseTextFilter = textFilter.toLowerCase();
    return components!.filter((component: LayoutComponent | undefined) => {
        if (matchBy === "id") {
            return component?.usages?.some((usage: ApiValue) => usage?.id?.toString().toLowerCase().includes(lowerCaseTextFilter));
        }
        return component?.tagName?.toString().toLowerCase().includes(lowerCaseTextFilter);
    });
}
