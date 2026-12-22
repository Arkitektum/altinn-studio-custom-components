import type { ApiValue } from "../types.ts";

import { API_ORIGIN } from "./apiHelpers.ts";
import { isNewerVersion } from "./textKeysNotice.ts";
import { setIconLabel } from "../icons.ts";

/**
 * The Dibk.Ftpb.Common.AltinnApps release from which an app's texts endpoint serves the package's text resources itself,
 * so a copy in the app is needed by none of its components.
 */
export const ALTINN_APPS_SERVES_PACKAGE_TEXTS = "1.9.0";

/** One app's copies of package text resources that repeat the package's value, by language. */
export interface AppLocalCopies {
    appOwner: string;
    appName: string;
    /** The app's Dibk.Ftpb.Common.AltinnApps version, when it is known. */
    altinnAppsVersion?: string;
    byLanguage: { language: string; ids: string[] }[];
}

/** What cleaning one resource file did. */
export interface CleanedResourceFile {
    text: string;
    removed: string[];
    /** Ids the app has with the package's value that were left in, each with why. */
    kept: { id: string; reason: string }[];
}

/**
 * The package text resources each app has its own copy of, with exactly the package's value, by language.
 *
 * Every copy counts, not only those of resources the app's layouts name: an unused copy is as removable as a used one.
 *
 * @param {Array} appResourceValues - Each app's own texts: { appOwner, appName, resourceValues: [{ id, values }] }.
 * @param {Array} defaultTextResources - The package's texts: [{ id, values }].
 * @param {Array} [packageVersions] - Each app's package versions, for its Dibk.Ftpb.Common.AltinnApps version.
 * @returns {AppLocalCopies[]} The apps with at least one copy, by app.
 */
export function getLocalCopies(
    appResourceValues: ApiValue[] | undefined,
    defaultTextResources: ApiValue[] | undefined,
    packageVersions?: ApiValue[]
) {
    const packageValues: Map<string, Record<string, unknown>> = new Map(
        (defaultTextResources ?? []).filter((resource) => resource?.id).map((resource) => [resource.id, resource.values ?? {}])
    );
    const versions: Map<string, string | undefined> = new Map(
        (packageVersions ?? []).map((entry) => [
            `${entry?.appOwner}/${entry?.appName}`,
            entry?.packageVersions?.dibkFtpbCommonAltinnApps ?? undefined
        ])
    );
    const apps: AppLocalCopies[] = [];
    for (const app of appResourceValues ?? []) {
        const idsByLanguage: Map<string, string[]> = new Map();
        for (const resource of Array.isArray(app?.resourceValues) ? app.resourceValues : []) {
            const values = packageValues.get(resource?.id);
            if (!values) continue;
            for (const [language, value] of Object.entries(resource.values ?? {})) {
                if (typeof value === "string" && value === values[language]) {
                    idsByLanguage.set(language, [...(idsByLanguage.get(language) ?? []), resource.id]);
                }
            }
        }
        if (idsByLanguage.size === 0) continue;
        apps.push({
            appOwner: app.appOwner,
            appName: app.appName,
            altinnAppsVersion: versions.get(`${app.appOwner}/${app.appName}`),
            byLanguage: [...idsByLanguage]
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([language, ids]) => ({ language, ids: [...ids].sort((a, b) => a.localeCompare(b)) }))
        });
    }
    return apps.sort((a, b) => `${a.appOwner}/${a.appName}`.localeCompare(`${b.appOwner}/${b.appName}`));
}

/**
 * Whether an app's Dibk.Ftpb.Common.AltinnApps serves the package's texts itself, so its copies can go. Unknown when
 * the version is not known.
 *
 * @param {string} [version] - The app's version.
 * @returns {boolean|undefined}
 */
export function servesPackageTexts(version: string | undefined): boolean | undefined {
    if (!version) return undefined;
    return version === ALTINN_APPS_SERVES_PACKAGE_TEXTS || isNewerVersion(version, ALTINN_APPS_SERVES_PACKAGE_TEXTS);
}

function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Parses a resource file as stored, which can start with a byte order mark and have `//` comments. JSON allows neither,
 * but Altinn Studio's files can have them.
 *
 * @param {string} text - The file's text.
 * @returns {ApiValue} The parsed file.
 * @throws {SyntaxError} When the rest is not JSON.
 */
