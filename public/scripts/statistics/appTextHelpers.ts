import type { ApiValue, FlattenedLayout, LayoutComponent } from "../types.ts";
import { getComponentTextIds, isAltinnAnsweredTextId, isTextResourceId } from "../validators.ts";

/**
 * How an app stands with a text id the package does not have:
 * - used: the app has a text for it, and a component, the footer, an option list or the process names it.
 * - unused: the app has a text for it that nothing names.
 * - altinn: the app has a text for it that nothing names, for an id Altinn reads or has a text of its own for.
 * - missing: something in the app names it, and neither the app nor the package has a text for it.
 */
export type AppTextStatus = "used" | "unused" | "altinn" | "missing";

/** One layout of an app, and the components in it that name a text id. */
export interface AppTextLayoutUsage {
    layoutName: string;
    subformAppName?: string;
    componentsUsingResource: LayoutComponent[];
}

/** One app's text for an id, or the lack of it, and where the app names the id. */
export interface AppTextApp {
    appOwner: string;
    appName: string;
    status: AppTextStatus;
    /** The app's values by language. Not there when the text is missing. */
    values?: Record<string, unknown>;
    /** The index of the value in the entry's variants. Not there when the text is missing. */
    variant?: number;
    layouts: AppTextLayoutUsage[];
}

/** One value an id has in the apps, the apps that give it, and the package texts that have the same value under another id. */
export interface AppTextVariant {
    values: Record<string, unknown>;
    apps: string[];
    packageIds: string[];
}

/** A text id the package does not have, with each app that has a text for it or names it. */
export interface AppTextEntry {
    id: string;
    apps: AppTextApp[];
    /** The values the apps give the id, the value most apps give first. */
    variants: AppTextVariant[];
}

/** An app as `owner/name`, which is also the value the application filter stores. */
export function appTextAppKey(app: { appOwner?: string; appName?: string }): string {
    return `${app.appOwner}/${app.appName}`;
}

/** The values in a fixed order, so two apps' values can be compared as a string. */
function valueKey(values: Record<string, unknown>): string {
    return JSON.stringify(Object.entries(values).sort(([a], [b]) => a.localeCompare(b)));
}

