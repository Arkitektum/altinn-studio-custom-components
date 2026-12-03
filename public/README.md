# `public`

The local development site: a start page, the Developer tools page and the Statistics page, which reads the apps' data from the local `altinn-studio-custom-components-api`. `yarn start` serves it with `webpack serve --config webpack.config.dev.js`: this folder is served as static files, the HTML pages are templates for `HtmlWebpackPlugin`, and `scripts/devTools/index.ts` and `scripts/statistics/index.ts` are bundled as extra entries next to the components' `main.js`. None of it is part of the production build (`webpack.config.js`) or the published `dist/`. See [ARCHITECTURE.md](../ARCHITECTURE.md) for what each page does.

## Contents

| Path                   | What it holds                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [`assets/`](assets/)   | Images used by the pages                                                                                                             |
| `data/`                | Generated: symlinks to `src/data/resource.<lang>.json`, made by `yarn symlinks` (`scripts/create-symlinks.js`), and prettier-ignored |
| [`fonts/`](fonts/)     | Roboto Flex font files loaded by the pages' stylesheet                                                                               |
| [`scripts/`](scripts/) | TypeScript for the Developer tools and Statistics pages                                                                              |
| [`styles/`](styles/)   | The pages' stylesheet                                                                                                                |
| `index.html`           | Start page at `/`, linking to the two pages below                                                                                    |
| `devTools.html`        | Developer tools page at `/devTools`, loads `main.js` and `devTools.js`                                                               |
| `statistics.html`      | Statistics page at `/statistics` (and every `/statistics/<page>` address), loads `main.js` and `statistics.js`                       |
