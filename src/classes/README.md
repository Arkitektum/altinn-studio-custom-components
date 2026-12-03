# `src/classes`

The classes behind the custom elements in [`../components/`](../components/). A component's `index.ts` only defines the element, and the matching component class decides what it shows, built on the domain classes that read the form data.

## Contents

| Path                                 | What it holds                                                                                                              |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| [`system-classes/`](system-classes/) | `CustomComponent` (the base class), `ValidationMessages`, one component class per tag and a few list and summation helpers |
| [`data-classes/`](data-classes/)     | Domain classes, one per data model shape (`Adresse`, `Part`, `Eiendom` and so on)                                          |
| [`layout-classes/`](layout-classes/) | Domain classes for the whole-form layout components                                                                        |
