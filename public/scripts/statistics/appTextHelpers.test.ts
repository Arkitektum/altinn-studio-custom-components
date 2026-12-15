import type { AppTextEntry } from "./appTextHelpers.ts";
import type { FlattenedLayout } from "../types.ts";

import { getAppTextCopyKey, getAppTextUsage, getLocalOnlyTextResourceUsage } from "./appTextHelpers.ts";
import { flattenTextSources } from "./displayLayoutHelpers.ts";

function layout(appName: string, layoutName: string, components: unknown[], extra: Partial<FlattenedLayout> = {}): FlattenedLayout {
    return { appOwner: "dibk", appName, layoutName, layout: { data: { layout: components } }, ...extra } as FlattenedLayout;
}

function appTexts(appName: string, resourceValues: { id: string; values: Record<string, string> }[]) {
    return { appOwner: "dibk", appName, resourceValues };
}

const packageTexts = [
    { id: "resource.pakke.tittel", values: { nb: "Tittel", nn: "Tittel" } },
    { id: "resource.pakke.saksnummer", values: { nb: "Saksnummer", nn: "Saksnummer" } }
];

function entry(entries: AppTextEntry[], id: string) {
    return entries.find((candidate) => candidate.id === id);
}

function statuses(found: AppTextEntry | undefined) {
    return found?.apps.map((app) => `${app.appOwner}/${app.appName}:${app.status}`);
}

