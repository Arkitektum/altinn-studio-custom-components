// Writes the default text resource id for each resourceBindings key every component reads to dist/resourceBindingDefaults.json, for packages that only install the bundle.
// Node 24 strips the types from the TypeScript source it imports, so this runs without a build step of its own.
import { mkdirSync, writeFileSync } from "node:fs";
import { getResourceBindingDefaultsByTagName } from "../src/functions/resourceBindingKeys.ts";
import path from "node:path";

const outputPath = path.resolve(import.meta.dirname, "../dist/resourceBindingDefaults.json");
mkdirSync(path.dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(getResourceBindingDefaultsByTagName(), null, 4)}\n`);
console.log(`Wrote ${path.relative(process.cwd(), outputPath)}`);
