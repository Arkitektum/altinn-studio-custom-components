// Writes the rules for which text ids are in use without a layout naming them to dist/textUsageRules.json, for the editor extensions.
// Node 24 strips the types from the TypeScript source it imports, so this runs without a build step of its own.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getTextUsageRules } from "../src/functions/textUsageRules.ts";
import path from "node:path";

const keysPath = path.resolve(import.meta.dirname, "../src/data/altinn/app-frontend-text-keys.json");
const { keys } = JSON.parse(readFileSync(keysPath, "utf8"));
const outputPath = path.resolve(import.meta.dirname, "../dist/textUsageRules.json");
mkdirSync(path.dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(getTextUsageRules(keys), null, 4)}\n`);
console.log(`Wrote ${path.relative(process.cwd(), outputPath)}`);
