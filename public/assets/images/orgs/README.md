# `public/assets/images/orgs`

Logos by app owner, one folder per owner code. The Statistics page (`renderLogoImage` in `public/scripts/statistics/renderers.ts`) draws an app's logo above its form from `/assets/images/orgs/<owner>/`: `<owner>.svg` when the app's metadata takes the logo from the org, or the file named by the app's `appLogo.url` text when it takes it from a resource.

## Contents

| Path             | What it holds                  |
| ---------------- | ------------------------------ |
| [`dat/`](dat/)   | Logo for apps owned by `dat`   |
| [`dibk/`](dibk/) | Logos for apps owned by `dibk` |
