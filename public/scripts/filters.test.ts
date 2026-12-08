import type { ApiValue } from "./types.ts";

import {
    MAIN_FORM_FILTER_VALUE,
    filterComponentsByApplication,
    filterComponentsByTextInput,
    filterComponentsByType,
    filterComponentsByUsage,
    filterLocalResourcesUnusedInApplication,
    filterResources,
    filterResourcesByApplication,
    filterTextResourcesByTextInput,
    getComponentType,
    getResourcesWithSameValue
} from "./filters.ts";

describe("filterResources", () => {
    const resources = [
        {
            usage: [],
            missingFromDefaultTextResources: false,
            presence: "present",
            resource: { values: { nb: "Hei", nn: "Hei", en: "Hello" }, id: "id1" }
        },
        {
            usage: [{}],
            missingFromDefaultTextResources: false,
            presence: "present",
            resource: { values: { nb: "Hallo", nn: "Hallo", en: "Hello" }, id: "id2" }
        },
        {
            usage: [{}],
            missingFromDefaultTextResources: false,
            presence: "present",
            resource: { values: { nb: "Hei", nn: "Hei", en: "Hello" }, id: "id3" }
        },
        { usage: [], missingFromDefaultTextResources: true, presence: "present", resource: { values: { nb: "Unused", nn: "", en: "" }, id: "id4" } },
        { usage: [{}], missingFromDefaultTextResources: false, presence: "missing", resource: { values: { nb: "", nn: "", en: "" }, id: "id5" } },
        {
            usage: [{}],
            missingFromDefaultTextResources: false,
            presence: "localValue",
            resource: { values: { nb: "Lokal", nn: "", en: "" }, id: "id6" }
        },
        { usage: [{}], missingFromDefaultTextResources: false, presence: "present", resource: { values: { nb: "", nn: "", en: "" }, id: "id7" } }
    ];

    it("filters unused resources", () => {
        const result = filterResources(resources, "unused");
        expect(result).toHaveLength(1);
        expect(result[0].resource.id).toBe("id1");
    });

    it("leaves a resource the package shows itself out of the unused ones", () => {
        const packageText = {
            usage: [],
            missingFromDefaultTextResources: false,
            presence: "present",
            resource: { values: { nb: "Feil" }, id: "id10", usedByPackage: true }
        };
        const withPackageText = [...resources, packageText];
        expect(filterResources(withPackageText, "unused").map((r: ApiValue) => r.resource.id)).toEqual(["id1"]);
    });

    it("keeps a text an app has on its own when one of those apps does not name it", () => {
        const local = (id: string, usage: ApiValue[]) => ({ usage, presence: "local", resource: { values: { nb: "Lokal" }, id } });
        const withLocal = [
            ...resources,
            local("local.unused", [{ appOwner: "o", appName: "a", layouts: [], unused: true }]),
            local("local.used", [{ appOwner: "o", appName: "a", layouts: [{ layoutName: "skjema" }] }]),
            local("local.altinn", [{ appOwner: "o", appName: "a", layouts: [], answeredByAltinn: true }]),
            local("local.partly", [
                { appOwner: "o", appName: "a", layouts: [{ layoutName: "skjema" }] },
                { appOwner: "o", appName: "b", layouts: [], unused: true }
            ])
        ];
        expect(filterResources(withLocal, "unused").map((r: ApiValue) => r.resource.id)).toEqual(["id1", "local.unused", "local.partly"]);
    });

    it("filters resources overridden everywhere", () => {
        const withOverridden = [...resources, { ...resources[1], overriddenEverywhere: true, resource: { values: { nb: "Egen" }, id: "id8" } }];
        expect(filterResources(withOverridden, "overridden").map((r: ApiValue) => r.resource.id)).toEqual(["id8"]);
    });

    it("filters resources some app overrides with the same value", () => {
        const withSameValue = [...resources, { ...resources[1], overriddenWithSameValue: true, resource: { values: { nb: "Hallo" }, id: "id9" } }];
        expect(filterResources(withSameValue, "overridden-with-same-value").map((r: ApiValue) => r.resource.id)).toEqual(["id9"]);
    });

    it("filters used-once resources", () => {
        const result = filterResources(resources, "used-once");
        expect(result.some((r: ApiValue) => r.resource.id === "id2")).toBe(true);
    });

    it("filters with-duplicates", () => {
        const result = filterResources(resources, "with-duplicates");
        expect(result.some((r: ApiValue) => r.resource.id === "id1")).toBe(true);
        expect(result.some((r: ApiValue) => r.resource.id === "id3")).toBe(true);
    });

    it("filters missing", () => {
        const result = filterResources(resources, "missing");
        expect(result).toHaveLength(1);
        expect(result[0].resource.id).toBe("id5");
    });

    it("filters missing-with-local-value", () => {
        const result = filterResources(resources, "missing-with-local-value");
        expect(result).toHaveLength(1);
        expect(result[0].resource.id).toBe("id6");
    });

    it("filters missing-nb-translations", () => {
        const result = filterResources(resources, "missing-nb-translations");
        expect(result.some((r: ApiValue) => r.resource.id === "id7")).toBe(true);
    });

    it("filters missing-nn-translations", () => {
        const result = filterResources(resources, "missing-nn-translations");
        expect(result.some((r: ApiValue) => r.resource.id === "id7")).toBe(true);
    });

    it("filters missing-en-translations", () => {
        const result = filterResources(resources, "missing-en-translations");
        expect(result.some((r: ApiValue) => r.resource.id === "id7")).toBe(true);
    });

    it("filters all", () => {
        const result = filterResources(resources, "all");
        expect(result.some((r: ApiValue) => r.resource.id === "id1")).toBe(true);
        expect(result.some((r: ApiValue) => r.resource.id === "id2")).toBe(true);
    });

    it("returns all resources for unknown filter", () => {
        const result = filterResources(resources, "unknown");
        expect(result).toHaveLength(resources.length);
    });
});

