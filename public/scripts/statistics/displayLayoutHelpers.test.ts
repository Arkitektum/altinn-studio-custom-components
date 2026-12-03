import {
    flattenAppLayouts,
    flattenFormLayouts,
    getAppEntries,
    getFormFilterOptions,
    selectStoredOption,
    setSelectOptions
} from "./displayLayoutHelpers.ts";
import { MAIN_FORM_FILTER_VALUE } from "../filters.ts";

import type { ApiValue } from "../types.ts";

describe("flattenFormLayouts", () => {
    it("expands each app's form pages into one entry per page, named after its layout set", () => {
        const page = { data: { layout: [{ id: "g1", type: "Group" }] } };
        const displayLayouts = [
            {
                appOwner: "o",
                appName: "a",
                dataType: "DT",
                displayLayouts: [{ name: "DisplayLayout", path: "p0", layoutSet: "form", layout: { data: { layout: [] } } }],
                formLayouts: [
                    { name: "ServiceTaskFailed", path: "p1", layoutSet: "formPdf", layout: page },
                    { name: "Skjema", path: "p2", layoutSet: null, layout: page }
                ]
            },
            { appOwner: "o", appName: "b", dataType: "DT", displayLayouts: [] }
        ];
        const result = flattenFormLayouts(displayLayouts);
        expect(result).toEqual([
            { appOwner: "o", appName: "a", dataType: "DT", layoutName: "formPdf/ServiceTaskFailed", path: "p1", layout: page },
            { appOwner: "o", appName: "a", dataType: "DT", layoutName: "Skjema", path: "p2", layout: page }
        ]);
    });

    it("returns an empty array for non-array input", () => {
        expect(flattenFormLayouts(undefined)).toEqual([]);
    });
});

describe("flattenAppLayouts", () => {
    it("expands app entries into one entry per display layout", () => {
        const displayLayouts = [
            {
                appOwner: "o",
                appName: "a",
                dataType: "DT",
                displayLayouts: [
                    { name: "DisplayLayout", path: "p1", layout: { data: { layout: [] } } },
                    { name: "SvarSkjema", path: "p2", layout: { data: { layout: [] } } }
                ]
            }
        ];
        const result = flattenAppLayouts(displayLayouts);
        expect(result.length).toBe(2);
        expect(result.map((entry: ApiValue) => entry.layoutName)).toEqual(["DisplayLayout", "SvarSkjema"]);
        expect(result[0]).toMatchObject({ appOwner: "o", appName: "a", dataType: "DT", path: "p1" });
        expect(result[1].layout).toEqual({ data: { layout: [] } });
    });

    it("credits each subform an app carries to that app, named after the subform app", () => {
        const subformLayout = { data: { layout: [{ id: "sub" }] } };
        const displayLayouts = [
            {
                appOwner: "o",
                appName: "a",
                dataType: "DT",
                displayLayouts: [{ name: "DisplayLayout", path: "p1", layout: { data: { layout: [] } } }],
                subForms: [{ appName: "sub-v1", dataType: "SubDT", layout: subformLayout }]
            }
        ];
        const result = flattenAppLayouts(displayLayouts);
        expect(result.map((entry: ApiValue) => entry.layoutName)).toEqual(["DisplayLayout", "sub-v1"]);
        expect(result[0].subformAppName).toBeUndefined();
        expect(result[1]).toMatchObject({
            appOwner: "o",
            appName: "a",
            dataType: "SubDT",
            subformAppName: "sub-v1",
            layout: subformLayout
        });
    });

    it("leaves out a subform whose layout could not be fetched", () => {
        const displayLayouts = [
            {
                appOwner: "o",
                appName: "a",
                dataType: "DT",
                displayLayouts: [{ name: "DisplayLayout", path: "p1", layout: { data: { layout: [] } } }],
                subForms: [
                    { appName: "missing-v1", dataType: "MissingDT", layout: null },
                    { appName: "sub-v1", dataType: "SubDT", layout: { data: { layout: [] } } }
                ]
            }
        ];
        const result = flattenAppLayouts(displayLayouts);
        expect(result.map((entry: ApiValue) => entry.layoutName)).toEqual(["DisplayLayout", "sub-v1"]);
    });

    it("returns an empty array for non-array input", () => {
        expect(flattenAppLayouts(undefined)).toEqual([]);
        expect(flattenAppLayouts(null as unknown as undefined)).toEqual([]);
    });
});

describe("getFormFilterOptions", () => {
    const applications = [
        { appOwner: "o", appName: "a", subForms: [{ appName: "sub-v1" }, { appName: "other-v1" }] },
        { appOwner: "o", appName: "b", subForms: [{ appName: "sub-v1" }] },
        { appOwner: "o", appName: "c" }
    ];

    it("offers every subform any app carries, once each and in alphabetical order, when no app is selected", () => {
        expect(getFormFilterOptions(applications)).toEqual([
            { value: "", text: "All forms" },
            { value: MAIN_FORM_FILTER_VALUE, text: "Main form" },
            { value: "other-v1", text: "other-v1 (subform)" },
            { value: "sub-v1", text: "sub-v1 (subform)" }
        ]);
    });

    it("offers only the selected app's subforms", () => {
        expect(getFormFilterOptions(applications, "o", "b").map((option: ApiValue) => option.value)).toEqual(["", MAIN_FORM_FILTER_VALUE, "sub-v1"]);
    });

    it("offers only every form and the main form for an app without subforms", () => {
        expect(getFormFilterOptions(applications, "o", "c").map((option: ApiValue) => option.value)).toEqual(["", MAIN_FORM_FILTER_VALUE]);
    });

    it("does not match a same-named app under a different owner", () => {
        expect(getFormFilterOptions(applications, "x", "a").map((option: ApiValue) => option.value)).toEqual(["", MAIN_FORM_FILTER_VALUE]);
    });
});

describe("setSelectOptions", () => {
    const options = [
        { value: "", text: "All" },
        { value: "x", text: "X" }
    ];

    it("replaces the options and keeps a choice that is still offered", () => {
        const select = document.createElement("select");
        select.appendChild(document.createElement("option"));
        expect(setSelectOptions(select, options, "x")).toBe("x");
        expect(Array.from(select.options).map((option) => option.textContent)).toEqual(["All", "X"]);
        expect(select.value).toBe("x");
    });

    it("falls back to the first option when the choice is no longer offered", () => {
        // A first option with a real value, since a select with no match also reads as "" and would hide the fallback.
        const select = document.createElement("select");
        const named = [
            { value: "first", text: "First" },
            { value: "second", text: "Second" }
        ];
        expect(setSelectOptions(select, named, "gone")).toBe("first");
        expect(select.value).toBe("first");
    });
});

describe("getAppEntries", () => {
    it("answers with no apps for input that is not a list", () => {
        expect(getAppEntries(undefined)).toEqual([]);
    });
});

describe("selectStoredOption", () => {
    function selectWith(...values: string[]) {
        const select = document.createElement("select");
        setSelectOptions(
            select,
            values.map((value) => ({ value, text: value })),
            values[0]!
        );
        return select;
    }

    it("selects the stored value when it is offered", () => {
        const select = selectWith("all", "unused", "used-once");
        expect(selectStoredOption(select, "unused", "all")).toBe("unused");
        expect(select.value).toBe("unused");
    });

    it("selects the fallback when the stored value is not offered, or there is none", () => {
        const select = selectWith("all", "unused");
        expect(selectStoredOption(select, "gone", "unused")).toBe("unused");
        expect(selectStoredOption(select, undefined, "all")).toBe("all");
    });
});
