# `src/classes/layout-classes`

Domain classes for the five layout components, each reading one whole form's data into the data classes in [`../data-classes/`](../data-classes/). The matching component classes (`CustomDispensasjon` and so on) and the layout components' renderers in [`../../components/layout-components/`](../../components/layout-components/) use them.

## Contents

| Path                           | What it holds                                     |
| ------------------------------ | ------------------------------------------------- |
| `Dispensasjon.ts`              | The data of a dispensasjon form                   |
| `Dispensasjonsvarsel.ts`       | The data of a dispensasjonsvarsel form            |
| `EndringAvRolleIByggesaken.ts` | The data of an endring av rolle i byggesaken form |
| `Gjennomfoeringsplan.ts`       | The data of a gjennomføringsplan form             |
| `GjenpartNabovarsel.ts`        | The data of a gjenpart nabovarsel form            |

Tests sit next to each class as `<Name>.test.ts`. `dataModelBindingKeys.test.ts` checks that the binding keys each layout component declares are the ones its layout class reads.
