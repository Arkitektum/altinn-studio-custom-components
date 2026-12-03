# `src`

The source of the `@arkitektum/altinn-studio-custom-components` package. Webpack bundles it from [`components/index.ts`](components/index.ts) into `main.js` and `main.css`, which Altinn apps copy into their `wwwroot`. See the [root README](../README.md) for usage and [ARCHITECTURE.md](../ARCHITECTURE.md) for how the parts fit together.

## Contents

| Path                          | What it holds                                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [`classes/`](classes/)        | The component classes that hold each component's logic, and the domain classes that read form data         |
| [`components/`](components/)  | The custom elements, and `index.ts`, which registers them all (the webpack entry)                          |
| [`constants/`](constants/)    | Shared binding key lists, layout attribute schemas, date formats and origin/logger URLs                    |
| [`data/`](data/)              | The package's text resources and vendored Altinn files                                                     |
| [`fonts/`](fonts/)            | The Roboto Flex font files embedded in `main.css`                                                          |
| [`functions/`](functions/)    | Shared helpers: startup (`init.ts`), rendering, form data, formatting, validation, DevTools mode           |
| [`styles/`](styles/)          | `main.css`, the global stylesheet                                                                          |
| `types.ts`                    | The shapes passed between the package's own parts (component props, table columns and so on)               |
| `assets.d.ts`                 | Type declarations for the CSS and SVG imports webpack resolves                                             |
| `globals.d.ts`                | Types for the values the components share on `globalThis` (language, text resources, page orientation)     |
| `jest-globals.d.ts`           | Types for the jest globals, so tests need no runtime import of `@jest/globals`                             |
| `relatedRepositories.test.ts` | Checks this repository's row in the "Related repositories" table in ARCHITECTURE.md against `package.json` |
