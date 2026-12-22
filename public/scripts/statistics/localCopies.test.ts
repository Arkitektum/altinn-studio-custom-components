import { cleanResourceFile, downloadCleanedResourceFile, getLocalCopies, renderLocalCopiesPage, servesPackageTexts } from "./localCopies.ts";

const packageTexts = [
    { id: "resource.a.title", values: { nb: "Tittel A", nn: "Tittel A nn", en: "Title A" } },
    { id: "resource.b.title", values: { nb: "Tittel B", nn: "Tittel B nn", en: "Title B" } },
    { id: "resource.c.title", values: { nb: "Tittel C", nn: "Tittel C nn", en: "Title C" } }
];

/** A resource file the way Altinn Studio writes one: two-space indents, one property per line. */
function studioFile(entries: object[]): string {
    return `${JSON.stringify({ language: "nb", resources: entries }, null, 2)}\n`;
}

describe("getLocalCopies", () => {
    const appTexts = [
        {
            appOwner: "dibk",
            appName: "b-v1",
            resourceValues: [
                // The nynorsk copy comes first, so the languages are sorted rather than kept in the order met.
                { id: "resource.b.title", values: { nn: "Tittel B nn", nb: "Egen" } },
                { id: "resource.a.title", values: { nb: "Tittel A", nn: "Eigen" } },
                { id: "appName", values: { nb: "B" } }
            ]
        },
        {
            appOwner: "dibk",
            appName: "a-v1",
            resourceValues: [
                { id: "resource.c.title", values: { nb: "Tittel C" } },
                { id: "resource.a.title", values: { nb: "Tittel A" } }
            ]
        },
        { appOwner: "dibk", appName: "c-v1", resourceValues: [{ id: "resource.c.title", values: { nb: "Annen" } }] }
    ];

    it("lists each app's copies with the package's value by language, apps and ids in order, and leaves out apps with none", () => {
        expect(getLocalCopies(appTexts, packageTexts)).toEqual([
            {
                appOwner: "dibk",
                appName: "a-v1",
                altinnAppsVersion: undefined,
                byLanguage: [{ language: "nb", ids: ["resource.a.title", "resource.c.title"] }]
            },
            {
                appOwner: "dibk",
                appName: "b-v1",
                altinnAppsVersion: undefined,
                byLanguage: [
                    { language: "nb", ids: ["resource.a.title"] },
                    { language: "nn", ids: ["resource.b.title"] }
                ]
            }
        ]);
    });

    it("carries each app's Dibk.Ftpb.Common.AltinnApps version", () => {
        const versions = [{ appOwner: "dibk", appName: "a-v1", packageVersions: { dibkFtpbCommonAltinnApps: "1.9.0" } }];
        expect(getLocalCopies(appTexts, packageTexts, versions).map((app) => app.altinnAppsVersion)).toEqual(["1.9.0", undefined]);
    });

    it("has nothing without data", () => {
        expect(getLocalCopies(undefined, undefined)).toEqual([]);
    });
});

describe("servesPackageTexts", () => {
    it.each([
        ["1.9.0", true],
        ["1.9.1", true],
        ["2.0.0-alpha.3", true],
        ["1.8.9", false],
        [undefined, undefined]
    ])("%s: %s", (version, expected) => {
        expect(servesPackageTexts(version)).toBe(expected);
    });
});

/** An answer from the API with the file as its body, the way a browser gives it. */
const fileResponse = (file: string) => ({ ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(file) });

