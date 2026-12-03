# `src/components`

The custom elements this package registers. [`index.ts`](index.ts) imports every component, starts `initCustomComponents` and loads the global stylesheet, and is the webpack entry that becomes `main.js`. Each component folder holds a thin `index.ts` that defines the element and hands the logic to its class in [`../classes/system-classes/component-classes/`](../classes/system-classes/component-classes/), plus `renderers.ts` and `styles.css` where it needs them.

## Contents

| Path                                       | What it holds                                                                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| [`base-components/`](base-components/)     | Primitive building blocks that take literal values, with no data model or text resources |
| [`data-components/`](data-components/)     | Components bound to the data model and text resources, the bulk of the package           |
| [`layout-components/`](layout-components/) | Whole-form layouts composed of many data and base components                             |
| `index.ts`                                 | Registers every component, runs startup and imports `main.css`                           |
| `componentUsage.test.ts`                   | Checks that every tag a component draws is listed in its class's `getComponentUsage`     |
