# `src/data/altinn`

Files copied from Altinn, kept exactly as downloaded so a refresh shows only Altinn's own changes as a diff. They are committed rather than fetched at build time, so builds work offline. This folder is listed in `.prettierignore`.

## Contents

| Path | What it holds |
| --- | --- |
| `layout.schema.v1.json` | Altinn's layout schema, which `scripts/generate-layout-schema.mjs` builds the published `layout.schema.json` from |
| `expression.schema.v1.json` | Altinn's expression schema, referenced by the layout schema |
| `app-frontend-text-keys.json` | The keys of app-frontend's own texts at a pinned version, so the development pages' text checks do not report them as missing |

Refresh the schemas with `yarn update-altinn-layout-schema` and the text keys with `yarn update-altinn-text-keys` (see [`scripts/`](../../../scripts/)).