describe("filterLocalResourcesUnusedInApplication", () => {
    const resources = [
        { usage: [], presence: "present", resource: { id: "package.unused" } },
        {
            usage: [
                { appOwner: "o", appName: "a", layouts: [{ layoutName: "skjema" }] },
                { appOwner: "o", appName: "b", layouts: [], unused: true }
            ],
            presence: "local",
            resource: { id: "unused.in.b" }
        },
        { usage: [{ appOwner: "p", appName: "a", layouts: [], unused: true }], presence: "local", resource: { id: "unused.in.other.owner" } }
    ];
    const ids = (result: ApiValue) => result.map((r: ApiValue) => r.resource.id);

    it("keeps a local text only where the chosen app's own copy is unused", () => {
        expect(ids(filterLocalResourcesUnusedInApplication(resources, "o", "b"))).toEqual(["package.unused", "unused.in.b"]);
        expect(ids(filterLocalResourcesUnusedInApplication(resources, "o", "a"))).toEqual(["package.unused"]);
        expect(ids(filterLocalResourcesUnusedInApplication(resources, undefined, "a"))).toEqual(["package.unused", "unused.in.other.owner"]);
    });

    it("keeps everything when no app is chosen", () => {
        expect(filterLocalResourcesUnusedInApplication(resources, "", "")).toBe(resources);
    });
});

