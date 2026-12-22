# `src/data`

The package's default text resources and the vendored Altinn files. The build copies the resource files into `dist/`, and an app overrides any text by defining the same `id` in its own `resource.<lang>.json`.

## Contents

| Path                                                       | What it holds                                                                                                                                                                         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`altinn/`](altinn/)                                       | Copies of Altinn's layout and expression schemas and app-frontend's own text keys                                                                                                     |
| `resources.json`                                           | The source of the text resources: one entry per `id`, with a value per language. Edit this file                                                                                       |
| `resource.nb.json`, `resource.nn.json`, `resource.en.json` | One file per language, generated from `resources.json` by [`scripts/ResourceGeneratorPlugin.js`](../../scripts/ResourceGeneratorPlugin.js) on every webpack build. Not edited by hand |
| `resources.test.ts`                                        | Checks that every resource id the code names exists, the languages match `defaultTextResourceLanguages`, and the generated nb file is current                                         |
| `resourceGenerator.test.ts`                                | Checks how `scripts/ResourceGeneratorPlugin.js` sorts `resources.json` and writes the language files, and that it skips an invalid entry with a warning                               |

The generated files and `resources.json` are listed in `.prettierignore`, because the plugin rewrites them on every build.
