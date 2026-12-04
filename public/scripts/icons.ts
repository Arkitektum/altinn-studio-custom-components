/**
 * The icons the dev tools put in front of a label, drawn as outlines on a 24 by 24 grid in the text colour.
 *
 * Each icon is a list of path data, so a new one is added here and nowhere else.
 */
const iconPaths = {
    book: ["M12 6.5C10 5 7 4.5 3 4.5v13c4 0 7 .5 9 2 2-1.5 5-2 9-2v-13c-4 0-7 .5-9 2z", "M12 6.5v13"],
    columns: ["M3 4h8v16H3z", "M13 4h8v16h-8z"],
    components: ["M4 4h6v6H4z", "M14 4h6v6h-6z", "M4 14h6v6H4z", "M17 13v8", "M13 17h8"],
    download: ["M12 4v11", "M7 10l5 5 5-5", "M5 20h14"],
    database: ["M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z", "M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6", "M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"],
    link: ["M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1", "M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"],
    hidden: [
        "M3 3l18 18",
        "M10.6 10.6a2 2 0 0 0 2.8 2.8",
        "M9.9 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a14 14 0 0 1-2.4 3.5",
        "M6.6 6.6C4.4 8 2.8 10.2 2 12c1 2.5 5 7 10 7 1.7 0 3.3-.5 4.6-1.3"
    ],
    home: ["M3 11 12 4l9 7", "M5 10v10h14V10", "M10 20v-6h4v6"],
    health: ["M3 12h4l3-8 4 16 3-8h4"],
    layout: ["M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", "M3 9h18", "M9 9v12"],
    package: ["M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z", "M3 7.5 12 12l9-4.5", "M12 12v9"],
    text: ["M5 6V4h14v2", "M12 4v16", "M9 20h6"],
    sort: ["M4 6h9", "M4 12h6", "M4 18h3", "M17 5v14", "M14 16l3 3 3-3"],
    upload: ["M12 20V9", "M7 14l5-5 5 5", "M5 4h14"],
    trash: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13", "M10 11v6", "M14 11v6"]
};

export type IconName = keyof typeof iconPaths;

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/**
 * Draws one of the icons. It is hidden from assistive technology, since the label next to it already says what it means.
 *
 * @param {IconName} name - Which icon to draw.
 * @returns {SVGSVGElement} The icon.
 */
export function createIcon(name: IconName): SVGSVGElement {
    const svgElement = document.createElementNS(SVG_NAMESPACE, "svg");
    svgElement.setAttribute("viewBox", "0 0 24 24");
    svgElement.setAttribute("fill", "none");
    svgElement.setAttribute("stroke", "currentColor");
    svgElement.setAttribute("stroke-width", "2");
    svgElement.setAttribute("stroke-linecap", "round");
    svgElement.setAttribute("stroke-linejoin", "round");
    svgElement.setAttribute("aria-hidden", "true");
    svgElement.classList.add("icon");
    for (const pathData of iconPaths[name]) {
        const pathElement = document.createElementNS(SVG_NAMESPACE, "path");
        pathElement.setAttribute("d", pathData);
        svgElement.appendChild(pathElement);
    }
    return svgElement;
}

/**
 * Gives an element an icon followed by a label, in place of whatever it held.
 *
 * @param {HTMLElement} element - The element to label, usually a button.
 * @param {IconName} name - Which icon to draw.
 * @param {string} label - The text after the icon.
 */
export function setIconLabel(element: HTMLElement, name: IconName, label: string) {
    element.replaceChildren(createIcon(name), document.createTextNode(label));
}

/**
 * Gives an element an icon followed by one of several labels it switches between, with all of them stacked in the same place, so the element is always as wide as the longest and does not move what is beside it when the label changes. Only the current label is shown, and read out.
 *
 * @param {HTMLElement} element - The element to label, usually a button.
 * @param {IconName} name - Which icon to draw.
 * @param {string[]} labels - Every label the element switches between.
 * @param {string} current - The label to show now.
 */
export function setStackedIconLabel(element: HTMLElement, name: IconName, labels: string[], current: string) {
    const stackElement = document.createElement("span");
    stackElement.classList.add("stacked-labels");
    for (const label of labels) {
        const labelElement = document.createElement("span");
        labelElement.textContent = label;
        if (label !== current) {
            labelElement.classList.add("stacked-label-unused");
            labelElement.setAttribute("aria-hidden", "true");
        }
        stackElement.appendChild(labelElement);
    }
    element.replaceChildren(createIcon(name), stackElement);
}
