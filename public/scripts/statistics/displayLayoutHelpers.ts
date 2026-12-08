import type { ApiValue, DisplayLayoutEntry, FlattenedLayout } from "../types.ts";
import { MAIN_FORM_FILTER_VALUE } from "../filters.ts";

/**
 * The app entries the API answered with, or none when what is stored is not a list. Each app carries its own subform
 * layouts in `subForms`.
 *
 * @param {Array<Object>} displayLayouts - The app display layout entries the API answered with.
 * @returns {Array<Object>} The entries.
 */
export function getAppEntries(displayLayouts: DisplayLayoutEntry[] | undefined): DisplayLayoutEntry[] {
    return Array.isArray(displayLayouts) ? displayLayouts : [];
}

/**
 * Flattens app display layout entries into one entry per display layout.
 *
 * Each app entry may hold several named display layouts in its `displayLayouts` array. This helper expands those into
 * individual per-layout entries, tagging each with its `layoutName`, so that the per-layout aggregators
 * (component usage, resource usage) can process them uniformly.
 *
 * The subforms an app carries in its `subForms` array are expanded too, one entry each, credited to that app and named
 * after the subform app. These are the layouts fetched from the app's own repository, so they are what the app actually
 * uses. A subform whose layout could not be fetched is left out, since there is nothing in it to count.
 *
 * @param {Array<Object>} displayLayouts - The array of app display layout entries.
 * @returns {Array<Object>} An array of per-layout entries, each with `appOwner`, `appName`, `dataType`, `layoutName`,
 *   `layout`, and for a subform its `subformAppName`.
 */
export function flattenAppLayouts(displayLayouts: DisplayLayoutEntry[] | undefined) {
    return getAppEntries(displayLayouts).flatMap((entry: ApiValue) => {
        const mainLayouts = (Array.isArray(entry?.displayLayouts) ? entry.displayLayouts : []).map((displayLayout: FlattenedLayout | undefined) => ({
            appOwner: entry.appOwner,
            appName: entry.appName,
            dataType: entry.dataType,
            layoutName: displayLayout!.name,
            path: displayLayout!.path,
            layout: displayLayout!.layout
        }));
        const subformLayouts = (Array.isArray(entry.subForms) ? entry.subForms : [])
            .filter((subForm: ApiValue) => subForm?.layout)
            .map((subForm: ApiValue) => ({
                appOwner: entry.appOwner,
                appName: entry.appName,
                dataType: subForm.dataType,
                subformAppName: subForm.appName,
                layoutName: subForm.appName,
                layout: subForm.layout
            }));
        return [...mainLayouts, ...subformLayouts];
    });
}

/**
 * Flattens the form pages of app entries into one entry per page, like flattenAppLayouts does for display layouts.
 *
 * Form pages are the pages with no custom component, answered in each app entry's `formLayouts`. The same page name
 * recurs across layout sets (every PDF set has its ServiceTaskFailed), so each is named after its set as well.
 *
 * @param {Array<Object>} displayLayouts - The array of app display layout entries.
 * @returns {Array<Object>} An array of per-page entries, each with `appOwner`, `appName`, `dataType`, `layoutName`, `path` and `layout`.
 */
export function flattenFormLayouts(displayLayouts: DisplayLayoutEntry[] | undefined): FlattenedLayout[] {
    return getAppEntries(displayLayouts).flatMap((entry: ApiValue) =>
        (Array.isArray(entry?.formLayouts) ? entry.formLayouts : []).map((formLayout: ApiValue) => ({
            appOwner: entry.appOwner,
            appName: entry.appName,
            dataType: entry.dataType,
            layoutName: formLayout?.layoutSet ? `${formLayout.layoutSet}/${formLayout.name}` : formLayout?.name,
            path: formLayout?.path,
            layout: formLayout?.layout
        }))
    );
}

/**
 * Turns the other files of each app that bind text resources into layout entries, so the text resource checks read
 * them the way they read a page: the footer as one entry whose components are its items, each with its title and
 * target as text resource bindings, each option list as one entry holding a single component with its options, and
 * the process as one entry with a component per PDF file name key its process.bpmn names.
 *
 * @param {Array<Object>} displayLayouts - The array of app display layout entries.
 * @returns {Array<Object>} An array of entries like flattenFormLayouts answers, named "footer", "options/<id>" and "process".
 */