function parseStoredJson(text: string): ApiValue {
    // Strings are matched too, and put back, so "//" in one, as in an address, is not taken for a comment.
    return JSON.parse(text.replace(/^\uFEFF/, "").replace(/("(?:[^"\\\n]|\\.)*")|\/\/.*/g, (_match, quoted?: string) => quoted ?? ""));
}

/**
 * A resource file with the entries that repeat the package's value taken out of its text, so the rest of the file,
 * formatting, comments and all, stays as the app has it.
 *
 * Read again from the file rather than from the synchronized data, so a file changed since is cleaned as it is now. An
 * entry is taken out only when it is a plain `{ "id", "value" }` pair whose value is exactly the package's: an entry
 * with variables or anything else of its own is kept, as is one written in a way this does not recognise. The result is
 * parsed again, and must hold every other entry unchanged.
 *
 * @param {string} fileText - The resource file as stored.
 * @param {Array} defaultTextResources - The package's texts: [{ id, values }].
 * @param {string} language - The file's language.
 * @returns {CleanedResourceFile}
 * @throws {Error} When the file is not a resource file, or cleaning it would change anything but the removed entries.
 */
export function cleanResourceFile(fileText: string, defaultTextResources: ApiValue[], language: string): CleanedResourceFile {
    const parsed = parseStoredJson(fileText);
    if (!Array.isArray(parsed?.resources)) {
        throw new Error("The file has no resources list");
    }
    const packageValues: Map<string, unknown> = new Map(defaultTextResources.map((resource) => [resource?.id, resource?.values?.[language]]));
    let text = fileText;
    const removed: string[] = [];
    const kept: { id: string; reason: string }[] = [];
    for (const entry of parsed.resources) {
        if (!packageValues.has(entry?.id) || entry.value !== packageValues.get(entry.id)) continue;
        if (Object.keys(entry).some((key) => key !== "id" && key !== "value")) {
            kept.push({ id: entry.id, reason: "has more than an id and a value" });
            continue;
        }
        const object = `\\{\\s*"id"\\s*:\\s*${escapeRegExp(JSON.stringify(entry.id))}\\s*,\\s*"value"\\s*:\\s*"(?:[^"\\\\]|\\\\.)*"\\s*\\}`;
        // With the comma after it and the line it is on, or, for the last entry, with the comma before it.
        const followed = new RegExp(`[ \\t]*${object}[ \\t]*,[ \\t]*\\r?\\n?`);
        const last = new RegExp(`,(\\s*)${object}`);
        const only = new RegExp(`\\s*${object}`);
        const next = followed.test(text) ? text.replace(followed, "") : last.test(text) ? text.replace(last, "") : text.replace(only, "");
        if (next === text) {
            kept.push({ id: entry.id, reason: "is written in a way this page does not take apart" });
            continue;
        }
        text = next;
        removed.push(entry.id);
    }
    const expected = parsed.resources.filter((entry: ApiValue) => !removed.includes(entry?.id));
    let result;
    try {
        result = parseStoredJson(text);
    } catch {
        throw new Error("Taking the copies out left a file that is not JSON, so nothing was changed");
    }
    if (JSON.stringify({ ...parsed, resources: expected }) !== JSON.stringify(result)) {
        throw new Error("Taking the copies out changed more than those entries, so nothing was changed");
    }
    return { text, removed, kept };
}

/**
 * Fetches an app's resource file through the API, takes out the copies and hands the result to the browser to save.
 *
 * @param {string} appOwner - The app's owner.
 * @param {string} appName - The app's name.
 * @param {string} language - The file's language.
 * @param {Array} defaultTextResources - The package's texts.
 * @returns {Promise<CleanedResourceFile>}
 */
export async function downloadCleanedResourceFile(appOwner: string, appName: string, language: string, defaultTextResources: ApiValue[]) {
    const response = await fetch(
        `${API_ORIGIN}/api/appResourceFile/${encodeURIComponent(appOwner)}/${encodeURIComponent(appName)}/${encodeURIComponent(language)}`
    );
    if (!response.ok) {
        throw new Error(`The API answered ${response.status} for resource.${language}.json`);
    }
    // Read as bytes, since a response read as text leaves out a byte order mark.
    const fileText = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await response.arrayBuffer());
    const cleaned = cleanResourceFile(fileText, defaultTextResources, language);
    const url = URL.createObjectURL(new Blob([cleaned.text], { type: "application/json" }));
    const linkElement = document.createElement("a");
    linkElement.href = url;
    linkElement.download = `resource.${language}.json`;
    linkElement.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    return cleaned;
}

/** What the page reads. */
export interface LocalCopiesData {
    multilingualAppResourceValues?: ApiValue[];
    multilingualDefaultTextResources?: ApiValue[];
    packageVersions?: ApiValue[];
}

