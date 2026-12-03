// Replaces src/data/altinn/app-frontend-text-keys.json with the keys of app-frontend's own texts at APP_FRONTEND_VERSION.
// app-frontend answers these keys itself, so the statistics do not report one as missing when no app or package text has it.
// Kept in the repository rather than fetched at build, so builds work offline and a change on Altinn's side shows up as a diff to review.
// Run with: yarn update-altinn-text-keys
import path from "node:path";
import { writeFileSync } from "node:fs";

// The app-frontend release the keys are read from. Raise it when the apps move to a newer app-frontend.
const APP_FRONTEND_VERSION = "v4.37.3";
const sourceUrl = `https://raw.githubusercontent.com/Altinn/app-frontend-react/${APP_FRONTEND_VERSION}/src/language/texts/nb.ts`;

const response = await fetch(sourceUrl);
if (!response.ok) {
    throw new Error(`Could not fetch ${sourceUrl}: ${response.status} ${response.statusText}`);
}
const source = await response.text();

// Each text is one entry of the object nb() returns, written as `    'group.key': 'value',` with the value on the same
// line or the next. Only the keys are kept.
const keys = [...source.matchAll(/^ {4}'([^']+)':/gm)].map((match) => match[1]);
if (keys.length < 100) {
    throw new Error(`Found only ${keys.length} keys in ${sourceUrl}, so its layout has probably changed. Check the pattern above.`);
}

const outputPath = path.resolve(import.meta.dirname, "../src/data/altinn/app-frontend-text-keys.json");
writeFileSync(outputPath, `${JSON.stringify({ source: sourceUrl, keys: [...new Set(keys)].sort() }, null, 4)}\n`);
console.log(`Wrote ${keys.length} keys to ${path.relative(process.cwd(), outputPath)} from ${sourceUrl}`);
