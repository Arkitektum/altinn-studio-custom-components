# `scripts`

Node build helpers, run by webpack or by the `package.json` scripts. They generate the language resource files, link them into `public/data` for the development pages, write the extra files in `dist/`, and refresh the copies of Altinn's files kept in `src/data/altinn/`.

## Contents

| Path                                     | What it holds                                                                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ResourceGeneratorPlugin.js`             | Webpack plugin used by both webpack configs: sorts `src/data/resources.json` and writes one `src/data/resource.<lang>.json` per language before each compile             |
| `create-symlinks.js`                     | `yarn symlinks`: links the generated resource files into `public/data/`                                                                                                  |
| `generate-data-model-binding-keys.mjs`   | `yarn generate-data-model-binding-keys` (part of `build`): writes `dist/dataModelBindingKeys.json` from the components' declared binding keys                            |
| `generate-resource-binding-defaults.mjs` | `yarn generate-resource-binding-defaults` (part of `build`): writes `dist/resourceBindingDefaults.json`, the default for each resourceBindings key every component reads |
| `generate-text-usage-rules.mjs`          | `yarn generate-text-usage-rules` (part of `build`): writes `dist/textUsageRules.json`, the text ids in use without a layout naming them                                  |
| `generate-layout-schema.mjs`             | `yarn generate-layout-schema` (part of `build`): writes `dist/layout.schema.json`, Altinn's layout schema with this package's Custom component definition                |
| `update-altinn-layout-schema.mjs`        | `yarn update-altinn-layout-schema`: downloads Altinn's layout and expression schemas into `src/data/altinn/`                                                             |
| `update-altinn-text-keys.mjs`            | `yarn update-altinn-text-keys`: writes the keys of app-frontend's own texts to `src/data/altinn/app-frontend-text-keys.json`                                             |
