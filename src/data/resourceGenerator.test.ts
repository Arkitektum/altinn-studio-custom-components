// Makes the file a module, so its names are its own.
export {};

// This repository's TypeScript has no Node types, so the Node modules are required and given the shape used here.
type NodeFs = {
    existsSync(path: string): boolean;
    mkdtempSync(prefix: string): string;
    readFileSync(path: string, encoding: "utf8"): string;
    rmSync(path: string, options: { recursive: true }): void;
    writeFileSync(path: string, text: string): void;
};
const { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync }: NodeFs = require("node:fs");
const { join }: { join(...paths: string[]): string } = require("node:path");
const { tmpdir }: { tmpdir(): string } = require("node:os");

const ResourceGeneratorPlugin: new (options: { input: string; output: string }) => {
    generate(): void;
} = require("../../scripts/ResourceGeneratorPlugin.js");

describe("ResourceGeneratorPlugin", () => {
    const a = { id: "resource.a", values: { nb: "A", en: "A en" } };
    const b = { id: "resource.b", values: { nb: "B" }, usedByPackage: true };
    let folder: string;
    let warn: jest.SpiedFunction<typeof console.warn>;

    beforeEach(() => {
        folder = mkdtempSync(join(tmpdir(), "resource-generator-"));
        warn = jest.spyOn(console, "warn").mockImplementation(() => {});
        jest.spyOn(console, "log").mockImplementation(() => {});
    });
    afterEach(() => {
        jest.restoreAllMocks();
        rmSync(folder, { recursive: true });
    });

    /** Generates from the given text, and answers the input file afterwards and the entries of each language file. */
    const generate = (text: string) => {
        const input = join(folder, "resources.json");
        writeFileSync(input, text);
        new ResourceGeneratorPlugin({ input, output: folder }).generate();
        const read = (language: string) => {
            const path = join(folder, `resource.${language}.json`);
            return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
        };
        return { input: readFileSync(input, "utf8"), nb: read("nb"), en: read("en") };
    };

    it("sorts the input by id and writes a file per language", () => {
        const { input, nb, en } = generate(JSON.stringify([b, a]));
        expect(input).toBe(JSON.stringify([a, b], null, 4));
        expect(nb).toEqual({
            language: "nb",
            resources: [
                { id: "resource.a", value: "A" },
                { id: "resource.b", value: "B" }
            ]
        });
        expect(en).toEqual({ language: "en", resources: [{ id: "resource.a", value: "A en" }] });
        expect(warn).not.toHaveBeenCalled();
    });

    it.each([
        ["without an id", { values: { nb: "Uten" } }, 'at index 1 in .*: missing or invalid "id"'],
        ["with an id that is not text", { id: 3, values: { nb: "Tall" } }, 'at index 1 in .*: missing or invalid "id"'],
        ["that is null", null, 'at index 1 in .*: missing or invalid "id"'],
        ["without values", { id: "resource.c" }, '"resource.c" at index 1 in .*: missing or invalid "values"']
    ])("skips an entry %s with a warning that says where it is, and leaves the input as it is", (_name, invalid, message) => {
        const text = JSON.stringify([b, invalid, a]);
        const { input, nb } = generate(text);
        expect(input).toBe(text);
        expect(nb.resources.map((resource: { id: string }) => resource.id)).toEqual(["resource.a", "resource.b"]);
        expect(warn.mock.calls).toEqual([[expect.stringMatching(new RegExp(message))]]);
    });

    it("writes nothing from a file that is not a JSON list", () => {
        for (const text of ["{", "{}"]) {
            expect(generate(text)).toEqual({ input: text, nb: undefined, en: undefined });
        }
        expect(warn).toHaveBeenCalledTimes(2);
    });
});