describe("cleanResourceFile", () => {
    const own = { id: "appName", value: "Planforslag" };
    const copyA = { id: "resource.a.title", value: "Tittel A" };
    const copyC = { id: "resource.c.title", value: "Tittel C" };

    it("takes copies out of a file written by Altinn Studio, leaving every other line as it was", () => {
        const file = studioFile([copyA, own, copyC]);
        const cleaned = cleanResourceFile(file, packageTexts, "nb");
        expect(cleaned.removed).toEqual(["resource.a.title", "resource.c.title"]);
        expect(cleaned.kept).toEqual([]);
        expect(cleaned.text).toBe(studioFile([own]));
    });

    it("takes out the only entry, and entries written on one line", () => {
        expect(JSON.parse(cleanResourceFile(studioFile([copyA]), packageTexts, "nb").text)).toEqual({ language: "nb", resources: [] });
        const inline = `{"language":"nb","resources":[${JSON.stringify(own)},${JSON.stringify(copyA)}]}`;
        expect(cleanResourceFile(inline, packageTexts, "nb").text).toBe(`{"language":"nb","resources":[${JSON.stringify(own)}]}`);
    });

    it("keeps a copy with a different value, in another language's value, or with anything besides an id and a value", () => {
        const withVariables = { id: "resource.c.title", value: "Tittel C", variables: [{ key: "x", dataSource: "dataModel.default" }] };
        const file = studioFile([{ id: "resource.a.title", value: "Title A" }, { id: "resource.b.title", value: "Annen" }, withVariables]);
        const cleaned = cleanResourceFile(file, packageTexts, "nb");
        expect(cleaned.text).toBe(file);
        expect(cleaned.removed).toEqual([]);
        expect(cleaned.kept).toEqual([{ id: "resource.c.title", reason: "has more than an id and a value" }]);
    });

    it("compares with the package's value in the file's own language", () => {
        expect(cleanResourceFile(studioFile([{ id: "resource.a.title", value: "Tittel A nn" }]), packageTexts, "nn").removed).toEqual([
            "resource.a.title"
        ]);
        expect(cleanResourceFile(studioFile([{ id: "resource.a.title", value: "Tittel A nn" }]), packageTexts, "nb").removed).toEqual([]);
    });

    it("keeps an entry written with its value first, which it does not take apart", () => {
        const file = '{\n  "language": "nb",\n  "resources": [\n    { "value": "Tittel A", "id": "resource.a.title" }\n  ]\n}\n';
        const cleaned = cleanResourceFile(file, packageTexts, "nb");
        expect(cleaned.text).toBe(file);
        expect(cleaned.kept).toEqual([{ id: "resource.a.title", reason: "is written in a way this page does not take apart" }]);
    });

    it("keeps a value with quotes and line breaks whole", () => {
        const texts = [{ id: "resource.q", values: { nb: 'Si "hei"\nnå' } }];
        const other = { id: "other", value: 'Ikke "dette"' };
        const file = studioFile([{ id: "resource.q", value: 'Si "hei"\nnå' }, other]);
        expect(cleanResourceFile(file, texts, "nb").text).toBe(studioFile([other]));
    });

    it("changes nothing in a file that has a copy's id twice, rather than guess which entry to take out", () => {
        const file = studioFile([{ id: "resource.a.title", value: "Egen" }, copyA]);
        expect(() => cleanResourceFile(file, packageTexts, "nb")).toThrow("changed more than those entries");
    });

    it("keeps the file's comments, and does not take an address for one", () => {
        const file = [
            "{",
            "    // Tekster for skjemaet",
            '    "language": "nb",',
            '    "resources": [',
            '        { "id": "resource.a.title", "value": "Tittel A" },',
            '        { "id": "app.link", "value": "Se \\"https://dibk.no\\" // nå" }, // "Egen" lenke',
            '        { "id": "appName", "value": "Planforslag" }',
            "    ]",
            "}",
            ""
        ];
        const cleaned = cleanResourceFile(file.join("\n"), packageTexts, "nb");
        expect(cleaned.removed).toEqual(["resource.a.title"]);
        expect(cleaned.text).toBe(file.filter((_line, index) => index !== 4).join("\n"));
    });

    it("refuses a file that is not a resource file", () => {
        expect(() => cleanResourceFile('{"language":"nb"}', packageTexts, "nb")).toThrow("The file has no resources list");
    });
});

describe("downloadCleanedResourceFile", () => {
    const realFetch = globalThis.fetch;
    const realCreate = URL.createObjectURL;
    const realRevoke = URL.revokeObjectURL;
    let saved: Blob[] = [];
    let downloads: string[] = [];
    let revoked: string[] = [];
    const realClick = HTMLAnchorElement.prototype.click;

    beforeEach(() => {
        saved = [];
        downloads = [];
        revoked = [];
        HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) {
            downloads.push(this.download);
        };
        URL.createObjectURL = (blob: Blob) => {
            saved.push(blob);
            return "blob:test";
        };
        URL.revokeObjectURL = (url: string) => {
            revoked.push(url);
        };
    });

    afterEach(async () => {
        // The url is let go on the next turn, so the stubs stay until it has been.
        await new Promise((resolve) => setTimeout(resolve, 0));
        globalThis.fetch = realFetch;
        URL.createObjectURL = realCreate;
        URL.revokeObjectURL = realRevoke;
        HTMLAnchorElement.prototype.click = realClick;
    });

    it("asks the API for the app's file and saves it without the copies", async () => {
        const asked: string[] = [];
        globalThis.fetch = (async (url: string) => {
            asked.push(String(url));
            return fileResponse(
                studioFile([
                    { id: "resource.a.title", value: "Tittel A" },
                    { id: "appName", value: "A" }
                ])
            );
        }) as unknown as typeof fetch;
        const cleaned = await downloadCleanedResourceFile("dibk", "a-v1", "nb", packageTexts);
        expect(asked).toEqual(["http://localhost:9001/api/appResourceFile/dibk/a-v1/nb"]);
        expect(cleaned.removed).toEqual(["resource.a.title"]);
        expect(cleaned.text).toBe(studioFile([{ id: "appName", value: "A" }]));
        expect(saved).toHaveLength(1);
        expect(saved[0]!.size).toBe(cleaned.text.length);
        expect(saved[0]!.type).toBe("application/json");
        expect(downloads).toEqual(["resource.nb.json"]);
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(revoked).toEqual(["blob:test"]);
    });

    it("keeps a byte order mark the file starts with", async () => {
        const own = { id: "appName", value: "Søknad" };
        globalThis.fetch = (async () =>
            fileResponse(`\uFEFF${studioFile([{ id: "resource.a.title", value: "Tittel A" }, own])}`)) as unknown as typeof fetch;
        const cleaned = await downloadCleanedResourceFile("dibk", "a-v1", "nb", packageTexts);
        expect(cleaned.text).toBe(`\uFEFF${studioFile([own])}`);
        expect(saved[0]!.size).toBe(new TextEncoder().encode(cleaned.text).length);
    });

    it("saves nothing when the API cannot give the file", async () => {
        globalThis.fetch = (async () => ({ ok: false, status: 404, text: async () => "" })) as unknown as typeof fetch;
        await expect(downloadCleanedResourceFile("dibk", "a-v1", "nb", packageTexts)).rejects.toThrow("The API answered 404 for resource.nb.json");
        expect(saved).toHaveLength(0);
        expect(downloads).toEqual([]);
    });
});

