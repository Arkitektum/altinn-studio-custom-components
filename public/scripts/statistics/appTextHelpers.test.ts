import type { AppTextEntry } from "./appTextHelpers.ts";
import type { FlattenedLayout } from "../types.ts";

import {
    filterAppTextsBySelectedFilters,
    getAppTextUsage,
    getLocalOnlyTextResourceUsage,
    hasPackageTextWithSameValue,
    isSharedAppText
} from "./appTextHelpers.ts";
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

    it("counts a PDF file name key in the app's process.bpmn as used by that app only", () => {
        const fileName = { id: "altinn.dispensasjonssoeknadDataV1FileName", values: { nb: "Dispensasjonssøknad" } };
        const result = getAppTextUsage(
            flattenTextSources([{ appOwner: "dibk", appName: "a-v1", processTextResourceKeys: [fileName.id, "altinn.mangler.FileName"] }]),
            [appTexts("a-v1", [fileName]), appTexts("b-v1", [fileName])],
            packageTexts
        );
        expect(statuses(entry(result, fileName.id))).toEqual(["dibk/a-v1:used", "dibk/b-v1:unused"]);
        expect(entry(result, fileName.id)!.apps[0]!.layouts.map((usage) => usage.layoutName)).toEqual(["process"]);
        expect(statuses(entry(result, "altinn.mangler.FileName"))).toEqual(["dibk/a-v1:missing"]);
    });

    it("finds the ids an app names that neither it nor the package has, but not literal text or the ids Altinn answers", () => {
        const result = getAppTextUsage(
            [
                layout("a-v1", "skjema", [
                    { id: "i1", type: "Input", textResourceBindings: { title: "planforslag.mangler.title", description: "Skriv inn nummeret" } },
                    { id: "h1", type: "Header", textResourceBindings: { title: "appName" } },
                    { id: "b1", type: "NavigationButtons", textResourceBindings: { next: "general.accessibility" } },
                    { id: "t1", type: "Input", textResourceBindings: { title: "resource.pakke.tittel" } }
                ])
            ],
            [appTexts("a-v1", [])],
            packageTexts
        );
        expect(result.map((found) => found.id)).toEqual(["planforslag.mangler.title"]);
        const missing = entry(result, "planforslag.mangler.title")!;
        expect(missing.apps).toEqual([
            {
                appOwner: "dibk",
                appName: "a-v1",
                status: "missing",
                layouts: [{ layoutName: "skjema", componentsUsingResource: [expect.objectContaining({ id: "i1" })] }]
            }
        ]);
        expect(missing.variants).toEqual([]);
    });

    it("counts an app's own text with an id that is not dotted as used, since only missing ids need to read as ids", () => {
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
        expect(isSharedAppText(shared)).toBe(true);
    });

    it("keeps the order the values were met in when as many apps give each", () => {
        const result = getAppTextUsage(
            [],
            [appTexts("a-v1", [{ id: "x.y", values: { nb: "Først" } }]), appTexts("b-v1", [{ id: "x.y", values: { nb: "Sist" } }])],
            packageTexts
        );
        expect(entry(result, "x.y")!.variants.map((variant) => variant.values.nb)).toEqual(["Først", "Sist"]);
        expect(isSharedAppText(entry(result, "x.y")!)).toBe(false);
    });

    it("finds the package texts with the same value under another id, in every language the app gives", () => {
        const result = getAppTextUsage(
            [],
            [
                appTexts("a-v1", [
                    { id: "planforslag.saksnummer", values: { nb: "Saksnummer" } },
                    { id: "planforslag.tittel", values: { nb: "Tittel", nn: "Overskrift" } },
                    { id: "planforslag.tom", values: { nb: "" } }
                ])
            ],
            packageTexts
        );
        expect(entry(result, "planforslag.saksnummer")!.variants[0]!.packageIds).toEqual(["resource.pakke.saksnummer"]);
        expect(hasPackageTextWithSameValue(entry(result, "planforslag.saksnummer")!)).toBe(true);
        // The nn value differs from the package's.
        expect(entry(result, "planforslag.tittel")!.variants[0]!.packageIds).toEqual([]);
        // An empty text matches nothing.
        expect(entry(result, "planforslag.tom")!.variants[0]!.packageIds).toEqual([]);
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

describe("filterAppTextsBySelectedFilters", () => {
    const entries = getAppTextUsage(
        [
            layout("a-v1", "skjema", [
                { id: "i1", type: "Input", textResourceBindings: { title: "felles.tekst" } },
                { id: "i2", type: "Input", textResourceBindings: { title: "mangler.tekst" } }
            ])
        ],
        [
            appTexts("a-v1", [
                { id: "felles.tekst", values: { nb: "Felles" } },
                { id: "egen.tekst", values: { nb: "Saksnummer" } }
            ]),
            appTexts("b-v1", [
                { id: "felles.tekst", values: { nb: "Felles" } },
                { id: "ulik.tekst", values: { nb: "B" } }
            ]),
            appTexts("c-v1", [{ id: "ulik.tekst", values: { nb: "C" } }])
        ],
        packageTexts
    );

    function ids() {
        return filterAppTextsBySelectedFilters(entries).map((found) => found.id);
    }

    beforeEach(() => {
        globalThis.appTextsStatusFilter = "";
        globalThis.appTextsSelectedApp = "";
        globalThis.appTextsValueFilter = "";
        globalThis.appTextsTextFilter = "";
    });

    it("keeps every id with no filter chosen", () => {
        expect(ids()).toEqual(["egen.tekst", "felles.tekst", "mangler.tekst", "ulik.tekst"]);
    });

    it("keeps the ids any app has the chosen status for", () => {
        globalThis.appTextsStatusFilter = "unused";
        expect(ids()).toEqual(["egen.tekst", "felles.tekst", "ulik.tekst"]);
        globalThis.appTextsStatusFilter = "missing";
        expect(ids()).toEqual(["mangler.tekst"]);
    });

    it("reads the chosen app's status when an app is chosen", () => {
        globalThis.appTextsSelectedApp = "dibk/a-v1";
        expect(ids()).toEqual(["egen.tekst", "felles.tekst", "mangler.tekst"]);
        globalThis.appTextsStatusFilter = "unused";
        // b-v1 does not use felles.tekst, but a-v1 does.
        expect(ids()).toEqual(["egen.tekst"]);
    });

    it("keeps the ids several apps share, the ids whose values differ, or the ids the package has the text for", () => {
        globalThis.appTextsValueFilter = "shared";
        expect(ids()).toEqual(["felles.tekst"]);
        globalThis.appTextsValueFilter = "differs";
        expect(ids()).toEqual(["ulik.tekst"]);
        globalThis.appTextsValueFilter = "package";
        expect(ids()).toEqual(["egen.tekst"]);
    });

    it("keeps the ids whose id or any value holds the text, in any case", () => {
        globalThis.appTextsTextFilter = " SAKS";
        expect(ids()).toEqual(["egen.tekst"]);
        globalThis.appTextsTextFilter = "ulik";
        expect(ids()).toEqual(["ulik.tekst"]);
        globalThis.appTextsTextFilter = "c";
        expect(ids()).toEqual(["ulik.tekst"]);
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
            appTexts("c-v1", [{ id: "felles.tekst", values: { nb: "Annen" } }])
        ],
        packageTexts
    );

    it("makes one entry per id and value, with the apps giving that value, and leaves out the ids listed already", () => {
        const result = getLocalOnlyTextResourceUsage(entries, new Set(["allerede.listet"]));
        expect(
            result.map((entry) => `${entry.resource.id}=${entry.resource.values.nb}:${entry.usage.map((usage) => usage.appName).join(",")}`)
        ).toEqual(["appName=A:a-v1", "felles.tekst=Felles:a-v1,b-v1", "felles.tekst=Annen:c-v1"]);
        expect(result.every((entry) => entry.presence === "local")).toBe(true);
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
