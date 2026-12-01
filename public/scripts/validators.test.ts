import * as validators from "./validators.ts";

import type { ApiValue, Layout } from "./types.ts";

describe("getMissingResourceBindings", () => {
    it("finds missing and literal resource bindings", () => {
        const allResourceBindings = ["id1", "id2", "literal value"];
        const textResources = { resources: [{ id: "id1" }] };
        const defaultTextResources = { resources: [{ id: "id3" }] };
        const result = validators.getMissingResourceBindings(allResourceBindings, textResources, defaultTextResources?.resources);
        expect(result.missingResourceBindings).toContain("id2");
        expect(result.literalValues).toContain("literal value");
    });
});

describe("getResourceBindingsFromComponent", () => {
    it("adds altinn textResourceBindings", () => {
        const set = new Set();
        const props = { textResourceBindings: { title: "id1", desc: "id2" } };
        validators.getResourceBindingsFromComponent(set, props, "altinn");
        expect(set.has("id1")).toBe(true);
        expect(set.has("id2")).toBe(true);
    });
});

describe("getResourceBindingsFromComponents", () => {
    it("adds from multiple components", () => {
        const set = new Set();
        const arr = [{ textResourceBindings: { title: "id1" } }, { textResourceBindings: { title: "id2" } }];
        validators.getResourceBindingsFromComponents(set, arr, "altinn");
        expect(set.has("id1")).toBe(true);
        expect(set.has("id2")).toBe(true);
    });
});

describe("getResourceBindingsFromLayout", () => {
    it("extracts from layout", () => {
        const set = new Set();
        const layout = { layout: { data: { layout: [{ textResourceBindings: { title: "id1" } }] } } };
        validators.getResourceBindingsFromLayout(set, layout, "altinn");
        expect(set.has("id1")).toBe(true);
    });
});

describe("getResourceBindingsWithUsageFromApplications", () => {
    it("extracts from applications", () => {
        const apps = [
            { layout: { data: { layout: [{ textResourceBindings: { title: "id1" } }] } } },
            { layout: { data: { layout: [{ textResourceBindings: { title: "id2" } }] } } }
        ];
        const set = validators.getResourceBindingsWithUsageFromApplications(apps, "altinn");
        expect(set.has("id1")).toBe(true);
        expect(set.has("id2")).toBe(true);
    });
});

describe("reading the bindings of synchronized layouts", () => {
    const layoutComponent = () => ({
        id: "c1",
        type: "Custom",
        tagName: "custom-field-data",
        resourceBindings: { title: "c1.title" },
        dataModelBindings: { simpleBinding: "a.b" }
    });

    afterEach(() => localStorage.removeItem("dataModels"));

    it("finds a custom component's bindings and leaves the component as it was", () => {
        const component = layoutComponent();
        const set = validators.getResourceBindingsWithUsageFromApplications([{ layout: { data: { layout: [component] } } }], "custom");
        expect(set.has("c1.title")).toBe(true);
        expect(component).toEqual(layoutComponent());
    });

    it("does not read the data models the DevTools page keeps", () => {
        localStorage.setItem("dataModels", JSON.stringify([{ dataType: "", data: { a: { b: "from DevTools" } } }]));
        const getItem = jest.spyOn(Storage.prototype, "getItem");
        validators.getResourceBindingsWithUsageFromApplications([{ layout: { data: { layout: [layoutComponent()] } } }], "custom");
        expect(getItem.mock.calls.some(([key]) => key === "dataModels")).toBe(false);
        getItem.mockRestore();
    });
});