describe("renderLocalCopiesPage", () => {
    const data = {
        multilingualDefaultTextResources: packageTexts,
        multilingualAppResourceValues: [
            { appOwner: "dibk", appName: "a-v1", resourceValues: [{ id: "resource.a.title", values: { nb: "Tittel A", nn: "Tittel A nn" } }] },
            { appOwner: "dibk", appName: "b-v1", resourceValues: [{ id: "resource.b.title", values: { nb: "Tittel B" } }] },
            { appOwner: "dibk", appName: "c-v1", resourceValues: [{ id: "resource.c.title", values: { nb: "Tittel C" } }] }
        ],
        packageVersions: [
            { appOwner: "dibk", appName: "a-v1", packageVersions: { dibkFtpbCommonAltinnApps: "1.9.0" } },
            { appOwner: "dibk", appName: "b-v1", packageVersions: { dibkFtpbCommonAltinnApps: "1.8.2" } }
        ]
    };

    it("has a row per app and file, with its copies and the app's AltinnApps version, flagged when below 1.9.0", () => {
        const page = document.createElement("div");
        renderLocalCopiesPage(page, data);
        const rows = Array.from(page.querySelectorAll("tbody tr")).map((row) =>
            Array.from(row.querySelectorAll("td"))
                .slice(0, 4)
                .map((cell) => cell.querySelector("summary")?.textContent ?? cell.textContent)
        );
        expect(rows).toEqual([
            ["dibk/a-v1", "1.9.0", "resource.nb.json", "1 copy"],
            ["dibk/a-v1", "1.9.0", "resource.nn.json", "1 copy"],
            ["dibk/b-v1", "1.8.2", "resource.nb.json", "1 copy"],
            ["dibk/c-v1", "N/A", "resource.nb.json", "1 copy"]
        ]);
        const versionCells = Array.from(page.querySelectorAll("tbody tr td:nth-child(2)"));
        expect(versionCells.map((cell) => cell.classList.contains("version-outdated-minor"))).toEqual([false, false, true, false]);
        expect(page.querySelector("tbody li")!.textContent).toBe("resource.a.title");
    });

    it("says so when no app has a copy", () => {
        const page = document.createElement("div");
        renderLocalCopiesPage(page, { ...data, multilingualAppResourceValues: [] });
        expect(page.querySelector("table")).toBeNull();
        expect(page.textContent).toContain("No app has a copy");
    });

    it("downloads the file on a click and says what it took out, or why it could not", async () => {
        const realFetch = globalThis.fetch;
        const realCreate = URL.createObjectURL;
        const realRevoke = URL.revokeObjectURL;
        const realClick = HTMLAnchorElement.prototype.click;
        // jsdom has neither blob url function, and would try to follow the link.
        URL.createObjectURL = () => "blob:test";
        URL.revokeObjectURL = () => {};
        HTMLAnchorElement.prototype.click = () => {};
        try {
            globalThis.fetch = (async () => fileResponse(studioFile([{ id: "resource.a.title", value: "Tittel A" }]))) as unknown as typeof fetch;
            const page = document.createElement("div");
            renderLocalCopiesPage(page, data);
            const button = page.querySelector("tbody button") as HTMLButtonElement;
            button.click();
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(page.querySelector(".local-copies-result")!.textContent).toContain("Saved without 1 copy.");
            expect(button.disabled).toBe(false);

            globalThis.fetch = (async () => ({ ok: false, status: 502, text: async () => "" })) as unknown as typeof fetch;
            button.click();
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(page.querySelector(".local-copies-result")!.textContent).toBe(
                "Could not make the file: The API answered 502 for resource.nb.json"
            );
        } finally {
            await new Promise((resolve) => setTimeout(resolve, 0));
            globalThis.fetch = realFetch;
            URL.createObjectURL = realCreate;
            URL.revokeObjectURL = realRevoke;
            HTMLAnchorElement.prototype.click = realClick;
        }
    });
});
