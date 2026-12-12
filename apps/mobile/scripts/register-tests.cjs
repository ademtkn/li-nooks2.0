const fs = require("node:fs");
const ts = require("typescript");
const Module = require("node:module");
const { resolve } = require("node:path");
const originalResolve = Module._resolveFilename;
// Like the API Jest mapper: import the shared source without editing the contracts package.
Module._resolveFilename = function (request, parent, ...rest) {
  return originalResolve.call(
    this,
    request === "@linooks/contracts"
      ? resolve(__dirname, "../../../packages/contracts/src/index.ts")
      : request,
    parent,
    ...rest,
  );
};
for (const extension of [".ts", ".tsx"]) {
  require.extensions[extension] = (module, filename) => {
    const output = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      fileName: filename,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    });
    module._compile(output.outputText, filename);
  };
}
