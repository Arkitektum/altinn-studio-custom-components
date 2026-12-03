# `src/components/base-components`

The primitive building blocks. They take literal values as attributes, are not connected to a data model or to text resources, and are drawn by the data and layout components. When a base component is added, add its row to the table below.

## Components

| Folder                                                 | What it shows                                                                                                                                 |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [`custom-description-list/`](custom-description-list/) | A description list of terms and descriptions, with an optional title                                                                          |
| [`custom-divider/`](custom-divider/)                   | A horizontal rule                                                                                                                             |
| [`custom-feedback/`](custom-feedback/)                 | A feedback message styled by its feedback type                                                                                                |
| [`custom-field/`](custom-field/)                       | A title and its value, optionally inline and with links made clickable                                                                        |
| [`custom-header/`](custom-header/)                     | A heading at a given size                                                                                                                     |
| [`custom-list/`](custom-list/)                         | A list of items, with an optional title                                                                                                       |
| [`custom-matrix/`](custom-matrix/)                     | A table with both column headers and row headers                                                                                              |
| [`custom-paragraph/`](custom-paragraph/)               | A paragraph of text                                                                                                                           |
| [`custom-summation/`](custom-summation/)               | Summation items, each with its operator, title and value (with an optional unit), under an optional heading                                   |
| [`custom-table/`](custom-table/)                       | A table of headers and rows                                                                                                                   |
| [`shared/`](shared/)                                   | `childElements.ts`: the heading over a table, matrix or summation and the title of a list item, re-exported by the components' `renderers.ts` |

Renderer tests sit next to the code as `renderers.test.ts`.