describe("renderValidationMessages", () => {
    it("renders error, warning, info", () => {
        const validationResults = {
            missingResourceBindings: ["id1"],
            duplicateTextResources: ["id2"],
            unusedResourceBindings: ["id3"],
            literalValues: ["literal"],
            emptyTextResources: ["id4"]
        };
        const msg = validators.renderValidationMessages(validationResults);
        expect(msg.error.some((e) => e.includes("Missing resource: id1"))).toBe(true);
        expect(msg.error.some((e) => e.includes("Duplicate resource: id2"))).toBe(true);
        expect(msg.warning.some((e) => e.includes("Unused resource: id3"))).toBe(true);
        expect(msg.warning.some((e) => e.includes("Literal value: literal"))).toBe(true);
        expect(msg.info.some((e) => e.includes("Empty resource: id4"))).toBe(true);
    });
});

describe("resourceIsUsedInComponent", () => {
    it("returns true if resource is used in custom component", () => {
        const component = { tagName: "X", type: "Custom", resourceBindings: { a: "id1" } };
        const resource = { id: "id1" };
        expect(validators.resourceIsUsedInComponent(component, resource)).toBe(true);
    });
    it("returns false for non-custom", () => {
        const component = { tagName: "X", type: "Altinn", resourceBindings: { a: "id1" } };
        const resource = { id: "id1" };
        expect(validators.resourceIsUsedInComponent(component, resource)).toBe(false);
    });
});

describe("getResourceUsageForLayout", () => {
    it("returns components using resource", () => {
        const layout = { layout: { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } } };
        const resource = { id: "id1" };
        const result = validators.getResourceUsageForLayout(layout, resource);
        expect(result.length).toBe(1);
    });
    it("returns empty if none use resource", () => {
        const layout = { layout: { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id2" } }] } } };
        const resource = { id: "id1" };
        const result = validators.getResourceUsageForLayout(layout, resource);
        expect(result.length).toBe(0);
    });
});

describe("getResourceUsage", () => {
    it("returns usage across layouts", () => {
        const layouts = [
            {
                appOwner: "o",
                appName: "a",
                layoutName: "DisplayLayout",
                layout: { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } }
            },
            {
                appOwner: "o",
                appName: "b",
                layoutName: "DisplayLayout",
                layout: { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id2" } }] } }
            }
        ];
        const resource = { id: "id1" };
        const result = validators.getResourceUsage(layouts, resource);
        expect(result.length).toBe(1);
        expect(result[0].appName).toBe("a");
        expect(result[0].layouts.length).toBe(1);
        expect(result[0].layouts[0].layoutName).toBe("DisplayLayout");
        expect(result[0].layouts[0].componentsUsingResource.length).toBe(1);
    });

    it("groups multiple display layouts of the same app under a single entry", () => {
        const layouts = [
            {
                appOwner: "o",
                appName: "a",
                layoutName: "DisplayLayout",
                layout: { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } }
            },
            {
                appOwner: "o",
                appName: "a",
                layoutName: "SvarSkjema",
                layout: { data: { layout: [{ tagName: "Y", type: "Custom", resourceBindings: { a: "id1" } }] } }
            }
        ];
        const resource = { id: "id1" };
        const result = validators.getResourceUsage(layouts, resource);
        expect(result.length).toBe(1);
        expect(result[0].layouts.map((layout: Layout | undefined) => layout!.layoutName)).toEqual(["DisplayLayout", "SvarSkjema"]);
    });

    it("names the subform on a subform layout's usage, and nothing on a main layout's", () => {
        const layouts = [
            {
                appOwner: "o",
                appName: "a",
                layoutName: "DisplayLayout",
                layout: { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } }
            },
            {
                appOwner: "o",
                appName: "a",
                layoutName: "sub-v1",
                subformAppName: "sub-v1",
                layout: { data: { layout: [{ tagName: "Y", type: "Custom", resourceBindings: { a: "id1" } }] } }
            }
        ];
        const result = validators.getResourceUsage(layouts, { id: "id1" });
        expect(Object.keys(result[0].layouts[0])).not.toContain("subformAppName");
        expect(result[0].layouts[1].subformAppName).toBe("sub-v1");
    });
});