/** Whether a value is text that shows, which an empty value is not. */
function isShownText(value: unknown): value is string {
    return typeof value === "string" && value.trim() !== "";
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
 * The package texts with the same value as an app's, under another id: every language the app gives a value in has
 * the package's value in that language, and the app's text shows in at least one of them.
 *
 * @param {Object} values - The app's values by language.
 * @param {Map} packageIdsByValue - The package's ids by their value, in each language.
 * @param {Map} packageValuesById - The package's values by id.
 * @returns {string[]} The package ids.
 */
function getPackageIdsWithSameValue(
    values: Record<string, unknown>,
    packageIdsByValue: Map<string, string[]>,
    packageValuesById: Map<string, Record<string, unknown>>
): string[] {
    const language = Object.keys(values).find((key) => isShownText(values[key]));
    if (!language) return [];
    const candidates = packageIdsByValue.get(`${language}\n${values[language]}`) ?? [];
    return candidates.filter((id) => Object.entries(values).every(([key, value]) => packageValuesById.get(id)?.[key] === value));
}

/**
 * The text ids apps have texts for that the package does not, and the ids an app names that neither it nor the
 * package has a text for, each with every app concerned and the values the apps give it.
 *
 * An id is named by a custom component's resource bindings, by the text resource bindings and option texts of one of
 * Altinn's own components, by a ["text", id] expression, by the footer, by an option list or by a PDF file name in the process. A binding on one of
 * Altinn's own components may be literal text, so only a binding that reads as an id counts as missing, and the ids
 * Altinn answers itself are never missing.
 *
 * @param {Array<Object>} layouts - The layouts to read, one entry per layout, the footer, the option lists and the process included.
 * @param {Array<Object>} appResourceValues - Each app's own texts: { appOwner, appName, resourceValues: [{ id, values }] }.
 * @param {Array<Object>} defaultTextResources - The package's texts: [{ id, values }].
 * @returns {AppTextEntry[]} One entry per id, by id.
 */
export function getAppTextUsage(layouts: FlattenedLayout[] | undefined, appResourceValues: ApiValue, defaultTextResources: ApiValue): AppTextEntry[] {
    const packageValuesById: Map<string, Record<string, unknown>> = new Map();
    const packageIdsByValue: Map<string, string[]> = new Map();
    for (const resource of Array.isArray(defaultTextResources) ? defaultTextResources : []) {
        if (typeof resource?.id !== "string") continue;
        const values = resource.values && typeof resource.values === "object" ? resource.values : {};
        packageValuesById.set(resource.id, values);
        for (const [language, value] of Object.entries(values)) {
            if (!isShownText(value)) continue;
            const key = `${language}\n${value}`;
            packageIdsByValue.set(key, [...(packageIdsByValue.get(key) ?? []), resource.id]);
        }
    }

    const usageByApp = getTextIdUsageByApp(layouts);
    const appsById: Map<string, AppTextApp[]> = new Map();
    const add = (id: string, app: AppTextApp) => appsById.set(id, [...(appsById.get(id) ?? []), app]);
    const layoutsFor = (appKey: string, id: string) => [...(usageByApp.get(appKey)?.get(id)?.values() ?? [])];

    const appTextIds: Map<string, Set<string>> = new Map();
    for (const app of Array.isArray(appResourceValues) ? appResourceValues : []) {
        const appKey = appTextAppKey(app);
        const ids: Set<string> = new Set();
        appTextIds.set(appKey, ids);
        for (const resource of Array.isArray(app?.resourceValues) ? app.resourceValues : []) {
            const id = resource?.id;
            if (typeof id !== "string" || ids.has(id)) continue;
            ids.add(id);
            // A text the package has too is the app's override, which the resource usage page shows.
            if (packageValuesById.has(id)) continue;
            const layouts = layoutsFor(appKey, id);
            const status: AppTextStatus = layouts.length ? "used" : isAltinnAnsweredTextId(id) ? "altinn" : "unused";
            const values = resource.values && typeof resource.values === "object" ? resource.values : {};
            add(id, { appOwner: app.appOwner, appName: app.appName, status, values, layouts });
        }
    }

    for (const [appKey, usageById] of usageByApp) {
        const [appOwner, ...rest] = appKey.split("/");
        for (const id of usageById.keys()) {
            if (packageValuesById.has(id) || appTextIds.get(appKey)?.has(id) || !isTextResourceId(id) || isAltinnAnsweredTextId(id)) continue;
            add(id, { appOwner: appOwner ?? "", appName: rest.join("/"), status: "missing", layouts: layoutsFor(appKey, id) });
        }
    }

    return [...appsById.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([id, apps]) => {
            const sortedApps = [...apps].sort((a, b) => appTextAppKey(a).localeCompare(appTextAppKey(b)));
            const variantsByKey: Map<string, AppTextVariant> = new Map();
            for (const app of sortedApps) {
                if (!app.values) continue;
                const key = valueKey(app.values);
                if (!variantsByKey.has(key)) {
                    variantsByKey.set(key, {
                        values: app.values,
                        apps: [],
                        packageIds: getPackageIdsWithSameValue(app.values, packageIdsByValue, packageValuesById)
                    });
                }
                variantsByKey.get(key)!.apps.push(appTextAppKey(app));
            }
            // Most apps first, and in the order first met when as many apps give each.
            const variants = [...variantsByKey.values()].sort((a, b) => b.apps.length - a.apps.length);
            const variantIndex = new Map([...variantsByKey.keys()].map((key) => [key, variants.indexOf(variantsByKey.get(key)!)]));
            return {
                id,
                apps: sortedApps.map((app) => (app.values ? { ...app, variant: variantIndex.get(valueKey(app.values))! } : app)),
                variants
            };
        });
}

/**
 * The texts apps have that the package does not, as entries for the resource usage list, marked with the presence
 * "local": one per id and value, with every app giving that value. An app that does not name the id is listed with no
 * layouts, marked unused, or answered by Altinn when Altinn reads the id itself.
 *
 * @param {AppTextEntry[]} entries - The app texts, from getAppTextUsage.
 * @param {Set<string>} listedIds - The ids the list has an entry for already, such as the missing ones with a local value.
 * @returns {Array<Object>} The entries: { resource: { id, values }, usage, presence: "local" }.
 */
export function getLocalOnlyTextResourceUsage(entries: AppTextEntry[] | undefined, listedIds: Set<string>) {
    return (entries ?? [])
        .filter((entry) => !listedIds.has(entry.id))
        .flatMap((entry) =>
            entry.variants.map((variant, index) => ({
                resource: { id: entry.id, values: variant.values },
                usage: entry.apps
                    .filter((app) => app.variant === index)
                    .map((app) => ({
                        appOwner: app.appOwner,
                        appName: app.appName,
                        layouts: app.layouts,
                        ...(app.status === "unused" ? { unused: true } : {}),
                        ...(app.status === "altinn" ? { answeredByAltinn: true } : {})
                    })),
                presence: "local"
            }))
        );
}

/** Whether several apps give an id the same value, which makes it a candidate for the package. */
export function isSharedAppText(entry: AppTextEntry): boolean {
    return entry.variants.some((variant) => variant.apps.length > 1);
}

/** Whether the package has the same text as an app gives the id, under another id. */
export function hasPackageTextWithSameValue(entry: AppTextEntry): boolean {
    return entry.variants.some((variant) => variant.packageIds.length > 0);
}

/** The value filter's choices: every id, the ids several apps give the same value, the ids whose values differ, and the ids the package has a text with the same value for. */
export type AppTextValueFilter = "" | "shared" | "differs" | "package";

/**
 * Narrows the entries to the filters chosen on the page, which are stored on globalThis.
 *
 * Choosing an app keeps the ids it has a text for or names, and the status filter then reads that app's status
 * rather than any app's. The text filter keeps the ids whose id or any value holds the text.
 *
 * @param {AppTextEntry[]} entries - Every entry.
 * @returns {AppTextEntry[]} The entries that pass the filters.
 */
export function filterAppTextsBySelectedFilters(entries: AppTextEntry[] | undefined): AppTextEntry[] {
    const status = globalThis.appTextsStatusFilter || "";
    const selectedApp = globalThis.appTextsSelectedApp || "";
    const valueFilter = (globalThis.appTextsValueFilter || "") as AppTextValueFilter;
    const text = (globalThis.appTextsTextFilter || "").trim().toLowerCase();
    return (entries ?? []).filter((entry) => {
        const apps = selectedApp ? entry.apps.filter((app) => appTextAppKey(app) === selectedApp) : entry.apps;
        if (!apps.length) return false;
        if (status && !apps.some((app) => app.status === status)) return false;
        if (valueFilter === "shared" && !isSharedAppText(entry)) return false;
        if (valueFilter === "differs" && entry.variants.length < 2) return false;
        if (valueFilter === "package" && !hasPackageTextWithSameValue(entry)) return false;
        if (!text) return true;
        return (
            entry.id.toLowerCase().includes(text) ||
            entry.variants.some((variant) => Object.values(variant.values).some((value) => String(value).toLowerCase().includes(text)))
        );
    });
}
