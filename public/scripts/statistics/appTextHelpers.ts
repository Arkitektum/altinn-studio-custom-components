import type { ApiValue, FlattenedLayout, LayoutComponent } from "../types.ts";
import { getComponentTextIds, isAltinnAnsweredTextId, textValuesKey } from "../validators.ts";
import { getFormDataResourceIdPatternsByTagName } from "../../../src/functions/componentHelpers.ts";

/**
 * How an app stands with a text it has that the package does not:
 * - used: a component, the footer, an option list or the process names it, or a component the app places builds it from
 *   the form data.
 * - unused: nothing names it.
 * - altinn: nothing names it, and the id is one Altinn reads or has a text of its own for, such as the name of one of
 *   the app's pages, which Altinn shows as that page's title.
 */
export type AppTextStatus = "used" | "unused" | "altinn";

/** One layout of an app, and the components in it that name a text id. */
export interface AppTextLayoutUsage {
    layoutName: string;
    subformAppName?: string;
    componentsUsingResource: LayoutComponent[];
}

/** One app's text for an id, and where the app names the id. */
export interface AppTextApp {
    appOwner: string;
    appName: string;
    status: AppTextStatus;
    /** The app's values by language. */
    values: Record<string, unknown>;
    /** The index of the value in the entry's variants. */
    variant: number;
    layouts: AppTextLayoutUsage[];
}

/** One value an id has in the apps, and the apps that give it. */
export interface AppTextVariant {
    values: Record<string, unknown>;
    apps: string[];
}

/** A text id the package does not have, with each app that has a text for it. */
export interface AppTextEntry {
    id: string;
    apps: AppTextApp[];
    /** The values the apps give the id, the value most apps give first. */
    variants: AppTextVariant[];
}

/** An app as `owner/name`. */
export function appTextAppKey(app: { appOwner?: string; appName?: string }): string {
    return `${app.appOwner}/${app.appName}`;
}

/** A page's name from its file's path, `App/ui/<set>/layouts/<page>.json`. Undefined for any other file. */
const PAGE_PATH_PATTERN = /\/layouts\/([^/]+)\.json$/;

/**
 * The names of each app's pages, read from the paths of its layouts. Altinn shows the text whose id is a page's name as
 * that page's title, in the navigation, the browser tab and summaries, so no layout names it.
 *
 * @param {Array<Object>} layouts - The layouts to read. The footer, option lists and process have no page path.
 * @returns {Map} For each app key, its page names.
 */
function getPageNamesByApp(layouts: FlattenedLayout[] | undefined) {
    const pageNamesByApp: Map<string, Set<string>> = new Map();
    for (const layout of layouts ?? []) {
        const pageName = PAGE_PATH_PATTERN.exec(layout?.path ?? "")?.[1];
        if (!pageName) continue;
        const appKey = appTextAppKey(layout);
        if (!pageNamesByApp.has(appKey)) pageNamesByApp.set(appKey, new Set());
        pageNamesByApp.get(appKey)!.add(pageName);
    }
    return pageNamesByApp;
}

/** Where an app places a component that builds text ids from its form data, and the pattern of those ids. */
interface FormDataTextUsage {
    pattern: RegExp;
    layouts: AppTextLayoutUsage[];
}

/**
 * Finds, for each app, the components it places that build text ids from the form data, such as the header of each
 * utfall type in custom-grouplist-utfall-svar-type. No layout names those ids, since they depend on the answers.
 *
 * @param {Array<Object>} layouts - The layouts to read.
 * @returns {Map} For each app key, one entry per such tag name it places, with the layouts it is placed in.
 */