describe("getUsageForResources", () => {
    it("returns usage for each resource", () => {
        const layouts = [
            { appOwner: "o", appName: "a", layout: { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } } }
        ];
        const resources = [{ id: "id1" }, { id: "id2" }];
        const result = validators.getUsageForResources(layouts, resources);
        expect(result.length).toBe(2);
        expect(result[0].resource.id).toBe("id1");
        expect(Array.isArray(result[0].usage)).toBe(true);
    });
});

describe("appOverridesResource", () => {
    const appResourceValues = [
        {
            appOwner: "o",
            appName: "nb-and-nn",
            resourceValues: [
                { id: "both", values: { nb: "Begge", nn: "Begge" } },
                { id: "nb-only", values: { nb: "Bare bokmål" } },
                { id: "empty", values: { nb: "", nn: "" } }
            ]
        },
        { appOwner: "o", appName: "nb", resourceValues: [{ id: "both", values: { nb: "Bokmål" } }] }
    ];
    const appTextsByApp = validators.getAppTextsByApp(appResourceValues);

    it("is true when the app has the id in every language it has texts in", () => {
        expect(validators.appOverridesResource(appTextsByApp.get("o/nb-and-nn"), "both")).toBe(true);
        expect(validators.appOverridesResource(appTextsByApp.get("o/nb"), "both")).toBe(true);
    });

    it("is false when one of the app's languages falls back to the package's value", () => {
        expect(validators.appOverridesResource(appTextsByApp.get("o/nb-and-nn"), "nb-only")).toBe(false);
    });

    it("counts an empty value as the app's own text", () => {
        expect(validators.appOverridesResource(appTextsByApp.get("o/nb-and-nn"), "empty")).toBe(true);
    });

    it("is false when the app lacks the id, or its texts are unknown", () => {
        expect(validators.appOverridesResource(appTextsByApp.get("o/nb"), "nb-only")).toBe(false);
        expect(validators.appOverridesResource(appTextsByApp.get("o/missing-app"), "both")).toBe(false);
    });

    it("keys apps by owner as well as name", () => {
        expect(validators.getAppTextsByApp([{ appOwner: "x", appName: "nb", resourceValues: [] }]).has("o/nb")).toBe(false);
    });
});

describe("getUsageForResources marking overridden usage", () => {
    const usingId1 = { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } };
    const layouts = [
        { appOwner: "o", appName: "a", layoutName: "DisplayLayout", layout: usingId1 },
        { appOwner: "o", appName: "b", layoutName: "DisplayLayout", layout: usingId1 }
    ];
    const overriding = (appName: string) => ({ appOwner: "o", appName, resourceValues: [{ id: "id1", values: { nb: "Egen" } }] });

    it("marks the apps whose own texts replace the resource, and the resource when every app does", () => {
        const [entry] = validators.getUsageForResources(layouts, [{ id: "id1" }], [overriding("a"), overriding("b")]);
        expect(entry.usage.map((appUsage: ApiValue) => appUsage.overridden)).toEqual([true, true]);
        expect(entry.overriddenEverywhere).toBe(true);
    });

    it("does not mark the resource when one app still shows the package's value", () => {
        const [entry] = validators.getUsageForResources(layouts, [{ id: "id1" }], [overriding("a")]);
        expect(entry.usage.map((appUsage: ApiValue) => appUsage.overridden)).toEqual([true, undefined]);
        expect(entry.overriddenEverywhere).toBe(false);
    });

    it("does not mark an unused resource", () => {
        const [entry] = validators.getUsageForResources(layouts, [{ id: "id2" }], [overriding("a"), overriding("b")]);
        expect(entry.usage).toEqual([]);
        expect(entry.overriddenEverywhere).toBe(false);
    });
});

