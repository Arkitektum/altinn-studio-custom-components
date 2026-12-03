# `src/constants`

Fixed values shared across the package, read by the component classes and the helpers in [`../functions/`](../functions/), including the helpers that build the published layout schema.

## Contents

| Path                              | What it holds                                                                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `allowedPropertyKeys.ts`          | The `formData` and `resourceValues` keys each component type may receive, for the attribute validation in `componentRenderHelpers.ts` |
| `dataModelBindingKeys.ts`         | Shared `dataModelBindingKeys` declarations, such as `simpleBinding` or `data`                                                         |
| `dateTimeFormats.ts`              | The time zone (Europe/Oslo) and the `Intl` options dates, times and timestamps are formatted with                                     |
| `defaultTextResourceLanguages.ts` | The languages the package ships default text resources for (nb, nn, en)                                                               |
| `layoutAttributeSchemas.ts`       | JSON Schema for the attributes a layout can give a component, used in the published layout schema                                     |
| `urls.ts`                         | The client logger URLs and the Altinn app origins that decide which one is used                                                       |