describe("filterResourcesByApplication", () => {
    const resources = [
        { usage: [{ appOwner: "Owner1", appName: "App1" }], resource: { id: "id1" } },
        { usage: [{ appOwner: "Owner2", appName: "App2" }], resource: { id: "id2" } },
        {
            usage: [
                { appOwner: "Owner1", appName: "App1" },
                { appOwner: "Owner2", appName: "App2" }
            ],
            resource: { id: "id3" }
        },
        { usage: [{ appOwner: "Owner2", appName: "App1" }], resource: { id: "id5" } },
        { usage: [], resource: { id: "id4" } }
    ];

    it("filters by application owner and name", () => {
        const result = filterResourcesByApplication(resources, "Owner1", "App1");
        expect(result.map((r: ApiValue) => r.resource.id)).toEqual(["id1", "id3"]);
    });

    it("does not match a same-named app under a different owner", () => {
        const result = filterResourcesByApplication(resources, "Owner1", "App1");
        expect(result.map((r: ApiValue) => r.resource.id)).not.toContain("id5");
    });

    it("returns all if owner and name are falsy", () => {
        const result = filterResourcesByApplication(resources, "", "");
        expect(result).toHaveLength(resources.length);
    });

    describe("by form", () => {
        const main = { layoutName: "DisplayLayout" };
        const subform = (subformAppName: string) => ({ layoutName: subformAppName, subformAppName });
        const formResources = [
            { usage: [{ appOwner: "o", appName: "a", layouts: [main] }], resource: { id: "main-only" } },
            { usage: [{ appOwner: "o", appName: "a", layouts: [subform("sub-v1")] }], resource: { id: "sub-only" } },
            { usage: [{ appOwner: "o", appName: "a", layouts: [main, subform("other-v1")] }], resource: { id: "main-and-other" } },
            {
                usage: [
                    { appOwner: "o", appName: "a", layouts: [main] },
                    { appOwner: "o", appName: "b", layouts: [subform("sub-v1")] }
                ],
                resource: { id: "a-main-b-sub" }
            }
        ];
        const ids = (result: ApiValue) => result.map((r: ApiValue) => r.resource.id);

        it("selects the resources used in a subform, in any app", () => {
            expect(ids(filterResourcesByApplication(formResources, "", "", "sub-v1"))).toEqual(["sub-only", "a-main-b-sub"]);
        });

        it("selects the resources used in a main form", () => {
            expect(ids(filterResourcesByApplication(formResources, "", "", MAIN_FORM_FILTER_VALUE))).toEqual([
                "main-only",
                "main-and-other",
                "a-main-b-sub"
            ]);
        });

        it("matches the app and the form on the same usage", () => {
            // a-main-b-sub is used by app a, and in sub-v1, but not by app a in sub-v1.
            expect(ids(filterResourcesByApplication(formResources, "o", "a", "sub-v1"))).toEqual(["sub-only"]);
        });
    });
});

describe("filterTextResourcesByTextInput", () => {
    const resources = [
        { resource: { id: "greeting", values: { nb: "Hei", en: "Hello" } } },
        { resource: { id: "farewell", values: { nb: "Ha det", en: "Goodbye" } } },
        { resource: { id: "welcome", values: { nb: "Velkommen", en: "Welcome" } } }
    ];

    it("filters by id", () => {
        const result = filterTextResourcesByTextInput(resources, "greet", "id");
        expect(result).toHaveLength(1);
        expect(result[0].resource.id).toBe("greeting");
    });

    it("filters by value", () => {
        const result = filterTextResourcesByTextInput(resources, "good", "value");
        expect(result).toHaveLength(1);
        expect(result[0].resource.id).toBe("farewell");
    });

    it("returns all if textFilter is empty", () => {
        const result = filterTextResourcesByTextInput(resources, "", "id");
        expect(result).toHaveLength(resources.length);
    });
});

describe("getResourcesWithSameValue", () => {
    const resources = [
        { resource: { id: "id1", values: { nb: "Hei" } }, missingFromDefaultTextResources: false },
        { resource: { id: "id2", values: { nb: "Hallo" } }, missingFromDefaultTextResources: false },
        { resource: { id: "id3", values: { nb: "Hei" } }, missingFromDefaultTextResources: false },
        { resource: { id: "id4", values: { nb: "Hei" } }, missingFromDefaultTextResources: true }
    ];

    it("finds resources with same nb value and different id", () => {
        const result = getResourcesWithSameValue(resources, resources[0]);
        expect(result.map((r: ApiValue) => r.resource.id)).toContain("id3");
        expect(result.map((r: ApiValue) => r.resource.id)).not.toContain("id1");
        expect(result.map((r: ApiValue) => r.resource.id)).not.toContain("id4");
    });

    it("returns empty array if no matches", () => {
        const result = getResourcesWithSameValue(resources, resources[1]);
        expect(result).toHaveLength(0);
    });

    it("returns empty array if resources is empty", () => {
        const result = getResourcesWithSameValue([], resources[0]);
        expect(result).toEqual([]);
    });
});

