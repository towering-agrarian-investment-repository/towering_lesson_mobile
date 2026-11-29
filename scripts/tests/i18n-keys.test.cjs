const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const ROOT = path.resolve(__dirname, "../..");
const LOCALES = ["en", "ko", "ja", "zh", "km"];

function loadLocale(locale) {
    const filename = path.join(ROOT, "src/i18n/resources", `${locale}.ts`);
    const exports = {};
    const module = { exports };
    const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2020,
            esModuleInterop: true,
        },
    }).outputText;
    vm.runInNewContext(code, { exports, module, require }, { filename });
    return module.exports.default;
}

function flattenKeys(object, prefix = "", keys = new Set()) {
    for (const [key, value] of Object.entries(object)) {
        const nextKey = prefix ? `${prefix}.${key}` : key;
        if (value && typeof value === "object") {
            flattenKeys(value, nextKey, keys);
        } else {
            assert.equal(typeof value, "string", `Expected string translation at ${nextKey}`);
            keys.add(nextKey);
        }
    }
    return keys;
}

function collectSourceFiles(directory, files = []) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            collectSourceFiles(fullPath, files);
        } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
            files.push(fullPath);
        }
    }
    return files;
}

function isTranslationCall(node) {
    if (!ts.isCallExpression(node) || node.arguments.length === 0) return false;
    const expr = node.expression;
    return (
        (ts.isIdentifier(expr) && expr.text === "t") || (ts.isPropertyAccessExpression(expr) && expr.name.text === "t")
    );
}

function extractStaticKeyNodes(expression) {
    if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
        return [expression];
    }
    if (ts.isConditionalExpression(expression)) {
        return [...extractStaticKeyNodes(expression.whenTrue), ...extractStaticKeyNodes(expression.whenFalse)];
    }
    if (ts.isParenthesizedExpression(expression)) {
        return extractStaticKeyNodes(expression.expression);
    }
    return [];
}

test("all locale resource files match the English key set", () => {
    const enKeys = flattenKeys(loadLocale("en"));
    for (const locale of LOCALES) {
        if (locale === "en") continue;
        const localeKeys = flattenKeys(loadLocale(locale));
        const missing = [...enKeys].filter((key) => !localeKeys.has(key));
        const extra = [...localeKeys].filter((key) => !enKeys.has(key));
        assert.deepEqual(missing, [], `${locale}.ts is missing keys`);
        assert.deepEqual(extra, [], `${locale}.ts has extra keys not in en.ts`);
    }
});

test("every static t() key referenced in src/ exists in translation resources", () => {
    const enKeys = flattenKeys(loadLocale("en"));
    const missing = [];

    for (const file of collectSourceFiles(path.join(ROOT, "src"))) {
        const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
        const relativePath = path.relative(ROOT, file).replace(/\\/g, "/");

        function visit(node) {
            if (isTranslationCall(node)) {
                for (const keyNode of extractStaticKeyNodes(node.arguments[0])) {
                    const key = keyNode.text;
                    if (!enKeys.has(key) && !enKeys.has(`${key}_one`) && !enKeys.has(`${key}_other`)) {
                        const { line } = source.getLineAndCharacterOfPosition(keyNode.getStart(source));
                        missing.push(`${relativePath}:${line + 1}: ${key}`);
                    }
                }
            }
            ts.forEachChild(node, visit);
        }

        visit(source);
    }

    assert.deepEqual(missing, []);
});
