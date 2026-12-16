import { getAltinnAnsweredTextIds, getTextUsageRules } from "./textUsageRules.ts";
import { getFormDataResourceIdPatternsByTagName } from "./componentHelpers.ts";

describe("getAltinnAnsweredTextIds", () => {
    it("lists Altinn's own bindings, the logo texts and the given keys once each, sorted", () => {
        const ids = getAltinnAnsweredTextIds(["general.back", "appName", "general.back"]);
        expect(ids).toEqual([...ids].sort());
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of [
            "appName",
            "appOwner",
            "pdfPreviewText",
            "signing.summary.title",
            "signing.summary.title.override",
            "appLogo.url",
            "appLogo.altText",
            "general.back"
        ]) {
            expect(ids).toContain(id);
        }
    });

    it("does not add ids nobody answers", () => {
        expect(getAltinnAnsweredTextIds([])).not.toContain("general.back");
    });
});

describe("getTextUsageRules", () => {
    it("publishes the answered ids and the form-data patterns as their source", () => {
        const rules = getTextUsageRules(["general.back"]);
        expect(rules.answeredByAltinn).toEqual(getAltinnAnsweredTextIds(["general.back"]));
        const patterns = getFormDataResourceIdPatternsByTagName();
        expect(Object.keys(rules.formDataResourceIdPatterns).sort()).toEqual(Object.keys(patterns).sort());
        const source = rules.formDataResourceIdPatterns["custom-grouplist-utfall-svar-type"] ?? "";
        expect(source).not.toBe("");
        expect(new RegExp(source).test("resource.utfallBesvarelse.utfallSvar.ja.header")).toBe(true);
        expect(new RegExp(source).test("resource.utfallBesvarelse.utfallSvar.ja.title")).toBe(false);
    });

    it("survives a round trip through JSON", () => {
        const rules = getTextUsageRules(["general.back"]);
        expect(JSON.parse(JSON.stringify(rules))).toEqual(rules);
    });
});