describe("getComponentType", () => {
    it("categorizes base, layout and data components", () => {
        expect(getComponentType("custom-field")).toBe("base");
        expect(getComponentType("custom-table")).toBe("base");
        expect(getComponentType("custom-dispensasjon")).toBe("layout");
        expect(getComponentType("custom-gjenpart-nabovarsel")).toBe("layout");
        expect(getComponentType("custom-field-data")).toBe("data");
        expect(getComponentType("custom-table-part")).toBe("data");
    });

    it("treats unknown tag names as data", () => {
        expect(getComponentType("something-unknown")).toBe("data");
        expect(getComponentType(undefined as unknown as string)).toBe("data");
    });
});

describe("filterComponentsByUsage", () => {
    const components = [
        { tagName: "custom-field", usages: [] },
        { tagName: "custom-header", usages: [{ id: "a" }] },
        { tagName: "custom-table", usages: [{ id: "b" }, { id: "c" }] }
    ];

    it("returns unused components", () => {
        expect(filterComponentsByUsage(components, "unused")!.map((c: ApiValue) => c.tagName)).toEqual(["custom-field"]);
    });

    it("returns components used exactly once", () => {
        expect(filterComponentsByUsage(components, "used-once")!.map((c: ApiValue) => c.tagName)).toEqual(["custom-header"]);
    });

    it("returns all components for 'all' or unknown", () => {
        expect(filterComponentsByUsage(components, "all")!).toHaveLength(components.length);
        expect(filterComponentsByUsage(components, "whatever")!).toHaveLength(components.length);
    });
});

describe("filterComponentsByApplication", () => {
    const components = [
        { tagName: "custom-field", usages: [{ appOwner: "Owner1", appName: "App1" }] },
        { tagName: "custom-header", usages: [{ appOwner: "Owner2", appName: "App1" }] },
        {
            tagName: "custom-table",
            usages: [
                { appOwner: "Owner1", appName: "App1" },
                { appOwner: "Owner2", appName: "App2" }
            ]
        },
        { tagName: "custom-list", usages: [] }
    ];

    it("filters by owner and name and does not collide on same name", () => {
        const result = filterComponentsByApplication(components, "Owner1", "App1");
        expect(result!.map((c: ApiValue) => c.tagName)).toEqual(["custom-field", "custom-table"]);
    });

    it("returns all when owner and name are falsy", () => {
        expect(filterComponentsByApplication(components, "", "")).toHaveLength(components.length);
    });

    describe("by form", () => {
        const formComponents = [
            { tagName: "main-only", usages: [{ appOwner: "o", appName: "a" }] },
            { tagName: "sub-only", usages: [{ appOwner: "o", appName: "a", subformAppName: "sub-v1" }] },
            {
                tagName: "a-main-b-sub",
                usages: [
                    { appOwner: "o", appName: "a" },
                    { appOwner: "o", appName: "b", subformAppName: "sub-v1" }
                ]
            },
            { tagName: "other-sub", usages: [{ appOwner: "o", appName: "a", subformAppName: "other-v1" }] }
        ];
        const tagNames = (result: ApiValue) => result.map((c: ApiValue) => c.tagName);

        it("selects the components used in a subform, in any app", () => {
            expect(tagNames(filterComponentsByApplication(formComponents, "", "", "sub-v1"))).toEqual(["sub-only", "a-main-b-sub"]);
        });

        it("selects the components used in a main form", () => {
            expect(tagNames(filterComponentsByApplication(formComponents, "", "", MAIN_FORM_FILTER_VALUE))).toEqual(["main-only", "a-main-b-sub"]);
        });

        it("matches the app and the form on the same usage", () => {
            expect(tagNames(filterComponentsByApplication(formComponents, "o", "a", "sub-v1"))).toEqual(["sub-only"]);
        });
    });
});

