# `public/scripts/devTools`

The Developer tools page (`public/devTools.html`, at `/devTools`): editors for layout code, data models and the app's text resources, with the components drawn from them in a preview, the layout checked against what each component reads, and the text resources validated. `index.ts` is the `devTools` entry in `webpack.config.dev.js`. It also uses the shared files in [`../`](../).

## Contents

| Path              | What it holds                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `index.ts`        | Entry point: applies the language, draws the sidebar and preview, validates text resources, sets up the divider and preview fit |
| `renderers.ts`    | Draws the sidebar, the preview, the language picker, the layout findings and text resource status, and exports the workspace    |
| `codeEditor.ts`   | The JSON editor used in place of a textarea, marking where invalid JSON stops parsing                                           |
| `layoutChecks.ts` | Checks each component's resource and data model bindings in the layout code                                                     |
| `language.ts`     | Puts the package's text resources for the chosen language on `globalThis`, falling back to nb                                   |
| `workspace.ts`    | The workspace as a JSON file: build, name, parse and store it for export and import                                             |
| `emptyStates.ts`  | The message shown when the layout code has nothing to draw                                                                      |
| `previewFit.ts`   | Scales the preview's page to fit its width                                                                                      |
| `splitter.ts`     | The movable divider between editor and preview, with its width kept in localStorage                                             |

Tests sit next to the code as `<name>.test.ts`, some covering the page as a whole (`languagePicker.test.ts`, `layoutFindings.test.ts`, `workspaceButtons.test.ts`).
