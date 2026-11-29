const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");
const postcss = require("postcss");
const tailwind = require("@tailwindcss/postcss");
const { compile } = require("react-native-css/compiler");

test("NativeWind corner utilities match native radius tokens without depending on the rem scale", async () => {
    const root = path.resolve(__dirname, "../..");
    const radiusFile = path.join(root, "src/design-system/utils/radius.ts");
    const context = { exports: {} };
    vm.runInNewContext(
        ts.transpileModule(fs.readFileSync(radiusFile, "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS },
        }).outputText,
        context,
    );
    const { radius } = context.exports;
    const classes = {
        "rounded-md": radius.sm,
        "rounded-xl": radius.md,
        "rounded-2xl": radius.lg,
        "rounded-3xl": radius.xl,
    };
    const cssFile = path.join(root, "src/global.css");
    const input = `${fs.readFileSync(cssFile, "utf8")}\n@source inline("${Object.keys(classes).join(" ")}");`;
    const result = await postcss([tailwind({ optimize: false })]).process(input, { from: cssFile });

    // Exercise both the installed native default and an alternative rem scale:
    // corners must stay aligned with native controls when spacing uses rems.
    for (const inlineRem of [14, 16]) {
        const stylesheet = compile(result.css, { inlineVariables: false, inlineRem }).stylesheet();
        for (const [className, expected] of Object.entries(classes)) {
            const [, rules] = stylesheet.s.find(([name]) => name === className) ?? [];
            assert.ok(rules, `${className} is emitted by Tailwind`);
            const declarations = rules.flatMap((rule) => rule.d ?? []);
            assert.ok(
                declarations.some((declaration) => declaration.borderRadius === expected),
                `${className} matches the native radius at rem=${inlineRem}`,
            );
        }
    }
});
