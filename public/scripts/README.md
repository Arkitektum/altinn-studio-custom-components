# `public/scripts`

TypeScript for the development pages. The two subfolders hold the entry points the dev server bundles as `devTools.js` and `statistics.js`, and the files here are shared by them. Nothing here is part of the published package.

## Contents

| Path                                                                                 | What it holds                                                                                                                                     |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`devTools/`](devTools/)                                                             | The Developer tools page (`/devTools`)                                                                                                            |
| [`statistics/`](statistics/)                                                         | The Statistics page (`/statistics`)                                                                                                               |
| `localStorage.ts`, `handlers.ts`, `getters.ts`, `UI.ts`                              | The Developer tools workspace kept in localStorage (layout code, data models, text resources, language) and the editors and sidebar built over it |
| `validators.ts`, `textResourceGetters.ts`                                            | Collect resource bindings from layouts and check them against the text resources, used by both pages                                              |
| `filters.ts`, `filterControls.ts`, `textResourceUsageRenderers.ts`, `usageCounts.ts` | Filtering and drawing the usage lists on the Statistics page, including the resource usage page                                                   |
| `formatters.ts`, `icons.ts`, `languages.ts`, `pageScale.ts`                          | Small shared helpers: JSON parsing and formatting, SVG icons, the nb/nn/en language list, and A4 page scaling                                     |
| `drawComponents.ts`                                                                  | Draws a layout's components with their data, used by both pages                                                                                   |
| `types.ts`                                                                           | Types for the API data and layouts the pages pass around                                                                                          |

Tests sit next to the code as `<file>.test.ts`, run by jest.
