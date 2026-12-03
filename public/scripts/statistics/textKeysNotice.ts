import type { ApiValue } from "../types.ts";

import appFrontendTextKeys from "../../../src/data/altinn/app-frontend-text-keys.json";

import { parseVersion } from "./versionStatus.ts";

/** The app-frontend release src/data/altinn/app-frontend-text-keys.json was read from, taken from the source URL it records. */
export const TEXT_KEYS_APP_FRONTEND_VERSION: string | undefined = /\/v(\d+\.\d+\.\d+)\//.exec(appFrontendTextKeys.source)?.[1];

/**
 * Whether `version` is a later release than `than`. False when either cannot be read.
 *
 * @param {string} version - The version to check.
 * @param {string} than - The version to compare with.
 * @returns {boolean}
 */
export function isNewerVersion(version: string | undefined, than: string | undefined): boolean {
    const v = parseVersion(version);
    const other = parseVersion(than);
    if (!v || !other) return false;
    if (v.major !== other.major) return v.major > other.major;
    if (v.minor !== other.minor) return v.minor > other.minor;
    return v.patch > other.patch;
}

/**
 * The apps running a later app-frontend than the one the text key list was read from, as `org/app` with the version.
 *
 * app-frontend answers its own text keys, so the text resource checks never report one as missing. A key it added after
 * the listed release is not in the list, and an app on that release would have it reported as missing.
 *
 * @param {Array} packageVersions - Each app's package versions, as the API answers them.
 * @param {string} [textKeysVersion] - The release the list was read from.
 * @returns {Array<{app: string, version: string}>}
 */
export function appsAheadOfTextKeys(
    packageVersions: ApiValue[] | undefined,
    textKeysVersion: string | undefined = TEXT_KEYS_APP_FRONTEND_VERSION
): { app: string; version: string }[] {
    return (packageVersions ?? [])
        .filter((entry) => isNewerVersion(entry?.packageVersions?.altinnAppFrontendJS, textKeysVersion))
        .map((entry) => ({ app: `${entry.appOwner}/${entry.appName}`, version: entry.packageVersions.altinnAppFrontendJS }));
}

/**
 * A notice naming the apps ahead of the text key list, and how to bring the list up to date. Null when no app is ahead.
 *
 * @param {Array} packageVersions - Each app's package versions, as the API answers them.
 * @param {string} [textKeysVersion] - The release the list was read from.
 * @returns {HTMLElement|null}
 */
export function renderTextKeysVersionNotice(
    packageVersions: ApiValue[] | undefined,
    textKeysVersion: string | undefined = TEXT_KEYS_APP_FRONTEND_VERSION
): HTMLElement | null {
    const ahead = appsAheadOfTextKeys(packageVersions, textKeysVersion);
    if (ahead.length === 0) return null;
    const notice = document.createElement("p");
    notice.classList.add("page-notice");
    const apps = ahead.map(({ app, version }) => `${app} (${version})`).join(", ");
    notice.textContent =
        `${ahead.length === 1 ? "One app runs" : `${ahead.length} apps run`} a later app-frontend than ${textKeysVersion}, the release its own text keys were listed from: ${apps}. ` +
        "A key app-frontend added since may be reported as missing. Raise APP_FRONTEND_VERSION in scripts/update-altinn-text-keys.mjs and run yarn update-altinn-text-keys.";
    return notice;
}
