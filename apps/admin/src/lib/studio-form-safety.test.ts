import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";

type Component = { source: ts.SourceFile; body: ts.Block };
type Form = { method: string | undefined; owner: string };

function components() {
  const found = new Map<string, Component>();
  function add(path: string, text = readFileSync(path, "utf8")) {
    const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    for (const node of source.statements)
      if (ts.isFunctionDeclaration(node) && node.name && node.body)
        found.set(node.name.text, { source, body: node.body });
  }
  function directory(path: string) {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const file = resolve(path, entry.name);
      if (entry.isDirectory()) directory(file);
      else if (entry.name.endsWith(".tsx") && !entry.name.includes(" ")) add(file);
    }
  }
  directory(resolve(__dirname, "../components"));
  return { found, add };
}

function inspect(root: string, strictPost = false, registry = components()) {
  const report = { forms: 0, passwords: 0, ttsParentForms: [] as number[] };
  function attribute(node: ts.JsxOpeningElement | ts.JsxSelfClosingElement, name: string) {
    const attribute = node.attributes.properties.find(
      (item) => ts.isJsxAttribute(item) && item.name.getText() === name,
    );
    if (!attribute || !ts.isJsxAttribute(attribute)) return undefined;
    const value = attribute.initializer;
    if (value && ts.isStringLiteral(value)) return value.text;
    if (
      value &&
      ts.isJsxExpression(value) &&
      value.expression &&
      ts.isStringLiteral(value.expression)
    )
      return value.expression.text;
    return undefined;
  }
  function component(name: string, forms: Form[], ancestors: string[]) {
    if (ancestors.includes(name)) return;
    const definition = registry.found.get(name);
    if (!definition) return;
    if (name === "StudioTtsPanel") report.ttsParentForms.push(forms.length);
    visit(definition.body, forms, [...ancestors, name]);
  }
  function visit(node: ts.Node, forms: Form[], ancestors: string[]) {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = opening.tagName.getText();
      let context = forms;
      if (tag === "form") {
        assert.equal(forms.length, 0, `Nested form in ${ancestors.join(" → ")}`);
        const method = attribute(opening, "method")?.toLowerCase();
        if (strictPost)
          assert.equal(method, "post", `${ancestors.at(-1)} form must explicitly POST`);
        context = [...forms, { method, owner: ancestors.at(-1) ?? root }];
        report.forms++;
      }
      if (attribute(opening, "type") === "password") {
        report.passwords++;
        assert.equal(
          context.length,
          1,
          `Password field must have one form owner in ${ancestors.at(-1)}`,
        );
        assert.equal(
          context[0].method,
          "post",
          `${context[0].owner} password form must explicitly POST`,
        );
      }
      if (/^[A-Z]/.test(tag)) component(tag, context, ancestors);
      if (ts.isJsxElement(node))
        for (const child of node.children) visit(child, context, ancestors);
      return;
    }
    ts.forEachChild(node, (child) => {
      visit(child, forms, ancestors);
    });
  }
  component(root, [], []);
  return report;
}

test("API Studio forms have independent DOM ownership and explicit POST fallbacks", () => {
  const report = inspect("BookStudio", true);
  assert.equal(report.forms, 3, "local Studio plus independent API login and API selection forms");
  assert.equal(report.passwords, 1);
  assert.deepEqual(report.ttsParentForms, [0]);
});

test("all admin credential entry points use POST even before hydration", () => {
  for (const root of ["LoginForm", "StoreItemsView", "StudioTtsPanel"])
    assert.equal(inspect(root).passwords, 1, `${root} credential form is covered`);
});

test("the topology check rejects the former nested-panel and default GET regressions", () => {
  const registry = components();
  registry.add(
    "regression.tsx",
    'function Nested(){return <form method="post"><StudioTtsPanel /></form>} function DefaultGet(){return <form><input type="password" /></form>}',
  );
  assert.throws(() => inspect("Nested", false, registry), /Nested form/);
  assert.throws(() => inspect("DefaultGet", false, registry), /password form must explicitly POST/);
});
