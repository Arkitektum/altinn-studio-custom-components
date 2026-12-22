import { defaultTextResourceLanguages } from "../constants/defaultTextResourceLanguages.ts";
import nbResources from "./resource.nb.json";
import resources from "./resources.json";

// This repository's TypeScript has no Node types, so the two Node modules are required and given the shape used here.
declare const __dirname: string;
type NodeFs = {
    readdirSync(path: string, options: { withFileTypes: true }): { name: string; isDirectory(): boolean }[];
    readFileSync(path: string, encoding: "utf8"): string;
};
const { readdirSync, readFileSync }: NodeFs = require("node:fs");
const { join }: { join(...paths: string[]): string } = require("node:path");

const sourceRoot = join(__dirname, "..");

/** Every TypeScript file under src that ships, so not the tests or the declarations. */
function sourceFiles(directory: string): string[] {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(path);
        return path.endsWith(".ts") && !path.endsWith(".test.ts") && !path.endsWith(".d.ts") ? [path] : [];
    });
}

describe("resources.json", () => {
    it("holds every resource id the code names as a default", () => {
        // A key built at runtime, such as `resource.arbeidsplasser.${key}.title`, does not match and is not checked here.
        const ids = new Set(resources.map((resource) => resource.id));
        const missing = sourceFiles(sourceRoot).flatMap((file) =>
            [...readFileSync(file, "utf8").matchAll(/["'`](resource\.[\w.]+)["'`]/g)]
                .map((match) => match[1]!)
                .filter((id) => !ids.has(id))
                .map((id) => `${id} (${file.slice(sourceRoot.length + 1)})`)
        );
        expect(missing).toEqual([]);
    });

    it("marks as used by the package only resources the code names", () => {
        // The statistics show these as used by the package rather than unused, so a mark left behind would hide a resource nothing uses.
        const code = sourceFiles(sourceRoot)
            .map((file) => readFileSync(file, "utf8"))
            .join("\n");
        const marked = resources.filter((resource) => resource.usedByPackage === true).map((resource) => resource.id);
        expect(marked.length).toBeGreaterThan(0);
        expect(marked.filter((id) => !new RegExp(`["'\`]${id.replaceAll(".", "\\.")}["'\`]`).test(code))).toEqual([]);
    });

    it("uses only the field names that are read", () => {
        // Nothing reports a misspelled field, so a mark such as replacedWithId would just never show on the statistics page.
        const known = new Set(["id", "values", "usedByPackage", "replacedWithId"]);
        const unknown = resources.flatMap((resource) =>
            Object.keys(resource)
                .filter((field) => !known.has(field))
                .map((field) => `${field} (${resource.id})`)
        );
        expect(unknown).toEqual([]);
    });

    it("replaces a deprecated resource with another one that exists", () => {
        const ids = new Set(resources.map((resource) => resource.id));
        const wrong = resources.filter(
            ({ id, replacedWithId }) => replacedWithId !== undefined && (replacedWithId === id || !ids.has(replacedWithId))
        );
        expect(wrong).toEqual([]);
    });

    it("holds values in exactly the languages the loader asks apps for", () => {
        const languages = new Set(resources.flatMap((resource) => Object.keys(resource.values)));
        expect([...languages].sort()).toEqual([...defaultTextResourceLanguages].sort());
    });

    it("matches resource.nb.json, so the generated file has been regenerated", () => {
        const fromSource = resources.map((resource) => ({ id: resource.id, value: resource.values.nb })).sort((a, b) => a.id.localeCompare(b.id));
        expect(nbResources.resources).toEqual(fromSource);
    });
});
