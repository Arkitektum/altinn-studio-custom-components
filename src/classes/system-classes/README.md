# `src/classes/system-classes`

The base of the component model. Every data and layout component has a class here that extends `CustomComponent` and decides what the component shows, and `src/functions/componentHelpers.ts` maps each tag name to its class.

## Contents

| Path                                       | What it holds                                                                    |
| ------------------------------------------ | -------------------------------------------------------------------------------- |
| [`component-classes/`](component-classes/) | One class per component tag                                                      |
| [`data-classes/`](data-classes/)           | Lists and summations some component classes build from domain data               |
| `CustomComponent.ts`                       | The base class every component class extends                                     |
| `ValidationMessages.ts`                    | Validation messages grouped by severity (error, warning, info, success, default) |

Tests sit next to each file as `<Name>.test.ts`.
