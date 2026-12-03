# `src/fonts`

Static instances of Roboto Flex at the three weights the package uses: `RobotoFlex-Regular.woff2` (400), `RobotoFlex-Medium.woff2` (500) and `RobotoFlex-SemiBold.woff2` (600). [`../styles/main.css`](../styles/main.css) declares them with `@font-face`, and the build embeds them in `main.css`. Static instances are used instead of the variable font so text in a generated PDF stays searchable.