function getFormDataTextUsageByApp(layouts: FlattenedLayout[] | undefined) {
    const patterns = getFormDataResourceIdPatternsByTagName();
    const usageByApp: Map<string, Map<string, FormDataTextUsage>> = new Map();
    for (const layout of layouts ?? []) {
        const components = Array.isArray(layout?.layout?.data?.layout) ? layout.layout.data.layout : [];
        for (const component of components) {
            const tagName = typeof component?.tagName === "string" ? component.tagName.toLowerCase() : "";
            const pattern = Object.hasOwn(patterns, tagName) ? patterns[tagName] : undefined;
            if (!pattern) continue;
            const appKey = appTextAppKey(layout);
            if (!usageByApp.has(appKey)) usageByApp.set(appKey, new Map());
            const usageByTagName = usageByApp.get(appKey)!;
            if (!usageByTagName.has(tagName)) usageByTagName.set(tagName, { pattern, layouts: [] });
            const usage = usageByTagName.get(tagName)!;
            let layoutUsage = usage.layouts.find(
                (candidate) => candidate.layoutName === (layout.layoutName ?? "") && candidate.subformAppName === layout.subformAppName
            );
            if (!layoutUsage) {
                layoutUsage = {
                    layoutName: layout.layoutName ?? "",
                    ...(layout.subformAppName ? { subformAppName: layout.subformAppName } : {}),
                    componentsUsingResource: []
                };
                usage.layouts.push(layoutUsage);
            }
            layoutUsage.componentsUsingResource.push(component);
        }
    }
    return usageByApp;
}

/**
 * Indexes, for each app, the text ids its layouts name, with the layouts and components that name them.
 *
 * @param {Array<Object>} layouts - The layouts to read, one entry per layout, the footer, the option lists and the process included.
 * @returns {Map} For each app key, each id it names, with its usage by layout.
 */
function getTextIdUsageByApp(layouts: FlattenedLayout[] | undefined) {
    const usageByApp: Map<string, Map<string, Map<string, AppTextLayoutUsage>>> = new Map();
    for (const layout of layouts ?? []) {
        const components = Array.isArray(layout?.layout?.data?.layout) ? layout.layout.data.layout : [];
        const appKey = appTextAppKey(layout);
        const layoutKey = `${layout.subformAppName ?? ""}\n${layout.layoutName ?? ""}`;
        for (const component of components) {
            for (const id of getComponentTextIds(component)) {
                if (typeof id !== "string") continue;
                if (!usageByApp.has(appKey)) usageByApp.set(appKey, new Map());
                const usageById = usageByApp.get(appKey)!;
                if (!usageById.has(id)) usageById.set(id, new Map());
                const usageByLayout = usageById.get(id)!;
                if (!usageByLayout.has(layoutKey)) {
                    usageByLayout.set(layoutKey, {
                        layoutName: layout.layoutName ?? "",
                        ...(layout.subformAppName ? { subformAppName: layout.subformAppName } : {}),
                        componentsUsingResource: []
                    });
                }
                usageByLayout.get(layoutKey)!.componentsUsingResource.push(component);
            }
        }
    }
    return usageByApp;
}

/**
 * The text ids apps have texts for that the package does not, each with every app that has one and the values the
 * apps give it.
 *
 * An id is named by a custom component's resource bindings, by the text resource bindings and option texts of one of
 * Altinn's own components, by a ["text", id] expression, by the footer, by an option list or by a PDF file name in
 * the process.
 *
 * @param {Array<Object>} layouts - The layouts to read, one entry per layout, the footer, the option lists and the process included.
 * @param {Array<Object>} appResourceValues - Each app's own texts: { appOwner, appName, resourceValues: [{ id, values }] }.
 * @param {Array<Object>} defaultTextResources - The package's texts: [{ id, values }].
 * @returns {AppTextEntry[]} One entry per id, by id.
 */