function describeResult(cleaned: CleanedResourceFile): string {
    const keptText = cleaned.kept.length ? ` Kept ${cleaned.kept.map(({ id, reason }) => `${id} (${reason})`).join(", ")}.` : "";
    return `Saved without ${cleaned.removed.length} ${cleaned.removed.length === 1 ? "copy" : "copies"}.${keptText} Replace the app's App/config/texts file with it.`;
}

/**
 * Draws the local copies page: for each app, its copies of package texts with the package's own value, by language,
 * with the file to download without them.
 *
 * @param {HTMLElement} containerElement - The element the page is drawn in.
 * @param {LocalCopiesData} [data] - The data the page reads. Defaults to what is on globalThis.
 */
export function renderLocalCopiesPage(containerElement: HTMLElement, data: LocalCopiesData = globalThis as unknown as LocalCopiesData) {
    const defaultTextResources = data.multilingualDefaultTextResources ?? [];
    const apps = getLocalCopies(data.multilingualAppResourceValues, defaultTextResources, data.packageVersions);

    const titleElement = document.createElement("h2");
    titleElement.textContent = "Local copies";
    containerElement.appendChild(titleElement);

    const introElement = document.createElement("p");
    introElement.classList.add("page-intro");
    introElement.textContent =
        `Text resources an app has its own copy of, with exactly the package's value. From Dibk.Ftpb.Common.AltinnApps ${ALTINN_APPS_SERVES_PACKAGE_TEXTS} ` +
        "the app's texts endpoint serves the package's texts too, so a copy changes nothing the app shows and can be removed. " +
        "Each download is the app's resource file as it is now, without those entries.";
    containerElement.appendChild(introElement);

    if (apps.length === 0) {
        const emptyElement = document.createElement("p");
        emptyElement.textContent = "No app has a copy of a package text resource with the package's value.";
        containerElement.appendChild(emptyElement);
        return;
    }

    const tableElement = document.createElement("table");
    tableElement.classList.add("table-dark", "local-copies");
    const headerRow = document.createElement("tr");
    for (const heading of ["Application", "Dibk.Ftpb.Common.AltinnApps", "File", "Copies", ""]) {
        const headerCell = document.createElement("th");
        headerCell.textContent = heading;
        headerRow.appendChild(headerCell);
    }
    const headElement = document.createElement("thead");
    headElement.appendChild(headerRow);
    tableElement.appendChild(headElement);

    const bodyElement = document.createElement("tbody");
    for (const app of apps) {
        const serves = servesPackageTexts(app.altinnAppsVersion);
        app.byLanguage.forEach(({ language, ids }) => {
            const row = document.createElement("tr");

            const appCell = document.createElement("td");
            appCell.textContent = `${app.appOwner}/${app.appName}`;
            const versionCell = document.createElement("td");
            versionCell.textContent = app.altinnAppsVersion ?? "N/A";
            if (serves === false) {
                versionCell.classList.add("version-outdated-minor");
                versionCell.title = `Below ${ALTINN_APPS_SERVES_PACKAGE_TEXTS}: Altinn's own components in this app still need the copies`;
            }
            const fileCell = document.createElement("td");
            fileCell.textContent = `resource.${language}.json`;

            const copiesCell = document.createElement("td");
            const detailsElement = document.createElement("details");
            const summaryElement = document.createElement("summary");
            summaryElement.textContent = `${ids.length} ${ids.length === 1 ? "copy" : "copies"}`;
            const listElement = document.createElement("ul");
            for (const id of ids) {
                const itemElement = document.createElement("li");
                itemElement.textContent = id;
                listElement.appendChild(itemElement);
            }
            detailsElement.append(summaryElement, listElement);
            copiesCell.appendChild(detailsElement);

            const actionCell = document.createElement("td");
            const buttonElement = document.createElement("button");
            buttonElement.type = "button";
            setIconLabel(buttonElement, "download", "Download without copies");
            const resultElement = document.createElement("p");
            resultElement.classList.add("local-copies-result");
            buttonElement.onclick = async () => {
                buttonElement.disabled = true;
                resultElement.textContent = "";
                try {
                    resultElement.textContent = describeResult(
                        await downloadCleanedResourceFile(app.appOwner, app.appName, language, defaultTextResources)
                    );
                } catch (error) {
                    resultElement.textContent = `Could not make the file: ${(error as Error).message}`;
                } finally {
                    buttonElement.disabled = false;
                }
            };
            actionCell.append(buttonElement, resultElement);

            row.append(appCell, versionCell, fileCell, copiesCell, actionCell);
            bodyElement.appendChild(row);
        });
    }
    tableElement.appendChild(bodyElement);
    const contentElement = document.createElement("div");
    contentElement.classList.add("content-container");
    contentElement.appendChild(tableElement);
    containerElement.appendChild(contentElement);
}
