# `src/classes/data-classes`

Domain classes, one per shape in the DiBK data models (for example `Adresse`, `Part`, `Eiendom`, `Ansvarsomraade`, `Dispensasjon`, `UtfallSvar`, `Vedlegg`). Each file exports a `<Name>Props` interface describing what the form data holds and a class that reads it into the fields the components show, building nested data classes where the model nests. The component classes in [`../system-classes/component-classes/`](../system-classes/component-classes/) and the layout classes in [`../layout-classes/`](../layout-classes/) construct them.

Tests sit next to each class as `<Name>.test.ts`.