export function getAppTextUsage(layouts: FlattenedLayout[] | undefined, appResourceValues: ApiValue, defaultTextResources: ApiValue): AppTextEntry[] {
    const packageIds: Set<string> = new Set();
    for (const resource of Array.isArray(defaultTextResources) ? defaultTextResources : []) {
        if (typeof resource?.id === "string") packageIds.add(resource.id);
    }

    const usageByApp = getTextIdUsageByApp(layouts);
    const pageNamesByApp = getPageNamesByApp(layouts);
    const formDataUsageByApp = getFormDataTextUsageByApp(layouts);
    const appsById: Map<string, Omit<AppTextApp, "variant">[]> = new Map();

    for (const app of Array.isArray(appResourceValues) ? appResourceValues : []) {
        const appKey = appTextAppKey(app);
        const ids: Set<string> = new Set();
        for (const resource of Array.isArray(app?.resourceValues) ? app.resourceValues : []) {
            const id = resource?.id;
            if (typeof id !== "string" || ids.has(id)) continue;
            ids.add(id);
            // A text the package has too is the app's override, which the resource usage list shows under the package's entry.
            if (packageIds.has(id)) continue;
            const named = [...(usageByApp.get(appKey)?.get(id)?.values() ?? [])];
            const builtFromFormData = [...(formDataUsageByApp.get(appKey)?.values() ?? [])].filter((usage) => usage.pattern.test(id));
            const layouts = named.length ? named : builtFromFormData.flatMap((usage) => usage.layouts);
            const answeredByAltinn = isAltinnAnsweredTextId(id) || pageNamesByApp.get(appKey)?.has(id) === true;
            const status: AppTextStatus = layouts.length ? "used" : answeredByAltinn ? "altinn" : "unused";
            const values = resource.values && typeof resource.values === "object" ? resource.values : {};
            appsById.set(id, [...(appsById.get(id) ?? []), { appOwner: app.appOwner, appName: app.appName, status, values, layouts }]);
        }
    }

    return [...appsById.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([id, apps]) => {
            const sortedApps = [...apps].sort((a, b) => appTextAppKey(a).localeCompare(appTextAppKey(b)));
            const variantsByKey: Map<string, AppTextVariant> = new Map();
            for (const app of sortedApps) {
                const key = textValuesKey(app.values);
                if (!variantsByKey.has(key)) variantsByKey.set(key, { values: app.values, apps: [] });
                variantsByKey.get(key)!.apps.push(appTextAppKey(app));
            }
            // Most apps first, and in the order first met when as many apps give each.
            const variants = [...variantsByKey.values()].sort((a, b) => b.apps.length - a.apps.length);
            const variantIndex = new Map([...variantsByKey.keys()].map((key) => [key, variants.indexOf(variantsByKey.get(key)!)]));
            return {
                id,
                apps: sortedApps.map((app) => ({ ...app, variant: variantIndex.get(textValuesKey(app.values))! })),
                variants
            };
        });
}

/**
 * Names one app's copy of a text, as the list of copies listed already holds it.
 *
 * @param {string} id - The text id.
 * @param {Object} app - The app: { appOwner, appName }.
 * @returns {string} The key.
 */
export function getAppTextCopyKey(id: string, app: { appOwner?: string; appName?: string }): string {
    return `${id}\n${appTextAppKey(app)}`;
}

/**
 * The texts apps have that the package does not, as entries for the resource usage list, marked with the presence
 * "local": one per id and value, with every app giving that value. An app that does not name the id is listed with no
 * layouts, marked unused, or answered by Altinn when Altinn reads the id itself.
 *
 * @param {AppTextEntry[]} entries - The app texts, from getAppTextUsage.
 * @param {Set<string>} listedCopies - The apps' copies the list has an entry for already, such as the missing ids
 *   with a local value, as getAppTextCopyKey names them. Another app's copy of the same id is still listed here.
 * @returns {Array<Object>} The entries: { resource: { id, values }, usage, presence: "local" }.
 */
export function getLocalOnlyTextResourceUsage(entries: AppTextEntry[] | undefined, listedCopies: Set<string>) {
    return (entries ?? []).flatMap((entry) =>
        entry.variants
            .map((variant, index) => ({
                resource: { id: entry.id, values: variant.values },
                usage: entry.apps
                    .filter((app) => app.variant === index && !listedCopies.has(getAppTextCopyKey(entry.id, app)))
                    .map((app) => ({
                        appOwner: app.appOwner,
                        appName: app.appName,
                        layouts: app.layouts,
                        ...(app.status === "unused" ? { unused: true } : {}),
                        ...(app.status === "altinn" ? { answeredByAltinn: true } : {})
                    })),
                presence: "local"
            }))
            .filter((row) => row.usage.length > 0)
    );
}
