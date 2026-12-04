# `public/scripts/statistics`

The Statistics page (`public/statistics.html`, at `/statistics/<page>`): pages over the apps in the shared catalogue, built from data that the Synchronize data button fetches from the local `altinn-studio-custom-components-api` (on `API_PORT`, default 9001) and keeps in IndexedDB. `index.ts` is the `statistics` entry in `webpack.config.dev.js`. It also uses the shared files in [`../`](../).

## Contents

| Path                                                                                            | What it holds                                                                                                                                               |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.ts`                                                                                      | Entry point: loads the stored data or synchronizes, and draws the open page                                                                                 |
| `renderers.ts`                                                                                  | Draws the page frame, navigation and most pages, including Display layouts                                                                                  |
| `apiHelpers.ts`, `apiDataStore.ts`, `syncProgress.ts`, `dataAge.ts`                             | Synchronization: fetching from the API, storing in IndexedDB, the progress panel and the data's age                                                         |
| `pageLinks.ts`, `overview.ts`                                                                   | Page addresses with their filter choices, and the overview page                                                                                             |
| `componentUsage*.ts`, `dataModelBinding*.ts`, `subformDataModel*.ts`, `textResourceLanguage.ts` | Helpers and renderers for the component usage, data model bindings and subform data model pages, and per-app text resources                                 |
| `displayLayoutHelpers.ts`, `drawComponents.ts`, `openInDevTools.ts`                             | Display layouts: finding an app's forms, drawing them with example data, and opening one in the Developer tools                                             |
| `renderHealth.ts`, `unshownData.ts`, `upgradePreview.ts`, `upgradeScan.ts`, `versionStatus.ts`  | Render health, unshown data, the upgrade comparison against an app's installed package version, and version status                                          |
| `textKeysNotice.ts`                                                                             | The Resource usage page's notice when an app runs a later app-frontend than the vendored text key list                                                      |
| `localCopies.ts`                                                                                | The Local copies page: each app's copies of package texts with the package's value, and its resource files without them                                     |
| `appText*.ts`                                                                                   | The App texts page: the text ids apps have that the package does not, and the ids an app names that nothing has a text for, with each app's value and usage |
| `fakeIndexedDb.ts`                                                                              | Test helper giving a test a fresh IndexedDB                                                                                                                 |

Tests sit next to the code as `<name>.test.ts` (and `apiHelpers.spec.ts`), with some covering a page as a whole (`*Page.test.ts`).
