import * as validators from "./validators.ts";
import appFrontendTextKeys from "../../src/data/altinn/app-frontend-text-keys.json";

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

describe("getUnusedResourceBindings", () => {
    it("lists the app's texts nothing binds, other than the altinn.* ids and the logo's texts, which Altinn reads itself", () => {
        const textResources = {
            resources: [{ id: "bound" }, { id: "loose" }, { id: "altinn.formPdfFileName" }, { id: "appLogo.url" }, { id: "appLogo.altText" }]
        };
        expect(validators.getUnusedResourceBindings(new Set(["bound"]), textResources)).toEqual(["loose"]);
    });

    it("leaves out app-frontend's own text keys, which an app has a text for to replace app-frontend's", () => {
        const textResources = { resources: [{ id: "general.accessibility" }, { id: "general.loose" }] };
        expect(validators.getUnusedResourceBindings(new Set(), textResources)).toEqual(["general.loose"]);
    });
});

describe("validateResources", () => {
    const headerId = "resource.utfallBesvarelse.utfallSvar.annet.header";
    const unusedWith = (layout: ApiValue, ...ids: string[]) => {
        localStorage.setItem("code", JSON.stringify(layout));
        localStorage.setItem("textResources", JSON.stringify({ language: "nb", resources: ids.map((id) => ({ id, value: "Tekst" })) }));
        return validators.validateResources().unusedResourceBindings;
    };

    afterEach(() => localStorage.clear());

    it("counts a text a placed component builds the id of from the form data as used", () => {
        const layout = [
            { id: "f", type: "Custom", tagName: "custom-field-data" },
            { id: "u", type: "Custom", tagName: "custom-grouplist-utfall-svar-type" }
        ];
        expect(unusedWith(layout, headerId, "app.loose")).toEqual(["app.loose"]);
    });

    it("lists that text as unused when no placed component builds it", () => {
        expect(unusedWith([{ id: "f", type: "Custom", tagName: "custom-field-data" }], headerId)).toEqual([headerId]);
        expect(unusedWith({}, headerId)).toEqual([headerId]);
    });

    it("counts a text named by a text expression on a custom component as used", () => {
        const layout = [
            {
                id: "p",
                type: "Custom",
                tagName: "custom-paragraph-text",
                textResourceBindings: { title: ["concat", ["text", "app.expression"], "!"] }
            }
        ];
        expect(unusedWith(layout, "app.expression", "app.loose")).toEqual(["app.loose"]);
    });

    it("counts a text a custom component's own binding names as used", () => {
        const layout = [{ id: "h", type: "Custom", tagName: "custom-header-text", resourceBindings: { title: "app.bound" } }];
        expect(unusedWith(layout, "app.bound", "app.loose")).toEqual(["app.loose"]);
    });

    describe("missing ids and literal texts", () => {
        const check = (layout: ApiValue, ...ids: string[]) => {
            localStorage.setItem("code", JSON.stringify(layout));
            localStorage.setItem("textResources", JSON.stringify({ language: "nb", resources: ids.map((id) => ({ id, value: "Tekst" })) }));
            const { missingResourceBindings, literalValues } = validators.validateResources();
            return { missing: missingResourceBindings, literal: literalValues };
        };

        afterEach(() => {
            globalThis.defaultTextResources = undefined;
        });

        it("reports nothing for an empty layout, though Altinn reads ids such as appName by itself", () => {
            expect(check([])).toEqual({ missing: [], literal: [] });
        });

        it("tells literal text from a missing id on Altinn's own components, also when it is one word or an address", () => {
            const layout = [
                { id: "h", type: "Header", textResourceBindings: { title: "Dato", description: "app.missing" } },
                { id: "l", type: "Link", textResourceBindings: { title: "Les mer", target: "https://www.example.com/side" } },
                { id: "t", type: "Tabs", tabs: [{ id: "a", title: "Adresse", children: [] }] },
                { id: "r", type: "RadioButtons", options: [{ value: "1", label: "Ja" }] }
            ];
            expect(check(layout)).toEqual({
                missing: ["app.missing"],
                literal: ["Dato", "Les mer", "https://www.example.com/side", "Adresse", "Ja"]
            });
        });

        it("reports no text the app, the package or Altinn has, whatever the shape of its id", () => {
            globalThis.defaultTextResources = { resources: [{ id: "resource.package.title" }] };
            const bindings = {
                a: "app.title",
                b: "Tittel",
                c: "resource.package.title",
                d: "general.accessibility",
                e: "appName",
                f: ""
            };
            expect(check([{ id: "h", type: "Header", textResourceBindings: bindings }], "app.title", "Tittel")).toEqual({ missing: [], literal: [] });
        });

        it("reports a custom component's own binding as missing without the shape of an id, and as literal only with a space", () => {
            const layout = [
                { id: "a", type: "Custom", tagName: "custom-header-text", resourceBindings: { title: "Dato" } },
                { id: "b", type: "Custom", tagName: "custom-header-text", resourceBindings: { title: "Dato for vedtak" } }
            ];
            expect(check(layout)).toEqual({ missing: ["Dato"], literal: ["Dato for vedtak"] });
        });

        it("reads a custom component's text resource bindings and text expressions as Altinn's", () => {
            const layout = [
                {
                    id: "a",
                    type: "Custom",
                    tagName: "custom-paragraph-text",
                    textResourceBindings: { title: "Dato", text: ["text", "app.expression"] }
                }
            ];
            expect(check(layout)).toEqual({ missing: ["app.expression"], literal: ["Dato"] });
        });

        it("reports an id both kinds of component name once", () => {
            const layout = [
                { id: "a", type: "Custom", tagName: "custom-header-text", resourceBindings: { title: "app.shared" } },
                { id: "b", type: "Header", textResourceBindings: { title: "app.shared" } }
            ];
            expect(check(layout)).toEqual({ missing: ["app.shared"], literal: [] });
        });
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

describe("getResourceBindingsFromComponent for a custom component's textResourceBindings", () => {
    const props = { type: "Custom", tagName: "custom-paragraph-text", textResourceBindings: { title: "tekst.tittel" } };

    it("reads them as Altinn's bindings, since app-frontend looks them up", () => {
        for (const componentType of ["altinn", "all"]) {
            const set = new Set();
            validators.getResourceBindingsFromComponent(set, props, componentType);
            expect(set.has("tekst.tittel")).toBe(true);
        }
    });

    it("does not read them as the custom component's own bindings", () => {
        const set = new Set();
        validators.getResourceBindingsFromComponent(set, props, "custom");
        expect(set.has("tekst.tittel")).toBe(false);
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

describe("getComponentTextIds per kind of component", () => {
    it("finds a resource binding on a custom component", () => {
        const component = { tagName: "X", type: "Custom", resourceBindings: { a: "id1" } };
        const resource = { id: "id1" };
        expect(validators.getComponentTextIds(component).has(resource.id)).toBe(true);
    });
    it("does not read resourceBindings on Altinn's own components, which use textResourceBindings", () => {
        const component = { tagName: "X", type: "Altinn", resourceBindings: { a: "id1" } };
        const resource = { id: "id1" };
        expect(validators.getComponentTextIds(component).has(resource.id)).toBe(false);
    });
    it("finds a text resource binding on one of Altinn's own components", () => {
        const component = { id: "g", type: "Group", textResourceBindings: { title: "resource.fakturamottaker.title" } };
        expect(validators.getComponentTextIds(component).has("resource.fakturamottaker.title")).toBe(true);
        expect(validators.getComponentTextIds(component).has("resource.other.title")).toBe(false);
    });
    it("finds an option label on one of Altinn's own components", () => {
        const component = { id: "r", type: "RadioButtons", options: [{ label: "resource.ja", value: "true" }] };
        expect(validators.getComponentTextIds(component).has("resource.ja")).toBe(true);
    });
});

describe("getComponentTextIds with text expressions and option texts", () => {
    const resource = { id: "resource.innspill.frist-1.text" };

    it("finds a text expression on a custom component, at any depth", () => {
        const component = {
            id: "innspill-frist",
            type: "Custom",
            tagName: "custom-paragraph-text",
            textResourceBindings: { title: ["concat", ["text", "resource.innspill.frist-1.text"], " ", ["dataModel", "frist"]] }
        };
        expect(validators.getComponentTextIds(component).has(resource.id)).toBe(true);
    });
    it("finds a text expression on one of Altinn's own components", () => {
        const component = { id: "p1", type: "Paragraph", hidden: ["equals", ["text", "resource.innspill.frist-1.text"], ""] };
        expect(validators.getComponentTextIds(component).has(resource.id)).toBe(true);
    });
    it("does not look through the form data a component is read with", () => {
        const component = { id: "p1", type: "Paragraph", formData: { value: ["text", "resource.innspill.frist-1.text"] } };
        expect(validators.getComponentTextIds(component).has(resource.id)).toBe(false);
    });
    it("finds an option's description and help text", () => {
        const component = {
            id: "r1",
            type: "RadioButtons",
            options: [{ value: "1", label: "Ja", description: "resource.a.description", helpText: "resource.a.help" }]
        };
        expect(validators.getComponentTextIds(component).has("resource.a.description")).toBe(true);
        expect(validators.getComponentTextIds(component).has("resource.a.help")).toBe(true);
    });
});

describe("isTextResourceId", () => {
    it("is true for ids made of parts joined by dots", () => {
        expect(validators.isTextResourceId("resource.fakturamottaker.title")).toBe(true);
        expect(validators.isTextResourceId("planuttalelse.title")).toBe(true);
        expect(validators.isTextResourceId("resource.innspill.frist-1.text")).toBe(true);
        expect(validators.isTextResourceId("general.accessibility_url")).toBe(true);
    });
    it("is false for a URL, which a footer link gives as its target", () => {
        expect(validators.isTextResourceId("https://www.altinn.no/om-altinn/tilgjengelighet/")).toBe(false);
        expect(validators.isTextResourceId("www.altinn.no/om")).toBe(false);
    });
    it("is false for dots that do not join two parts", () => {
        expect(validators.isTextResourceId(".title")).toBe(false);
        expect(validators.isTextResourceId("resource.")).toBe(false);
        expect(validators.isTextResourceId("resource..title")).toBe(false);
    });
    it("is false for literal text, which app-frontend shows as it is", () => {
        expect(validators.isTextResourceId("Signer")).toBe(false);
        expect(validators.isTextResourceId("Prøv igjen")).toBe(false);
        expect(validators.isTextResourceId("Det oppsto en feil ved generering av PDF.")).toBe(false);
        expect(validators.isTextResourceId("resource.a\ttitle")).toBe(false);
    });
    it("is false for anything but a string", () => {
        expect(validators.isTextResourceId(["equals", 1, 1])).toBe(false);
        expect(validators.isTextResourceId(undefined)).toBe(false);
    });
});

describe("isAppFrontendTextKey", () => {
    it("is true for a key app-frontend has a text of its own for", () => {
        expect(validators.isAppFrontendTextKey("general.accessibility")).toBe(true);
        expect(validators.isAppFrontendTextKey("general.accessibility_url")).toBe(true);
    });
    it("is false for any other id", () => {
        expect(validators.isAppFrontendTextKey("resource.fakturamottaker.title")).toBe(false);
        expect(validators.isAppFrontendTextKey("general")).toBe(false);
    });
});

describe("isAltinnAnsweredTextId", () => {
    it("is true for an id Altinn reads without a binding, and for app-frontend's own keys", () => {
        expect(validators.isAltinnAnsweredTextId("appName")).toBe(true);
        expect(validators.isAltinnAnsweredTextId("signing.summary.title")).toBe(true);
        expect(validators.isAltinnAnsweredTextId("general.accessibility")).toBe(true);
    });
    it("is true for the logo's texts, which Altinn reads when the app takes its logo from the text resources", () => {
        expect(validators.isAltinnAnsweredTextId("appLogo.url")).toBe(true);
        expect(validators.isAltinnAnsweredTextId("appLogo.altText")).toBe(true);
    });
    it("is false for any other id, including resource.attachmentList.title, which nothing reads since it left the package", () => {
        expect(validators.isAltinnAnsweredTextId("resource.fakturamottaker.title")).toBe(false);
        expect(validators.isAltinnAnsweredTextId("resource.attachmentList.title")).toBe(false);
    });
});

describe("getComponentTextIds", () => {
    it("reads a custom component's resource bindings and its text expressions", () => {
        const ids = validators.getComponentTextIds({
            id: "c1",
            type: "Custom",
            tagName: "custom-field-data",
            resourceBindings: { title: "egen.tittel" },
            hidden: ["equals", ["text", "uttrykk.tekst"], "x"]
        } as ApiValue);
        expect(ids.has("egen.tittel")).toBe(true);
        expect(ids.has("uttrykk.tekst")).toBe(true);
    });
    it("reads every text id an if expression in a text resource binding can give, and not the strings it compares", () => {
        const ids = validators.getComponentTextIds({
            id: "h1",
            type: "Header",
            textResourceBindings: {
                title: [
                    "if",
                    ["equals", ["dataModel", "kode"], "BEGR"],
                    "tittel.begr",
                    "else",
                    ["if", ["equals", ["dataModel", "kode"], "FORE"], "tittel.fore", "else", "tittel.annen"]
                ],
                description: ["if", ["equals", ["dataModel", "kode"], "X"], "beskrivelse.x"]
            }
        } as ApiValue);
        expect([...ids].sort()).toEqual(["beskrivelse.x", "tittel.annen", "tittel.begr", "tittel.fore"]);
    });
    it("reads no text id from the result of any other expression than if and text", () => {
        const ids = validators.getComponentTextIds({
            id: "p1",
            type: "Custom",
            tagName: "custom-paragraph-text",
            textResourceBindings: { title: ["concat", ["text", "felt.navn"], "felt.skille", ["dataModel", "navn"]] }
        } as ApiValue);
        expect([...ids]).toEqual(["felt.navn"]);
    });
    it("reads a custom component's text resource bindings, which app-frontend hands it as text", () => {
        const ids = validators.getComponentTextIds({
            id: "c1",
            type: "Custom",
            tagName: "custom-paragraph-text",
            textResourceBindings: { title: "avsnitt.tekst" }
        } as ApiValue);
        expect(ids.has("avsnitt.tekst")).toBe(true);
    });
    it("reads the text resource bindings and option texts of one of Altinn's own components, literal text included", () => {
        const ids = validators.getComponentTextIds({
            id: "r1",
            type: "RadioButtons",
            textResourceBindings: { title: "valg.tittel", description: "Velg ett" },
            options: [{ label: "valg.ja", description: "valg.ja.beskrivelse", value: "true" }]
        } as ApiValue);
        expect([...ids]).toEqual(["valg.tittel", "Velg ett", "valg.ja", "valg.ja.beskrivelse"]);
    });
    describe("in the other texts of Altinn's own components", () => {
        const idsOf = (component: ApiValue) => [...validators.getComponentTextIds(component)].sort();

        it("reads a subform's column headers, but not what its cells show", () => {
            const tableColumns = [
                { headerContent: "kolonne.en", cellContent: { query: "felt.en", default: "felt.to" } },
                { headerContent: "kolonne.to" }
            ];
            expect(idsOf({ id: "s1", type: "Subform", layoutSet: "sett.en", tableColumns })).toEqual(["kolonne.en", "kolonne.to"]);
        });
        it("reads the titles of tabs, but not their ids, icons or children", () => {
            const tabs = [{ id: "fane.id", title: "fane.tittel", icon: "fane.ikon", children: ["fane.barn"] }];
            expect(idsOf({ id: "t1", type: "Tabs", tabs })).toEqual(["fane.tittel"]);
        });
        it("reads the texts of cards, but not their media or children", () => {
            const cards = [{ media: "kort.bilde", title: "kort.tittel", description: "kort.tekst", footer: "kort.bunn", children: ["kort.barn"] }];
            expect(idsOf({ id: "c1", type: "Cards", cards })).toEqual(["kort.bunn", "kort.tekst", "kort.tittel"]);
        });
        it("reads the headers of a table and a list, but not the fields they show", () => {
            const columns = [{ header: "tabell.navn", accessors: ["felt.navn"] }];
            expect(idsOf({ id: "t1", type: "SimpleTable", columns })).toEqual(["tabell.navn"]);
            expect(idsOf({ id: "l1", type: "List", tableHeaders: { navn: "liste.navn" }, sortableColumns: ["felt.navn"] })).toEqual(["liste.navn"]);
        });
        it("reads the texts of grid cells, also in the rows around a repeating group", () => {
            const rows = (name: string) => [
                { cells: [null, { component: "felt.a" }, { labelFrom: "felt.b" }, { text: name, help: `${name}.hjelp` }] }
            ];
            expect(idsOf({ id: "g1", type: "Grid", rows: rows("rad.en") })).toEqual(["rad.en", "rad.en.hjelp"]);
            expect(idsOf({ id: "r1", type: "RepeatingGroup", rowsBefore: rows("rad.over"), rowsAfter: rows("rad.under") })).toEqual([
                "rad.over",
                "rad.over.hjelp",
                "rad.under",
                "rad.under.hjelp"
            ]);
        });
        it("reads the texts of options made from a repeating group, but not the group or the value", () => {
            const source = { group: "modell.gruppe", value: "modell.verdi", label: "valg.navn", description: "valg.tekst", helpText: "valg.hjelp" };
            expect(idsOf({ id: "d1", type: "Dropdown", source })).toEqual(["valg.hjelp", "valg.navn", "valg.tekst"]);
        });
        it("reads none from empty texts or lists and items of another shape", () => {
            expect(idsOf({ id: "t1", type: "Tabs", tabs: [{ title: "" }, null, "tekst.a", { title: 1 }], options: "tekst.b", cards: null })).toEqual(
                []
            );
        });
        it("reads none of them on a custom component, which app-frontend does not look up", () => {
            const component = { id: "x1", type: "Custom", tagName: "custom-field-data", tabs: [{ title: "fane.tittel" }] };
            expect(idsOf(component)).not.toContain("fane.tittel");
        });
    });
});

describe("the vendored list of app-frontend's own text keys", () => {
    it("is read from a pinned app-frontend release, and holds its keys once each, in order", () => {
        expect(/\/app-frontend-react\/v\d+\.\d+\.\d+\//.test(appFrontendTextKeys.source)).toBe(true);
        expect(appFrontendTextKeys.keys.length > 100).toBe(true);
        expect(appFrontendTextKeys.keys).toEqual([...new Set(appFrontendTextKeys.keys)].sort());
        expect(appFrontendTextKeys.keys.every((key: string) => validators.isTextResourceId(key))).toBe(true);
    });
});

describe("getMissingAltinnResourceBindings", () => {
    const layoutWith = (...components: ApiValue[]) => ({
        appOwner: "o",
        appName: "a",
        layoutName: "skjema",
        layout: { data: { layout: components } }
    });

    it("finds the text resource ids Altinn's own components bind that the package does not have", () => {
        const layouts = [
            layoutWith(
                { id: "g1", type: "Group", textResourceBindings: { title: "resource.in.package", description: "resource.not.in.package" } },
                { id: "b1", type: "Button", textResourceBindings: { title: "Signer" } },
                { id: "h1", type: "Header", textResourceBindings: { title: "appName" } },
                { id: "s1", type: "SigningActions", textResourceBindings: { title: "signing.summary.title" } },
                { id: "n1", type: "NavigationButtons", textResourceBindings: { next: "general.accessibility" } },
                { id: "l1", type: "Link", textResourceBindings: { title: "resource.lenke.title", target: "https://www.altinn.no/om-altinn/" } },
                { id: "p1", type: "Paragraph", textResourceBindings: { title: ["concat", "a", "b"] } },
                { id: "r1", type: "RadioButtons", options: [{ label: "radio.ja", value: "true" }] }
            )
        ];
        const result = validators.getMissingAltinnResourceBindings(layouts, [{ id: "resource.in.package" }], new Set());
        expect(result).toEqual(["resource.not.in.package", "resource.lenke.title", "radio.ja"]);
    });

    it("finds the ids of text expressions, on custom components as well, and nothing in the form data", () => {
        const layouts = [
            layoutWith(
                {
                    id: "c1",
                    type: "Custom",
                    tagName: "custom-paragraph-text",
                    textResourceBindings: { title: ["concat", ["text", "mottaker.orgnrPre"], ["text", "Prøv igjen"], ["text", ["dataModel", "a"]]] }
                },
                {
                    id: "p1",
                    type: "Paragraph",
                    textResourceBindings: { title: ["if", true, ["text", "hoering.start"], "else", ["text", "resource.in.package"]] }
                }
            )
        ];
        const result = validators.getMissingAltinnResourceBindings(layouts, [{ id: "resource.in.package" }], new Set());
        expect([...result].sort()).toEqual(["hoering.start", "mottaker.orgnrPre"]);
    });

    it("leaves out the ids a custom component binds, and does not read custom components", () => {
        const layouts = [
            layoutWith(
                { id: "g1", type: "Group", textResourceBindings: { title: "resource.shared.title" } },
                { id: "c1", type: "Custom", tagName: "custom-field-data", resourceBindings: { title: "resource.custom.title" } }
            )
        ];
        const result = validators.getMissingAltinnResourceBindings(layouts, [], new Set(["resource.shared.title"]));
        expect(result).toEqual([]);
    });
});

describe("getUsageForMissingResources for an id Altinn's own components bind", () => {
    it("separates the apps that have their own text for it from those that have none", () => {
        const group = { id: "g1", type: "Group", textResourceBindings: { title: "resource.local.title" } };
        const layouts = [
            { appOwner: "o", appName: "has-text", layoutName: "form/skjema", layout: { data: { layout: [group] } } },
            { appOwner: "o", appName: "no-text", layoutName: "form/skjema", layout: { data: { layout: [group] } } }
        ];
        const appResourceValues = [{ appOwner: "o", appName: "has-text", resourceValues: [{ id: "resource.local.title", values: { nb: "Lokal" } }] }];
        const result = validators.getUsageForMissingResources(layouts, ["resource.local.title"], appResourceValues);
        expect(result.missingResourcesUsage.map((entry: ApiValue) => entry.usage[0].appName)).toEqual(["no-text"]);
        expect(result.missingResourcesWithLocalValueUsage.map((entry: ApiValue) => entry.usage[0].appName)).toEqual(["has-text"]);
    });
});

describe("getUsageByTextId", () => {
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
        const result = validators.getUsageByTextId(layouts).get("id1")!;
        expect(result.length).toBe(1);
        expect(result[0].appName).toBe("a");
        expect(result[0].layouts.length).toBe(1);
        expect(result[0].layouts[0].layoutName).toBe("DisplayLayout");
        expect(result[0].layouts[0].componentsUsingResource.length).toBe(1);
    });

    it("keeps apps apart whose owner and name join the same way with a hyphen", () => {
        const binding = { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } };
        const layouts = [
            { appOwner: "a-b", appName: "c", layoutName: "DisplayLayout", layout: binding },
            { appOwner: "a", appName: "b-c", layoutName: "DisplayLayout", layout: binding }
        ];
        const result = validators.getUsageByTextId(layouts).get("id1")!;
        expect(result.map((usage: ApiValue) => `${usage.appOwner}/${usage.appName}`)).toEqual(["a-b/c", "a/b-c"]);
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
        const result = validators.getUsageByTextId(layouts).get("id1")!;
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
        const result = validators.getUsageByTextId(layouts).get("id1")!;
        expect(Object.keys(result[0].layouts[0])).not.toContain("subformAppName");
        expect(result[0].layouts[1].subformAppName).toBe("sub-v1");
    });

    it("lists a component once for an id it binds twice, and every component of a layout under one entry", () => {
        const layout = [
            { id: "c1", tagName: "X", type: "Custom", resourceBindings: { a: "id1", b: "id1", c: "id2" } },
            { id: "c2", tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }
        ];
        const usage = validators.getUsageByTextId([{ appOwner: "o", appName: "a", layoutName: "p", layout: { data: { layout } } }]);
        expect(usage.get("id1")).toEqual([
            { appOwner: "o", appName: "a", layouts: [{ layoutName: "p", componentsUsingResource: [layout[0], layout[1]] }] }
        ]);
        expect(usage.get("id2")![0].layouts[0].componentsUsingResource).toEqual([layout[0]]);
    });

    it("has no entry for an id no layout binds, and none at all without layouts", () => {
        const layouts = [
            { appOwner: "o", appName: "a", layout: { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id2" } }] } } }
        ];
        expect(validators.getUsageByTextId(layouts).has("id1")).toBe(false);
        expect(validators.getUsageByTextId([undefined, { appOwner: "o", appName: "a" }]).size).toBe(0);
        expect(validators.getUsageByTextId(undefined).size).toBe(0);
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

    it("counts a package resource one of Altinn's own components uses, and marks an app copy with the same value", () => {
        const layouts = [
            {
                appOwner: "o",
                appName: "a",
                layoutName: "hovedskjema/oversendelsesbrev",
                layout: { data: { layout: [{ id: "g1", type: "Group", textResourceBindings: { title: "resource.fakturamottaker.title" } }] } }
            }
        ];
        const resources = [{ id: "resource.fakturamottaker.title", values: { nb: "Fakturamottaker" } }];
        const appResourceValues = [
            { appOwner: "o", appName: "a", resourceValues: [{ id: "resource.fakturamottaker.title", values: { nb: "Fakturamottaker" } }] }
        ];
        const [result] = validators.getUsageForResources(layouts, resources, appResourceValues);
        expect(result.usage).toHaveLength(1);
        expect(result.usage[0].layouts[0].layoutName).toBe("hovedskjema/oversendelsesbrev");
        expect(result.overriddenWithSameValue).toBe(true);
    });

    it("reads each component once, however many texts it looks up", () => {
        let reads = 0;
        const component = {
            type: "Custom",
            tagName: "X",
            get resourceBindings() {
                reads++;
                return { a: "id1" };
            }
        };
        const layouts = [{ appOwner: "o", appName: "a", layout: { data: { layout: [component] } } }];
        const readsFor = (count: number) => {
            reads = 0;
            validators.getUsageForResources(
                layouts,
                Array.from({ length: count }, (_, index) => ({ id: `id${index}` }))
            );
            return reads;
        };
        expect(readsFor(50)).toBe(readsFor(1));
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

describe("getUsageForResources for an id Altinn reads in every app", () => {
    const naming = { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "pdfPreviewText" } }] } };
    const app = (appName: string, nb?: string) => ({
        appOwner: "o",
        appName,
        resourceValues: nb === undefined ? [{ id: "other", values: { nb: "Annen" } }] : [{ id: "pdfPreviewText", values: { nb } }]
    });
    const resources = [{ id: "pdfPreviewText", values: { nb: "Forhåndsvisning" } }];

    it("lists every app as using it, marked answered by Altinn, with its own copy marked", () => {
        const [entry] = validators.getUsageForResources([], resources, [app("a", "Forhåndsvisning"), app("b", "Egen"), app("c")]);
        expect(entry.usage).toEqual([
            { appOwner: "o", appName: "a", layouts: [], answeredByAltinn: true, overridden: true, sameValue: true },
            { appOwner: "o", appName: "b", layouts: [], answeredByAltinn: true, overridden: true },
            { appOwner: "o", appName: "c", layouts: [], answeredByAltinn: true }
        ]);
        expect(entry.overriddenEverywhere).toBe(false);
        expect(entry.overriddenWithSameValue).toBe(true);
    });

    it("lists an app whose layout names it once, with that layout", () => {
        const layouts = [{ appOwner: "o", appName: "a", layoutName: "DisplayLayout", layout: naming }];
        const [entry] = validators.getUsageForResources(layouts, resources, [app("a"), app("b")]);
        expect(entry.usage.map((appUsage: ApiValue) => [appUsage.appName, appUsage.layouts.length, appUsage.answeredByAltinn])).toEqual([
            ["a", 1, undefined],
            ["b", 0, true]
        ]);
    });

    it("lists no app without a layout naming it for any other id", () => {
        const [entry] = validators.getUsageForResources([], [{ id: "id1", values: { nb: "Hei" } }], [app("a")]);
        expect(entry.usage).toEqual([]);
    });
});

describe("getUsageForMissingResources", () => {
    const custom = (id: string) => ({ id, tagName: "X", type: "Custom", resourceBindings: { a: "id1" } });
    const page = (appName: string, layoutName: string, componentId: string) => ({
        appOwner: "o",
        appName,
        layoutName,
        layout: { data: { layout: [custom(componentId)] } }
    });
    const texts = (appName: string, values: Record<string, string>) => ({ appOwner: "o", appName, resourceValues: [{ id: "id1", values }] });
    const apps = (row: ApiValue) =>
        row.usage.map((usage: ApiValue) => `${usage.appName}:${usage.layouts.map((layout: ApiValue) => layout.layoutName).join("+")}`);

    it("gives an id the apps have no text for one row, each app once with every layout that names it", () => {
        const layouts = [page("a", "p1", "c1"), page("a", "p2", "c2"), page("b", "p1", "c3")];
        const { missingResourcesUsage, missingResourcesWithLocalValueUsage } = validators.getUsageForMissingResources(layouts, ["id1"], []);
        expect(missingResourcesUsage).toHaveLength(1);
        expect(missingResourcesUsage[0].resource).toEqual({ id: "id1" });
        expect(missingResourcesUsage[0].presence).toBe("missing");
        expect(apps(missingResourcesUsage[0])).toEqual(["a:p1+p2", "b:p1"]);
        expect(missingResourcesWithLocalValueUsage).toEqual([]);
    });

    it("gives the apps with their own text one row per value, compared in every language, each app once", () => {
        const layouts = [page("a", "p1", "c1"), page("a", "p2", "c2"), page("b", "p1", "c3"), page("c", "p1", "c4"), page("d", "p1", "c5")];
        const appResourceValues = [
            texts("a", { nb: "Hei", nn: "Hei" }),
            texts("b", { nn: "Hei", nb: "Hei" }),
            texts("c", { nb: "Hei", nn: "Hallo" })
        ];
        const { missingResourcesUsage, missingResourcesWithLocalValueUsage } = validators.getUsageForMissingResources(
            layouts,
            ["id1"],
            appResourceValues
        );
        expect(missingResourcesWithLocalValueUsage.map((row: ApiValue) => [row.resource, row.presence, apps(row)])).toEqual([
            [{ id: "id1", values: { nb: "Hei", nn: "Hei" } }, "localValue", ["a:p1+p2", "b:p1"]],
            [{ id: "id1", values: { nb: "Hei", nn: "Hallo" } }, "localValue", ["c:p1"]]
        ]);
        expect(missingResourcesUsage.map(apps)).toEqual([["d:p1"]]);
    });

    it("answers nothing for an id no layout names", () => {
        const result = validators.getUsageForMissingResources([page("a", "p1", "c1")], ["id2"], [texts("a", { nb: "Hei" })]);
        expect(result).toEqual({ missingResourcesUsage: [], missingResourcesWithLocalValueUsage: [] });
    });

    it("names the subform on a subform layout's usage, and nothing on a main layout's", () => {
        const binding = { data: { layout: [{ tagName: "X", type: "Custom", resourceBindings: { a: "id1" } }] } };
        const layouts = [
            { appOwner: "o", appName: "a", layoutName: "DisplayLayout", layout: binding },
            { appOwner: "o", appName: "a", layoutName: "sub-v1", subformAppName: "sub-v1", layout: binding }
        ];
        const result = validators.getUsageForMissingResources(layouts, ["id1"], []);
        const usageLayouts = result.missingResourcesUsage[0].usage[0].layouts;
        expect(Object.keys(usageLayouts[0])).not.toContain("subformAppName");
        expect(usageLayouts[1].subformAppName).toBe("sub-v1");
    });
});
