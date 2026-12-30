import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import {
  corePresetUrl,
  diagnosticsForRule,
  execFileAsync,
  makeFixtureRoot,
  oxlintBin,
  runOxlint,
  tsgolintPath,
  writeFixture,
  writeTypedFixtureConfig,
} from "./preset-harness.mjs";

test("membership checks preserve TypeScript narrowing and still lint JavaScript", async () => {
  const root = await makeFixtureRoot();
  const guard = `const MODES = ["read", "write"] as const;

export const isMode = (value: string): value is (typeof MODES)[number] =>
  MODES.some((mode) => mode === value);
`;

  try {
    await writeTypedFixtureConfig(
      root,
      `import core from "${corePresetUrl}"; export default { extends: [core] };`
    );
    const guards = ["ts", "tsx", "mts", "cts"].map((ext) => `src/guard.${ext}`);
    for (const file of guards) {
      await writeFixture(root, file, guard);
    }
    await writeFixture(
      root,
      "src/member.ts",
      "export const hasMember = (names: string[], name: string) => names.indexOf(name) !== -1;\n"
    );
    await writeFixture(
      root,
      "src/member.js",
      "export const hasMember = (names, name) => names.some((item) => item === name);\n"
    );

    const { stdout } = await runOxlint(root);
    for (const [plugin, filename] of [
      ["typescript", "member.ts"],
      ["unicorn", "member.js"],
    ]) {
      const hits = diagnosticsForRule(stdout, `${plugin}(prefer-includes)`);
      assert.deepEqual(
        hits.map((hit) => path.basename(hit.filename)),
        [filename]
      );
    }

    // A tuple's includes() accepts only values already narrowed to its members.
    await execFileAsync(
      oxlintBin,
      ["--config", "oxlint.config.mjs", "--fix-dangerously", ...guards],
      { cwd: root, env: { ...process.env, OXLINT_TSGOLINT_PATH: tsgolintPath } }
    );
    for (const file of guards) {
      assert.equal(await readFile(path.join(root, file), "utf8"), guard);
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