describe("getAppTextUsage", () => {
    it("lists the texts apps have that the package does not, and leaves the package's own ids to the resource usage page", () => {
        const result = getAppTextUsage(
            [layout("a-v1", "skjema", [{ id: "i1", type: "Input", textResourceBindings: { title: "planforslag.sekvensnummer.title" } }])],
            [
                appTexts("a-v1", [
                    { id: "planforslag.sekvensnummer.title", values: { nb: "Sekvensnummer" } },
                    { id: "resource.pakke.tittel", values: { nb: "Egen tittel" } }
                ])
            ],
            packageTexts
        );
        expect(result.map((found) => found.id)).toEqual(["planforslag.sekvensnummer.title"]);
        expect(statuses(entry(result, "planforslag.sekvensnummer.title"))).toEqual(["dibk/a-v1:used"]);
    });

    it("tells a used text from an unused one and from one Altinn answers itself", () => {
        const result = getAppTextUsage(
            [layout("a-v1", "skjema", [{ id: "i1", type: "Input", textResourceBindings: { title: "brukt" } }])],
            [
                appTexts("a-v1", [
                    { id: "brukt", values: { nb: "Brukt" } },
                    { id: "ubrukt.tekst", values: { nb: "Ubrukt" } },
                    { id: "appName", values: { nb: "Appnavn" } },
                    { id: "general.accessibility", values: { nb: "Tilgjengelighet" } }
                ])
            ],
            packageTexts
        );
        expect(Object.fromEntries(result.map((found) => [found.id, found.apps[0]!.status]))).toEqual({
            appName: "altinn",
            brukt: "used",
            "general.accessibility": "altinn",
            "ubrukt.tekst": "unused"
        });
    });

    it("counts an id as named by option texts, text expressions, the footer, an option list and a custom component", () => {
        const result = getAppTextUsage(
            [
                layout("a-v1", "skjema", [
                    { id: "r1", type: "RadioButtons", options: [{ label: "valg.ja", value: "true", helpText: "valg.hjelp" }] },
                    { id: "p1", type: "Paragraph", textResourceBindings: { title: ["text", "uttrykk.tekst"] } },
                    { id: "c1", type: "Custom", tagName: "custom-field-data", resourceBindings: { title: "egen.custom.tittel" } }
                ]),
                layout("a-v1", "footer", [{ id: "footer-1", type: "Footer", textResourceBindings: { title: "bunntekst.tittel" } }]),
                layout("a-v1", "options/kommuner", [{ id: "kommuner", type: "OptionList", options: [{ label: "kommune.oslo", value: "0301" }] }])
            ],
            [
                appTexts(
                    "a-v1",
                    ["valg.ja", "valg.hjelp", "uttrykk.tekst", "egen.custom.tittel", "bunntekst.tittel", "kommune.oslo"].map((id) => ({
                        id,
                        values: { nb: id }
                    }))
                )
            ],
            packageTexts
        );
        expect(result.map((found) => `${found.id}:${found.apps[0]!.status}`)).toEqual([
            "bunntekst.tittel:used",
            "egen.custom.tittel:used",
            "kommune.oslo:used",
            "uttrykk.tekst:used",
            "valg.hjelp:used",
            "valg.ja:used"
        ]);
        expect(entry(result, "kommune.oslo")!.apps[0]!.layouts.map((usage) => usage.layoutName)).toEqual(["options/kommuner"]);
    });

    it("takes a text named after one of the app's own pages as answered by Altinn, which shows it as the page's title", () => {
        const page = (appName: string, path: string) => layout(appName, "side", [], { path });
        const result = getAppTextUsage(
            [
                page("a-v1", "App/ui/form/layouts/PdfLayout.json"),
                page("a-v1", "App/ui/layouts/Side2.json"),
                page("b-v1", "App/ui/form/layouts/DisplayLayout.json"),
                ...flattenTextSources([
                    { appOwner: "dibk", appName: "a-v1", optionLists: [{ id: "kommuner", path: "App/options/kommuner.json", options: [] }] }
                ])
            ],
            [
                appTexts("a-v1", [
                    { id: "PdfLayout", values: { nb: "PDF" } },
                    { id: "Side2", values: { nb: "Side 2" } },
                    { id: "DisplayLayout", values: { nb: "Visning" } },
                    { id: "kommuner", values: { nb: "Kommuner" } },
                    { id: "layouts", values: { nb: "Sider" } }
                ]),
                appTexts("b-v1", [{ id: "PdfLayout", values: { nb: "PDF" } }])
            ],
            packageTexts
        );
        expect(Object.fromEntries(result.map((found) => [found.id, statuses(found)]))).toEqual({
            DisplayLayout: ["dibk/a-v1:unused"],
            PdfLayout: ["dibk/a-v1:altinn", "dibk/b-v1:unused"],
            Side2: ["dibk/a-v1:altinn"],
            kommuner: ["dibk/a-v1:unused"],
            layouts: ["dibk/a-v1:unused"]
        });
    });

    it("counts a text a placed component builds from the form data as used where the app places it", () => {
        const utfall = { id: "utfall", type: "Custom", tagName: "Custom-Grouplist-Utfall-Svar-Type" };
        const header = "resource.utfallBesvarelse.utfallSvar.mkv.header";
        const result = getAppTextUsage(
            [
                layout("a-v1", "skjema", [utfall]),
                layout("a-v1", "skjema", [{ ...utfall, id: "utfall2" }]),
                layout("a-v1", "vedlegg", [
                    { id: "i1", type: "Input", textResourceBindings: { title: "resource.utfallBesvarelse.utfallSvar.krav.header" } }
                ]),
                layout("a-v1", "dispensasjon-v1", [{ ...utfall, id: "utfall3" }], { subformAppName: "dispensasjon-v1" }),
                layout("a-v1", "dispensasjon-v1", [{ ...utfall, id: "utfall4" }]),
                layout("b-v1", "skjema", [
                    { id: "f1", type: "Custom", tagName: "custom-field-data" },
                    { id: "f2", type: "Custom", tagName: "constructor" },
                    { id: "f3", type: "Custom", tagName: "__proto__" }
                ])
            ],
            [
                appTexts("a-v1", [
                    { id: header, values: { nb: "Mangel" } },
                    { id: "resource.utfallBesvarelse.utfallSvar.krav.header", values: { nb: "Krav" } },
                    { id: "resource.utfallBesvarelse.utfallSvar.mkv.title", values: { nb: "Tittel" } }
                ]),
                appTexts("b-v1", [{ id: header, values: { nb: "Mangel" } }])
            ],
            packageTexts
        );
        expect(statuses(entry(result, header))).toEqual(["dibk/a-v1:used", "dibk/b-v1:unused"]);
        expect(entry(result, header)!.apps[0]!.layouts).toEqual([
            {
                layoutName: "skjema",
                componentsUsingResource: [expect.objectContaining({ id: "utfall" }), expect.objectContaining({ id: "utfall2" })]
            },
            {
                layoutName: "dispensasjon-v1",
                subformAppName: "dispensasjon-v1",
                componentsUsingResource: [expect.objectContaining({ id: "utfall3" })]
            },
            { layoutName: "dispensasjon-v1", componentsUsingResource: [expect.objectContaining({ id: "utfall4" })] }
        ]);
        expect(entry(result, "resource.utfallBesvarelse.utfallSvar.krav.header")!.apps[0]!.layouts).toEqual([
            { layoutName: "vedlegg", componentsUsingResource: [expect.objectContaining({ id: "i1" })] }
        ]);
        expect(statuses(entry(result, "resource.utfallBesvarelse.utfallSvar.mkv.title"))).toEqual(["dibk/a-v1:unused"]);
    });

    it("counts a PDF file name key in the app's process.bpmn as used by that app only", () => {
        const fileName = { id: "altinn.dispensasjonssoeknadDataV1PdfFileName", values: { nb: "Dispensasjonssøknad" } };
        const result = getAppTextUsage(
            flattenTextSources([{ appOwner: "dibk", appName: "a-v1", processTextResourceKeys: [fileName.id, "altinn.mangler.FileName"] }]),
            [appTexts("a-v1", [fileName]), appTexts("b-v1", [fileName])],
            packageTexts
        );
        expect(statuses(entry(result, fileName.id))).toEqual(["dibk/a-v1:used", "dibk/b-v1:unused"]);
        expect(entry(result, fileName.id)!.apps[0]!.layouts.map((usage) => usage.layoutName)).toEqual(["process"]);
        // A key nothing has a text for is the missing list's, not this one's.
        expect(entry(result, "altinn.mangler.FileName")).toBeUndefined();
    });

    it("leaves out the ids an app names that neither it nor the package has a text for", () => {
        const result = getAppTextUsage(
            [layout("a-v1", "skjema", [{ id: "i1", type: "Input", textResourceBindings: { title: "planforslag.mangler.title" } }])],
            [appTexts("a-v1", [])],
            packageTexts
        );
        expect(result).toEqual([]);
    });

    it("counts an app's own text with an id that is not dotted as used", () => {
        const result = getAppTextUsage(
            [layout("a-v1", "skjema", [{ id: "i1", type: "Input", textResourceBindings: { title: "kommune" } }])],
            [appTexts("a-v1", [{ id: "kommune", values: { nb: "Kommune" } }])],
            packageTexts
        );
        expect(statuses(entry(result, "kommune"))).toEqual(["dibk/a-v1:used"]);
    });

    it("groups the apps by the value they give an id, most apps first, and marks each app with its value", () => {
        const result = getAppTextUsage(
            [],
            [
                appTexts("c-v1", [{ id: "felles.tekst", values: { nn: "Same nn", nb: "Same" } }]),
                appTexts("a-v1", [{ id: "felles.tekst", values: { nb: "Annen" } }]),
                appTexts("b-v1", [{ id: "felles.tekst", values: { nb: "Same", nn: "Same nn" } }])
            ],
            packageTexts
        );
        const shared = entry(result, "felles.tekst")!;
        // a-v1 comes first by name, but its value is the one fewer apps give.
        expect(shared.apps.map((app) => `${app.appName}:${app.variant}`)).toEqual(["a-v1:1", "b-v1:0", "c-v1:0"]);
        expect(shared.variants.map((variant) => variant.apps)).toEqual([["dibk/b-v1", "dibk/c-v1"], ["dibk/a-v1"]]);
    });

    it("keeps the order the values were met in when as many apps give each", () => {
        const result = getAppTextUsage(
            [],
            [appTexts("a-v1", [{ id: "x.y", values: { nb: "Først" } }]), appTexts("b-v1", [{ id: "x.y", values: { nb: "Sist" } }])],
            packageTexts
        );
        expect(entry(result, "x.y")!.variants.map((variant) => variant.values.nb)).toEqual(["Først", "Sist"]);
    });

    it("credits a subform's layouts to the app carrying it, layout by layout", () => {
        const result = getAppTextUsage(
            [
                layout("a-v1", "skjema", [{ id: "i1", type: "Input", textResourceBindings: { title: "delt.tekst" } }]),
                layout("a-v1", "dispensasjon-v1", [{ id: "i2", type: "Input", textResourceBindings: { title: "delt.tekst" } }], {
                    subformAppName: "dispensasjon-v1"
                })
            ],
            [appTexts("a-v1", [{ id: "delt.tekst", values: { nb: "Delt" } }])],
            packageTexts
        );
        expect(entry(result, "delt.tekst")!.apps[0]!.layouts).toEqual([
            { layoutName: "skjema", componentsUsingResource: [expect.objectContaining({ id: "i1" })] },
            { layoutName: "dispensasjon-v1", subformAppName: "dispensasjon-v1", componentsUsingResource: [expect.objectContaining({ id: "i2" })] }
        ]);
    });

    it("lists an id once per app even when the app has it twice, and answers nothing for no data", () => {
        const result = getAppTextUsage(
            [],
            [
                appTexts("a-v1", [
                    { id: "to.ganger", values: { nb: "En" } },
                    { id: "to.ganger", values: { nb: "To" } }
                ])
            ],
            packageTexts
        );
        expect(entry(result, "to.ganger")!.apps).toHaveLength(1);
        expect(getAppTextUsage(undefined, undefined, undefined)).toEqual([]);
    });
});