export function flattenTextSources(displayLayouts: DisplayLayoutEntry[] | undefined): FlattenedLayout[] {
    return getAppEntries(displayLayouts).flatMap((entry: ApiValue) => {
        const app = { appOwner: entry.appOwner, appName: entry.appName, dataType: entry.dataType };
        const footer = Array.isArray(entry?.footer)
            ? [
                  {
                      ...app,
                      layoutName: "footer",
                      path: "App/ui/footer.json",
                      layout: {
                          data: {
                              layout: entry.footer.map((item: ApiValue, index: number) => ({
                                  id: `footer-${index + 1}`,
                                  type: "Footer",
                                  textResourceBindings: Object.fromEntries(
                                      ["title", "target"].filter((key) => typeof item?.[key] === "string").map((key) => [key, item[key]])
                                  )
                              }))
                          }
                      }
                  }
              ]
            : [];
        const optionLists = (Array.isArray(entry?.optionLists) ? entry.optionLists : []).map((optionList: ApiValue) => ({
            ...app,
            layoutName: `options/${optionList?.id}`,
            path: optionList?.path,
            layout: { data: { layout: [{ id: optionList?.id, type: "OptionList", options: optionList?.options }] } }
        }));
        const processKeys = Array.isArray(entry?.processTextResourceKeys)
            ? entry.processTextResourceKeys.filter((key: unknown) => typeof key === "string")
            : [];
        const process = processKeys.length
            ? [
                  {
                      ...app,
                      layoutName: "process",
                      path: "App/config/process/process.bpmn",
                      layout: {
                          data: {
                              layout: processKeys.map((key: string, index: number) => ({
                                  id: `pdf-${index + 1}`,
                                  type: "PdfConfig",
                                  textResourceBindings: { filenameTextResourceKey: key }
                              }))
                          }
                      }
                  }
              ]
            : [];
        return [...footer, ...optionLists, ...process];
    });
}

/**
 * The options for a form filter: every form, the main form, and each subform the selected app carries.
 *
 * With no app selected, the subforms are those carried by any app, so a subform can be followed across every app that
 * uses it. Each subform is offered once, in alphabetical order, labelled as the Display layouts page labels it.
 *
 * @param {Array<Object>} displayLayouts - The app/subform display layout entries the API answered with.
 * @param {string} [appOwner] - The owner of the selected app, if any.
 * @param {string} [appName] - The name of the selected app, if any.
 * @returns {Array<{ value: string, text: string }>} The options, "All forms" first.
 */
export function getFormFilterOptions(displayLayouts: DisplayLayoutEntry[] | undefined, appOwner?: string, appName?: string) {
    const apps = (Array.isArray(displayLayouts) ? displayLayouts : []).filter(
        (entry: DisplayLayoutEntry) => (!appOwner || entry?.appOwner === appOwner) && (!appName || entry?.appName === appName)
    );
    const subformAppNames: Set<string> = new Set(
        apps
            .flatMap((entry: DisplayLayoutEntry) => (Array.isArray(entry?.subForms) ? entry.subForms : []))
            .map((subForm: ApiValue) => subForm?.appName)
            .filter(Boolean)
    );
    return [
        { value: "", text: "All forms" },
        { value: MAIN_FORM_FILTER_VALUE, text: "Main form" },
        ...[...subformAppNames]
            .sort((a, b) => a.localeCompare(b))
            .map((subformAppName) => ({ value: subformAppName, text: `${subformAppName} (subform)` }))
    ];
}

/**
 * Replaces a select's options, keeping the current choice when it is still offered and falling back to the first
 * option when it is not.
 *
 * @param {HTMLSelectElement} selectElement - The select to fill.
 * @param {Array<{ value: string, text: string }>} options - The options to offer.
 * @param {string} selectedValue - The value to keep selected if it is among the options.
 * @returns {string} The value that ended up selected.
 */
export function setSelectOptions(selectElement: HTMLSelectElement, options: { value: string; text: string }[], selectedValue: string) {
    selectElement.replaceChildren(
        ...options.map((option) => {
            const optionElement = document.createElement("option");
            optionElement.value = option.value;
            optionElement.textContent = option.text;
            return optionElement;
        })
    );
    selectElement.value = options.some((option) => option.value === selectedValue) ? selectedValue : (options[0]?.value ?? "");
    return selectElement.value;
}

/**
 * Selects a stored value in a select whose options are already in place, or the fallback when it is not one of them.
 *
 * Used where a page is drawn again with the choices made before: a choice that is no longer offered, such as an app
 * that has gone, falls back rather than leaving the select showing one thing while the list is filtered by another.
 *
 * @param {HTMLSelectElement} selectElement - The select, with its options.
 * @param {string|undefined} storedValue - The value chosen before.
 * @param {string} fallbackValue - The value to select when the stored one is not offered.
 * @returns {string} The value that ended up selected.
 */
export function selectStoredOption(selectElement: HTMLSelectElement, storedValue: string | undefined, fallbackValue: string) {
    const offered = Array.from(selectElement.options).some((option) => option.value === storedValue);
    selectElement.value = offered ? (storedValue as string) : fallbackValue;
    return selectElement.value;
}
