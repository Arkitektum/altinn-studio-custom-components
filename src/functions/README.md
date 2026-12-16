# `src/functions`

The shared helpers the components and component classes are built on, and the startup that runs when `main.js` loads.

## Contents

| Path                                                                         | What it holds                                                                                                                                                                 |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `init.ts`                                                                    | `initCustomComponents`: checks the origin, resolves the language, loads the app's and the package's text resources, loads app-frontend on v8 apps and starts the components   |
| `componentHelpers.ts`                                                        | Maps each tag name to its component class and instantiates it (`instantiateComponent`)                                                                                        |
| `componentRenderHelpers.ts`                                                  | `renderCustomComponent`, the shared render path: instantiate, apply `hideIfEmpty`, render, and replace a failing component with a notice                                      |
| `htmlElementHelpers.ts`                                                      | Read a component's props from its element attributes and properties, and set the org and app body classes                                                                     |
| `appFormDataHelpers.ts`                                                      | Fetch form data from the app for a component whose layout names a `dataType`                                                                                                  |
| `textResourceHelpers.ts`                                                     | Fetch the app's and the package's text resources                                                                                                                              |
| `helpers.ts`                                                                 | General component helpers: reading the bound value, resource values, empty texts, container elements                                                                          |
| `dataFormatHelpers.ts`, `stringHelpers.ts`                                   | Format dates, times, numbers and areas the Norwegian way, and escape HTML                                                                                                     |
| `tableHelpers.ts`, `tableDataHelpers.ts`                                     | Build table headers and rows, sort rows and drop empty ones                                                                                                                   |
| `feedbackHelpers.ts`, `validations.ts`                                       | Render feedback lists, and check for validation messages and missing text resources                                                                                           |
| `devToolsHelpers.ts`                                                         | DevTools mode (`?devtools=true`): overlays and placeholders for hidden components                                                                                             |
| `layoutSchemaHelpers.ts`, `componentAttributes.ts`, `resourceBindingKeys.ts` | Build the published `layout.schema.json` and `resourceBindingDefaults.json`, finding which components read which attributes and resource binding keys, and each key's default |
| `textUsageRules.ts`                                                          | The text ids in use without a layout naming them, read by the statistics page and published as `textUsageRules.json`                                                          |
| `clientLoggerHelpers.ts`                                                     | Fetch with a timeout and logging, and the client logger for the current origin                                                                                                |
| `printHelpers.ts`                                                            | Set the page orientation for printing                                                                                                                                         |

Tests sit next to each file as `<name>.test.ts`. `layoutSchemaVscode.test.ts` checks the layout schema through VS Code's own JSON engine.
