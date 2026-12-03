# `src/classes/system-classes/component-classes`

One class per custom element, named after its tag in PascalCase (`custom-field-adresse` is `CustomFieldAdresse.ts`). Each extends [`../CustomComponent.ts`](../CustomComponent.ts) and resolves the component's value from form data, its resource bindings, its validation messages, the child tags it uses (`getComponentUsage`) and whether it has content to show. A class that reads `dataModelBindings` declares the keys in a static `dataModelBindingKeys`, which the published `dataModelBindingKeys.json` and `layout.schema.json` are generated from.

The classes group by tag prefix: `CustomField*`, `CustomGroup*` and `CustomGrouplist*`, `CustomTable*`, `CustomList*`, `CustomSummation*`, `CustomFeedback*`, header and paragraph text, the base primitives (`CustomField`, `CustomTable`, `CustomMatrix` and so on) and the layout components (`CustomDispensasjon`, `CustomGjennomfoeringsplan` and so on).

Tests sit next to each class as `<Name>.test.ts`. `dataModelBindingKeys.test.ts` checks that each class's declared binding keys are the ones its constructor reads.