describe("getLocalOnlyTextResourceUsage", () => {
    const entries = getAppTextUsage(
        [layout("a-v1", "skjema", [{ id: "i1", type: "Input", textResourceBindings: { title: "felles.tekst" } }])],
        [
            appTexts("a-v1", [
                { id: "felles.tekst", values: { nb: "Felles" } },
                { id: "appName", values: { nb: "A" } }
            ]),
            appTexts("b-v1", [
                { id: "felles.tekst", values: { nb: "Felles" } },
                { id: "allerede.listet", values: { nb: "X" } }
            ]),
            appTexts("c-v1", [
                { id: "felles.tekst", values: { nb: "Annen" } },
                { id: "allerede.listet", values: { nb: "X" } }
            ])
        ],
        packageTexts
    );

    const rows = (result: ReturnType<typeof getLocalOnlyTextResourceUsage>) =>
        result.map((entry) => `${entry.resource.id}=${entry.resource.values.nb}:${entry.usage.map((usage) => usage.appName).join(",")}`);

    it("makes one entry per id and value, with the apps giving that value", () => {
        const result = getLocalOnlyTextResourceUsage(entries, new Set());
        expect(rows(result)).toEqual(["allerede.listet=X:b-v1,c-v1", "appName=A:a-v1", "felles.tekst=Felles:a-v1,b-v1", "felles.tekst=Annen:c-v1"]);
        expect(result.every((entry) => entry.presence === "local")).toBe(true);
    });

    it("leaves out the copies listed already, but keeps another app's copy of the same id", () => {
        const listed = new Set([getAppTextCopyKey("allerede.listet", { appOwner: "dibk", appName: "b-v1" })]);
        expect(rows(getLocalOnlyTextResourceUsage(entries, listed))).toEqual([
            "allerede.listet=X:c-v1",
            "appName=A:a-v1",
            "felles.tekst=Felles:a-v1,b-v1",
            "felles.tekst=Annen:c-v1"
        ]);
        listed.add(getAppTextCopyKey("allerede.listet", { appOwner: "dibk", appName: "c-v1" }));
        expect(rows(getLocalOnlyTextResourceUsage(entries, listed))).toEqual([
            "appName=A:a-v1",
            "felles.tekst=Felles:a-v1,b-v1",
            "felles.tekst=Annen:c-v1"
        ]);
    });

    it("keeps where each app names the id, and marks the apps that do not", () => {
        const result = getLocalOnlyTextResourceUsage(entries, new Set());
        const answered = result.find((entry) => entry.resource.id === "appName");
        const felles = result.find((entry) => entry.resource.id === "felles.tekst");
        expect(answered!.usage).toEqual([{ appOwner: "dibk", appName: "a-v1", layouts: [], answeredByAltinn: true }]);
        expect(felles!.usage).toEqual([
            {
                appOwner: "dibk",
                appName: "a-v1",
                layouts: [{ layoutName: "skjema", componentsUsingResource: [expect.objectContaining({ id: "i1" })] }]
            },
            { appOwner: "dibk", appName: "b-v1", layouts: [], unused: true }
        ]);
        expect(getLocalOnlyTextResourceUsage(undefined, new Set())).toEqual([]);
    });
});
