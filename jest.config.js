module.exports = {
    testEnvironment: "jsdom",
    collectCoverage: true,
    coverageDirectory: "coverage",
    testPathIgnorePatterns: ["/node_modules/"],
    verbose: true,
    setupFilesAfterEnv: ["<rootDir>/setup-jest.js"],
    moduleNameMapper: {
        "\\.css$": "<rootDir>/jest-style-stub.js"
    },
    transform: {
        // A path, not the string "babel-jest": jest-config resolves that string from its own folder, which gets its
        // nested babel-jest and Babel 7, and Babel 7 cannot run the project's Babel 8 presets.
        "^.+\\.[jt]sx?$": [require.resolve("babel-jest"), { presets: ["@babel/preset-env", "@babel/preset-typescript"] }]
    },
    testMatch: [
        "<rootDir>/src/**/*.test.{js,ts}",
        "<rootDir>/src/**/*.spec.{js,ts}",
        "<rootDir>/public/**/*.test.{js,ts}",
        "<rootDir>/public/**/*.spec.{js,ts}"
    ]
};
