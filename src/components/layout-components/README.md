# `src/components/layout-components`

Whole-form layouts, each drawing a complete form from many data and base components. Each reads its form's data through a layout class in [`../../classes/layout-classes/`](../../classes/layout-classes/), and an empty layout is removed from the page. When a layout component is added, add its row to the table below.

## Components

| Folder                                                             | What it shows                                                                                                                            |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| [`dispensasjon/`](dispensasjon/)                                   | `custom-dispensasjon`: an application for dispensation, with the property, parties and the reasons given                                 |
| [`dispensasjonsvarsel/`](dispensasjonsvarsel/)                     | `custom-dispensasjonsvarsel`: a notice of dispensation                                                                                   |
| [`endring-av-rolle-i-byggesaken/`](endring-av-rolle-i-byggesaken/) | `custom-endring-av-rolle-i-byggesaken`: a change of roles in a building case, with the property, parties and role changes                |
| [`gjennomfoeringsplan/`](gjennomfoeringsplan/)                     | `custom-gjennomfoeringsplan`: an implementation plan, with the property, responsible applicant and areas of responsibility by function   |
| [`gjenpart-nabovarsel/`](gjenpart-nabovarsel/)                     | `custom-gjenpart-nabovarsel`: a copy of a neighbour notice, with the property, parties, plans, dispensations and neighbouring properties |

Renderer tests sit next to the code as `renderers.test.ts`.
