const { readdirSync } = require("node:fs");
const { resolve } = require("node:path");
const { spawnSync } = require("node:child_process");
function tests(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? tests(resolve(path, entry.name))
      : /\.test\.tsx?$/.test(entry.name)
        ? [resolve(path, entry.name)]
        : [],
  );
}
const files = tests(resolve(__dirname, "../src"));
if (!files.length) throw new Error("No mobile tests discovered");
const result = spawnSync(
  process.execPath,
  ["--require", resolve(__dirname, "register-tests.cjs"), "--test", ...files],
  { stdio: "inherit" },
);
process.exitCode = result.status ?? 1;