describe("appRepeatsResourceValue", () => {
    const resource = { id: "id1", values: { nb: "Hei", nn: "Hei", en: "Hi" } };
    const appTexts = (values: Record<string, string>) =>
        validators.getAppTextsByApp([{ appOwner: "o", appName: "a", resourceValues: [{ id: "id1", values }] }]).get("o/a");

    it("is true when every value the app gives the id is the package's", () => {
        expect(validators.appRepeatsResourceValue(appTexts({ nb: "Hei", nn: "Hei", en: "Hi" }), resource)).toBe(true);
        expect(validators.appRepeatsResourceValue(appTexts({ nb: "Hei" }), resource)).toBe(true);
    });

    it("is false when one of the app's values differs", () => {
        expect(validators.appRepeatsResourceValue(appTexts({ nb: "Hei", nn: "Hallo" }), resource)).toBe(false);
        expect(validators.appRepeatsResourceValue(appTexts({ nb: "Hei " }), resource)).toBe(false);
    });

    it("is false for a language the package has no value in", () => {
        expect(validators.appRepeatsResourceValue(appTexts({ nb: "Hei", se: "Hei" }), resource)).toBe(false);
    });

    it("is false when the app has no values for the id, or no copy of it", () => {
        expect(validators.appRepeatsResourceValue(appTexts({}), resource)).toBe(false);
        expect(validators.appRepeatsResourceValue(appTexts({ nb: "Hei" }), { id: "id2", values: { nb: "Hei" } })).toBe(false);
    });
});

describe("getUsageForResources marking copies with the same value", () => {
    const usingId1 = { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } };
    const layouts = [
        { appOwner: "o", appName: "a", layoutName: "DisplayLayout", layout: usingId1 },
        { appOwner: "o", appName: "b", layoutName: "DisplayLayout", layout: usingId1 }
    ];
    const copy = (appName: string, nb: string) => ({ appOwner: "o", appName, resourceValues: [{ id: "id1", values: { nb } }] });
    const resources = [{ id: "id1", values: { nb: "Hei" } }];

    it("marks the apps whose copy repeats the package's text, and the resource when any app does", () => {
        const [entry] = validators.getUsageForResources(layouts, resources, [copy("a", "Hei"), copy("b", "Egen")]);
        expect(entry.usage.map((appUsage: ApiValue) => appUsage.sameValue)).toEqual([true, undefined]);
        expect(entry.overriddenWithSameValue).toBe(true);
    });

    it("does not mark the resource when every copy has its own text", () => {
        const [entry] = validators.getUsageForResources(layouts, resources, [copy("a", "Egen"), copy("b", "Annen")]);
        expect(entry.overriddenWithSameValue).toBe(false);
    });
});

describe("getUsageForMissingResources", () => {
    it("returns missing usages and with local value", () => {
        const layouts = [
            { appOwner: "o", appName: "a", layout: { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } } }
        ];
        const missingResourceBindings = ["id1"];
        const appResourceValues = [{ appName: "a", appOwner: "o", resourceValues: [{ id: "id1", values: { nb: "Hei" } }] }];
        const result = validators.getUsageForMissingResources(layouts, missingResourceBindings, appResourceValues);
        expect(Array.isArray(result.missingResourcesUsage)).toBe(true);
        expect(Array.isArray(result.missingResourcesWithLocalValueUsage)).toBe(true);
    });

    it("names the subform on a subform layout's usage, and nothing on a main layout's", () => {
        const binding = { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } };
        const layouts = [
            { appOwner: "o", appName: "a", layoutName: "DisplayLayout", layout: binding },
            { appOwner: "o", appName: "a", layoutName: "sub-v1", subformAppName: "sub-v1", layout: binding }
        ];
        const result = validators.getUsageForMissingResources(layouts, ["id1"], []);
        const usageLayouts = result.missingResourcesUsage.map((entry: ApiValue) => entry.usage[0].layouts[0]);
        expect(Object.keys(usageLayouts[0])).not.toContain("subformAppName");
        expect(usageLayouts[1].subformAppName).toBe("sub-v1");
    });
});
