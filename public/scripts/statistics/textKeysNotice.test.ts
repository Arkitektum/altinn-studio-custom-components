import { TEXT_KEYS_APP_FRONTEND_VERSION, appsAheadOfTextKeys, isNewerVersion, renderTextKeysVersionNotice } from "./textKeysNotice.ts";

const app = (appName: string, altinnAppFrontendJS?: string) => ({ appOwner: "dibk", appName, packageVersions: { altinnAppFrontendJS } });

describe("TEXT_KEYS_APP_FRONTEND_VERSION", () => {
    it("is the release in the key list's source URL", () => {
        expect(/^\d+\.\d+\.\d+$/.test(TEXT_KEYS_APP_FRONTEND_VERSION ?? "")).toBe(true);
    });
});

describe("isNewerVersion", () => {
    it.each([
        ["4.37.4", "4.37.3", true],
        ["4.38.0", "4.37.3", true],
        ["5.0.0", "4.37.3", true],
        ["4.37.3", "4.37.3", false],
        ["4.37.0", "4.37.3", false],
        ["4.36.9", "4.37.3", false],
        ["3.99.99", "4.37.3", false],
        [undefined, "4.37.3", false],
        ["4.38.0", undefined, false]
    ])("%s is newer than %s: %s", (version, than, expected) => {
        expect(isNewerVersion(version, than)).toBe(expected);
    });
});

describe("appsAheadOfTextKeys", () => {
    it("names the apps on a later app-frontend, with their version", () => {
        const versions = [app("a-v1", "4.37.3"), app("b-v1", "4.38.1"), app("c-v1"), app("d-v1", "4.36.0")];
        expect(appsAheadOfTextKeys(versions, "4.37.3")).toEqual([{ app: "dibk/b-v1", version: "4.38.1" }]);
    });

    it("has none without versions", () => {
        expect(appsAheadOfTextKeys(undefined, "4.37.3")).toEqual([]);
    });
});

describe("renderTextKeysVersionNotice", () => {
    it("is nothing when no app is ahead", () => {
        expect(renderTextKeysVersionNotice([app("a-v1", "4.37.3")], "4.37.3")).toBeNull();
    });

    it("names the apps ahead and how to update the list", () => {
        const notice = renderTextKeysVersionNotice([app("a-v1", "4.38.0"), app("b-v1", "4.39.2")], "4.37.3")!;
        expect(notice.classList.contains("page-notice")).toBe(true);
        expect(notice.textContent).toContain("2 apps run a later app-frontend than 4.37.3");
        expect(notice.textContent).toContain("dibk/a-v1 (4.38.0), dibk/b-v1 (4.39.2)");
        expect(notice.textContent).toContain("yarn update-altinn-text-keys");
    });

    it("says one app in the singular", () => {
        expect(renderTextKeysVersionNotice([app("a-v1", "4.38.0")], "4.37.3")!.textContent).toContain("One app runs");
    });
});
