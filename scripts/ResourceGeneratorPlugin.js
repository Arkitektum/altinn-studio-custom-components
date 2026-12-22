const fs = require("node:fs");
const path = require("node:path");

/**
 * @class ResourceGeneratorPlugin
 * @classdesc A Webpack plugin for generating language-specific resource files from a JSON input.
 * Reads a resource JSON file, organizes entries by language, and writes each language's resources
 * to separate output files. Integrates with Webpack to generate resources before compilation and
 * watches the input file for changes.
 *
 * @param {Object} options - Plugin configuration options.
 * @param {string} options.input - Path to the input JSON resource file.
 * @param {string} options.output - Directory where generated resource files will be written.
 */
class ResourceGeneratorPlugin {
    constructor(options) {
        this.input = options.input;
        this.output = options.output;
    }

    /**
     * Generates language-specific resource files from an input JSON file.
     * Reads the input file, sorts it by id, and organizes the entries by language. An entry without an id or values is
     * skipped with a warning.
     * Writes each language's resources to a separate output file in the specified directory.
     * Logs a success message upon completion.
     *
     * @returns {void}
     */
    generate() {
        if (!fs.existsSync(this.input)) {
            console.warn(`Resource file not found: ${this.input}`);
            return;
        }

        const rawData = fs.readFileSync(this.input, "utf8");
        let resources;

        try {
            resources = JSON.parse(rawData);
        } catch (error) {
            console.warn(`Invalid JSON in resource file ${this.input}: ${error.message}`);
            return;
        }

        if (!Array.isArray(resources)) {
            console.warn(`Invalid resource format in ${this.input}: expected a JSON array`);
            return;
        }

        const sortById = (a, b) => a.id.localeCompare(b.id);

        const validResources = resources.filter((resource, index) => {
            if (!resource || typeof resource.id !== "string" || resource.id.trim() === "") {
                console.warn(`Skipping invalid resource at index ${index} in ${this.input}: missing or invalid "id"`);
                return false;
            }

            if (!resource.values || typeof resource.values !== "object" || Array.isArray(resource.values)) {
                console.warn(`Skipping invalid resource "${resource.id}" at index ${index} in ${this.input}: missing or invalid "values" object`);
                return false;
            }
            return true;
        });
        validResources.sort(sortById);

        // Left as it is while an entry is invalid: that entry has no place in the order, and the warning gives its index.
        const sortedInput = JSON.stringify(validResources, null, 4);
        if (validResources.length === resources.length && sortedInput !== rawData.trimEnd()) {
            fs.writeFileSync(this.input, sortedInput, "utf8");
        }

        const languageMap = {};

        validResources.forEach((resource) => {
            Object.entries(resource.values).forEach(([lang, value]) => {
                if (!languageMap[lang]) {
                    languageMap[lang] = [];
                }

                languageMap[lang].push({
                    id: resource.id,
                    value
                });
            });
        });

        if (!fs.existsSync(this.output)) {
            fs.mkdirSync(this.output, { recursive: true });
        }

        Object.keys(languageMap).forEach((lang) => {
            const outputFilePath = path.join(this.output, `resource.${lang}.json`);

            fs.writeFileSync(
                outputFilePath,
                JSON.stringify(
                    {
                        language: lang,
                        resources: languageMap[lang]
                    },
                    null,
                    4
                ),
                "utf8"
            );
        });

        console.log("✔ Resource files generated");
    }

    /**
     * Applies the ResourceGeneratorPlugin to the webpack compiler.
     * Registers hooks to generate resources before compilation and to watch the input file for changes.
     *
     * @param {import('webpack').Compiler} compiler - The webpack compiler instance.
     */
    apply(compiler) {
        // Before every compile, so a watch rebuild picks up changed resources too
        compiler.hooks.beforeCompile.tap("ResourceGeneratorPlugin", () => {
            this.generate();
        });

        // Tell webpack to watch the input file
        compiler.hooks.thisCompilation.tap("ResourceGeneratorPlugin", (compilation) => {
            compilation.fileDependencies.add(path.resolve(this.input));
        });
    }
}

module.exports = ResourceGeneratorPlugin;
