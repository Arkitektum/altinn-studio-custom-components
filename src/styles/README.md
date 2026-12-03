# `src/styles`

`main.css`, the package's global stylesheet, imported by [`../components/index.ts`](../components/index.ts) and bundled into `main.css`. It holds the Roboto Flex `@font-face` rules (files in [`../fonts/`](../fonts/)), the design tokens as CSS variables on `:root`, the body and print rules (A4 page size and margins), overrides of some app-frontend styles, and per-organisation rules keyed on the `org-<org>` class set on the body. Each component's own styles are in a `styles.css` in its component folder.