describe("filterComponentsByType", () => {
    const components = [
        { tagName: "custom-field", usages: [] },
        { tagName: "custom-field-data", usages: [] },
        { tagName: "custom-dispensasjon", usages: [] }
    ];

    it("filters by category", () => {
        expect(filterComponentsByType(components, "base")!.map((c: ApiValue) => c.tagName)).toEqual(["custom-field"]);
        expect(filterComponentsByType(components, "data")!.map((c: ApiValue) => c.tagName)).toEqual(["custom-field-data"]);
        expect(filterComponentsByType(components, "layout")!.map((c: ApiValue) => c.tagName)).toEqual(["custom-dispensasjon"]);
    });

    it("returns all when type is falsy", () => {
        expect(filterComponentsByType(components, "")).toHaveLength(components.length);
    });
});

describe("filterComponentsByTextInput", () => {
    const components = [
        { tagName: "custom-field", usages: [{ id: "firstName" }] },
        { tagName: "custom-table", usages: [{ id: "personTable" }] }
    ];

    it("matches by tag name", () => {
        expect(filterComponentsByTextInput(components, "table", "tag")!.map((c: ApiValue) => c.tagName)).toEqual(["custom-table"]);
    });

    it("matches by usage id", () => {
        expect(filterComponentsByTextInput(components, "firstname", "id")!.map((c: ApiValue) => c.tagName)).toEqual(["custom-field"]);
    });

    it("returns all when the text filter is empty", () => {
        expect(filterComponentsByTextInput(components, "", "tag")).toHaveLength(components.length);
    });
});

describe("the texts apps have on their own", () => {
    const shared = { resource: { id: "resource.pakke.saksaar", values: { nb: "Saksår", nn: "Saksår" } }, usage: [{}] };
    const sharedTwin = { resource: { id: "resource.pakke.aar", values: { nb: "Saksår" } }, usage: [] };
    const local = { resource: { id: "planforslag.saksaar", values: { nb: "Saksår" } }, usage: [{}], presence: "local" };
    const otherLocal = { resource: { id: "varsel.saksaar", values: { nb: "Saksår" } }, usage: [{}], presence: "local" };
    const ownLocal = { resource: { id: "planforslag.egen", values: { nb: "Egen tekst" } }, usage: [{}], presence: "local" };
    const missingWithLocalValue = { resource: { id: "custom.saksaar", values: { nb: "Saksår" } }, usage: [{}], presence: "localValue" };
    const resources = [shared, sharedTwin, local, otherLocal, ownLocal, missingWithLocalValue];
    const ids = (list: ApiValue[]) => list.map((res: ApiValue) => res.resource.id);

    it("count only the package's resources as their duplicates", () => {
        expect(ids(getResourcesWithSameValue(resources, local))).toEqual(["resource.pakke.saksaar", "resource.pakke.aar"]);
    });

    it("are never counted as duplicates of anything else", () => {
        expect(ids(getResourcesWithSameValue(resources, shared))).toEqual(["resource.pakke.aar", "custom.saksaar"]);
    });

    it("are listed on their own, and with a shared duplicate", () => {
        expect(ids(filterResources(resources, "local"))).toEqual(["planforslag.saksaar", "varsel.saksaar", "planforslag.egen"]);
        expect(ids(filterResources(resources, "local-with-shared-duplicate"))).toEqual(["planforslag.saksaar", "varsel.saksaar"]);
    });

    it("are left out of the checks of the package's resources", () => {
        expect(ids(filterResources(resources, "used-once"))).toEqual(["resource.pakke.saksaar", "custom.saksaar"]);
        expect(ids(filterResources(resources, "missing-nn-translations"))).toEqual(["resource.pakke.aar", "custom.saksaar"]);
        expect(ids(filterResources(resources, "missing-nb-translations"))).toEqual([]);
        expect(ids(filterResources(resources, "missing-en-translations"))).toEqual([
            "resource.pakke.saksaar",
            "resource.pakke.aar",
            "custom.saksaar"
        ]);
    });
});
