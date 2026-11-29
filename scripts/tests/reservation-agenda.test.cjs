const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");
function luminance(hex) {
    const channels = hex
        .slice(1)
        .match(/../g)
        .map((part) => parseInt(part, 16) / 255)
        .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

test("selected category text exceeds AA contrast in both themes and brand preferences", () => {
    const themeFile = path.resolve(__dirname, "../../src/design-system/utils/theme.ts");
    const source = fs.readFileSync(themeFile, "utf8");
    const syntax = ts.createSourceFile(themeFile, source, ts.ScriptTarget.Latest, true);
    const declarations = syntax.statements.filter(
        (node) =>
            (ts.isVariableStatement(node) &&
                node.declarationList.declarations.some((declaration) =>
                    ["lightThemeColors", "darkThemeColors"].includes(declaration.name.getText(syntax)),
                )) ||
            (ts.isFunctionDeclaration(node) && node.name?.text === "getThemeColors"),
    );
    const exports = {};
    vm.runInNewContext(
        ts.transpileModule(declarations.map((node) => node.getText(syntax)).join("\n"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS },
        }).outputText,
        { exports },
    );
    for (const scheme of ["light", "dark"])
        for (const preference of ["blue", "green"]) {
            const colors = exports.getThemeColors(scheme, preference);
            const text = luminance(scheme === "dark" ? colors.background : colors.foreground);
            const background = luminance(colors.primary);
            const ratio = (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
            assert.ok(ratio >= 4.5, `${scheme}/${preference}: ${ratio}`);
        }
});
