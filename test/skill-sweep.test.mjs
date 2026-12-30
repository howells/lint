import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const sweep = fileURLToPath(
  new URL("../skills/howells-lint/scripts/sweep.mjs", import.meta.url)
);

function inspect(t, files) {
  const cwd = mkdtempSync(path.join(tmpdir(), "lint-skill-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const [name, contents] of Object.entries(files)) {
    const file = path.join(cwd, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, contents);
  }
  return execFileSync(
    process.execPath,
    ["--permission", "--allow-fs-read=*", sweep, "."],
    { cwd, encoding: "utf8" }
  );
}

const manifest = JSON.stringify({
  devDependencies: { "@howells/lint": "4" },
  scripts: { lint: "howells-check ." },
});

test("the skill recognises inherited JSON configs without modifying the checkout", (t) => {
  const output = inspect(t, {
    "package.json": manifest,
    ".oxlintrc.json": "{}",
    "packages/app/package.json": manifest,
  });
  assert.match(output, /2 packages, 0 with issues/);
});

test("the skill flags hidden warnings without executing or rewriting a config", (t) => {
  const output = inspect(t, {
    "package.json": JSON.stringify({
      scripts: { lint: "howells-check --quiet --config oxlint.config.mjs ." },
    }),
    "oxlint.config.mjs": 'throw new Error("do not execute");',
  });
  assert.match(output, /--quiet/);
  assert.match(output, /--config/);
  assert.match(output, /not auto-discovered/);
});

test("the skill resolves hoisted presets through package exports", (t) => {
  const output = inspect(t, {
    "node_modules/@howells/lint/package.json": JSON.stringify({
      name: "@howells/lint",
      exports: { "./oxlint/core": "./core.mjs" },
    }),
    "node_modules/@howells/lint/core.mjs": 'throw new Error("do not execute");',
    "packages/app/package.json": manifest,
    "packages/app/oxlint.config.ts":
      'import core from "@howells/lint/oxlint/core"; export default { extends: [core] };',
  });
  assert.match(output, /1 packages, 0 with issues/);
});
