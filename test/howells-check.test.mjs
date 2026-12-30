import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { realpathSync } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

import {
  isPatternTarget,
  oxlintExcludeArgs,
  partitionOxlintArgs,
  pathTargets,
} from "../bin/parse-oxlint-args.mjs";

const execFileAsync = promisify(execFile);
const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const corePresetUrl = pathToFileURL(
  path.join(repoRoot, "oxlint", "core.mjs")
).href;

// Fixtures live outside the repo, with a node_modules symlink back to it so
// Oxlint still resolves Ultracite's bare jsPlugin specifiers and Node type-
// strips the `.ts` config a real consumer writes. Under the repo they would sit
// inside a gitignored directory, and Oxlint 1.78 skips ignored paths even when
// they are named explicitly on the command line ("No files found to lint").
// A local package.json makes the fixture an ESM package the way a consumer
// project is.
const fixtureBase = path.join(
  realpathSync(tmpdir()),
  "howells-lint-check-fixtures"
);

async function makeConsumerFixture(srcFiles) {
  await mkdir(fixtureBase, { recursive: true });
  const root = await mkdtemp(path.join(fixtureBase, "case-"));

  await symlink(
    path.join(repoRoot, "node_modules"),
    path.join(root, "node_modules"),
    "dir"
  );
  await writeFile(
    path.join(root, "package.json"),
    JSON.stringify({ type: "module" })
  );
  await writeFile(
    path.join(root, "oxlint.config.ts"),
    `import core from ${JSON.stringify(corePresetUrl)};\nexport default core;\n`
  );
  await writeFile(
    path.join(root, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        target: "ESNext",
        module: "ESNext",
        moduleResolution: "Bundler",
      },
      include: ["src"],
    })
  );

  for (const [relativePath, source] of Object.entries(srcFiles)) {
    const filePath = path.join(root, relativePath);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, source);
  }

  return root;
}

async function runBin(binName, args, root) {
  const binPath = path.join(repoRoot, "bin", `${binName}.mjs`);

  try {
    const { stdout, stderr } = await execFileAsync(
      process.execPath,
      [binPath, ...args],
      { cwd: root }
    );
    return { output: `${stdout}${stderr}`, status: 0 };
  } catch (error) {
    return {
      output: `${error.stdout ?? ""}${error.stderr ?? ""}`,
      status: error.code,
    };
  }
}

test("partitionOxlintArgs pairs value-taking flags and collects targets", () => {
  assert.deepEqual(
    partitionOxlintArgs(["--config", "oxlint.config.ts", "src"]),
    {
      options: ["--config", "oxlint.config.ts"],
      targets: ["src"],
    }
  );
  assert.deepEqual(partitionOxlintArgs(["--format=json", "src", "test"]), {
    options: ["--format=json"],
    targets: ["src", "test"],
  });
  assert.deepEqual(partitionOxlintArgs(["-D", "correctness", "packages/ui"]), {
    options: ["-D", "correctness"],
    targets: ["packages/ui"],
  });
  assert.deepEqual(partitionOxlintArgs(["src", "-f", "json"]), {
    options: ["-f", "json"],
    targets: ["src"],
  });
  assert.deepEqual(partitionOxlintArgs([]), { options: [], targets: [] });
});

test("howells-check applies the auto-discovered preset and runs type-aware rules", async () => {
  const root = await makeConsumerFixture({
    "src/a.ts":
      "export function f() {\n  g();\n}\n\nasync function g() {\n  return 1;\n}\n",
  });

  try {
    const result = await runBin("howells-check", ["src"], root);

    assert.notEqual(result.status, 0);
    assert.doesNotMatch(result.output, /Failed to (load|parse)/);
    assert.match(result.output, /no-floating-promises/);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

for (const presets of [
  ["core"],
  ["react"],
  ["next"],
  ["playwright"],
  ["core", "three"],
]) {
  test(`${presets.join(" + ")} shows a non-blocking size warning without imposing an owner`, async () => {
    const source = Array.from(
      { length: 600 },
      (_, index) => `export const value${index} = ${index};`
    );
    source.push('export const url = "https://api.remove.bg/v1.0/removebg";');
    const root = await makeConsumerFixture({
      "src/long.ts": source.join("\n") + "\n",
    });

    try {
      await writeFile(
        path.join(root, "oxlint.config.ts"),
        [
          ...presets.map((name) => {
            const url = new URL(`../oxlint/${name}.mjs`, import.meta.url);
            return `import ${name} from "${url}";`;
          }),
          `export default { env: ${presets[0]}.env, extends: [${presets.join(", ")}] };`,
          "",
        ].join("\n")
      );

      const result = await runBin("howells-check", ["src"], root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.output, /eslint\(max-lines\)/u);
      assert.match(result.output, /601/u);
      assert.doesNotMatch(result.output, /use-owner/u);

      if (presets.at(-1) === "core") {
        const glob = await runBin("howells-check", ["src/**/*.ts"], root);
        assert.equal(glob.status, 0, glob.output);
        assert.match(glob.output, /eslint\(max-lines\)/u);
        const strict = await runBin(
          "howells-check",
          ["--deny-warnings", "src"],
          root
        );
        assert.equal(strict.status, 1, strict.output);
        assert.match(strict.output, /eslint\(max-lines\)/u);
      }
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });
}

test("howells-check reports formatter and linter failures in one run", async () => {
  const root = await makeConsumerFixture({
    // Missing semicolons and unindented body fail oxfmt; the floating promise
    // fails oxlint. Both must appear even though the formatter check fails.
    "src/a.ts":
      "export function f() {\ng()\n}\n\nasync function g() {\nreturn 1\n}\n",
  });

  try {
    const result = await runBin("howells-check", ["src"], root);

    assert.notEqual(result.status, 0);
    assert.match(result.output, /Format issues found/);
    assert.match(result.output, /no-floating-promises/);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("howells-check forwards space-form value flags to Oxlint", async () => {
  const root = await makeConsumerFixture({
    "src/a.ts":
      "export function f() {\n  g();\n}\n\nasync function g() {\n  return 1;\n}\n",
  });

  try {
    // `json` is the value of --format, not a lint target. If it were mistaken
    // for a target, Oxlint would fail resolving a path named "json" and never
    // emit JSON diagnostics.
    const result = await runBin(
      "howells-check",
      ["--format", "json", "src"],
      root
    );

    assert.notEqual(result.status, 0);
    assert.match(result.output, /"diagnostics"/);
    assert.match(result.output, /no-floating-promises/);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

// A commit whose staged files are all generated data that the tools ignore
// resolved to an empty path set, which every binary but `howells-fix` treated
// as a failure. That blocked any regenerate-only commit in a pre-commit hook,
// forcing `--no-verify` and switching off every other check with it.
test("an empty path set succeeds for every binary", async () => {
  const root = await mkdtemp(path.join(fixtureBase, "empty-"));

  await mkdir(path.join(root, "data"), { recursive: true });
  await writeFile(path.join(root, "data", "snapshot.bin"), "not lintable\n");

  try {
    for (const [binName, args] of [
      ["howells-oxfmt", ["--check", "data"]],
      ["howells-oxlint", ["data"]],
      ["howells-check", ["data"]],
      ["howells-fix", ["data"]],
    ]) {
      const result = await runBin(binName, args, root);

      assert.equal(
        result.status,
        0,
        `${binName} failed on an empty path set: ${result.output}`
      );
      assert.match(result.output, /nothing to do/);
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("a path that is not on disk still fails", async () => {
  const root = await mkdtemp(path.join(fixtureBase, "missing-"));

  try {
    for (const [binName, args] of [
      ["howells-oxfmt", ["--check", "no-such-dir"]],
      ["howells-check", ["no-such-dir"]],
      ["howells-fix", ["no-such-dir"]],
    ]) {
      const result = await runBin(binName, args, root);

      assert.notEqual(result.status, 0, `${binName} passed on a missing path`);
      assert.match(result.output, /no such path/);
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

// Oxlint discovers `oxlint.config.ts` and `.mts` on its own, and ignores
// `.cts`, `.js`, `.mjs` and `.cjs`. A project writing one of the latter got no
// preset, no plugins and no rules, and the run stayed quiet and exited 0, so
// nothing said the config had never been read. One consumer repo had 26 such
// files and had been linting on Oxlint's defaults throughout.
async function makeConfigFixture(extension) {
  await mkdir(fixtureBase, { recursive: true });
  const root = await mkdtemp(path.join(fixtureBase, `cfg-${extension}-`));

  await symlink(
    path.join(repoRoot, "node_modules"),
    path.join(root, "node_modules"),
    "dir"
  );
  await writeFile(
    path.join(root, "package.json"),
    JSON.stringify({ type: "module" })
  );
  await writeFile(
    path.join(root, `oxlint.config.${extension}`),
    `import core from ${JSON.stringify(corePresetUrl)};\nexport default core;\n`
  );
  await mkdir(path.join(root, "src"), { recursive: true });
  // `debugger` is reported by the core preset and by nothing in Oxlint's
  // defaults, so its presence is a direct read on whether the config loaded.
  await writeFile(
    path.join(root, "src", "a.ts"),
    "export const f = () => {\n  debugger;\n  return 1;\n};\n"
  );

  return root;
}

test("a config Oxlint cannot discover is still applied", async () => {
  // `.cjs` and `.cts` take the same code path and differ only by which string
  // matches the list. They are not exercised here because a CommonJS file
  // cannot hold the ESM `import` a preset config is written with, so the
  // fixture would fail to load for a reason that has nothing to do with this.
  for (const extension of ["mjs", "js"]) {
    const root = await makeConfigFixture(extension);

    try {
      const result = await runBin("howells-oxlint", ["src"], root);

      assert.match(
        result.output,
        /no-debugger/,
        `oxlint.config.${extension} was not applied: ${result.output}`
      );
      assert.match(
        result.output,
        /Rename it to oxlint\.config\.ts/,
        `oxlint.config.${extension} was applied without warning: ${result.output}`
      );
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  }
});

// The flag pins one config for the whole run, which overrides a nested config
// belonging to a package. Oxlint finds these spellings by itself and handles
// nesting correctly, so they must be left alone.
test("a config Oxlint discovers itself is left alone", async () => {
  for (const extension of ["ts", "mts"]) {
    const root = await makeConfigFixture(extension);

    try {
      const result = await runBin("howells-oxlint", ["src"], root);

      assert.match(result.output, /no-debugger/);
      assert.doesNotMatch(
        result.output,
        /Rename it to oxlint\.config\.ts/,
        `oxlint.config.${extension} was needlessly pinned: ${result.output}`
      );
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  }
});

// A project that depends on this package and never wrote a config is in the
// same state as one whose config never loads: Oxlint's defaults, a quiet run,
// exit 0. Ten such repos were found on one machine on 2026-09-16.
test("no config anywhere is reported", async () => {
  const root = await makeConfigFixture("ts");
  await rm(path.join(root, "oxlint.config.ts"), { force: true });

  try {
    const result = await runBin("howells-oxlint", ["src"], root);

    // Oxlint's own default reports `debugger` as a warning; the preset raises
    // it to an error, so the severity word is the read on which one ran. On
    // GitHub Actions Oxlint switches to its `::warning file=...,title=rule::`
    // format, so the word and the rule name are matched on the same line
    // rather than adjacent.
    assert.match(result.output, /warning[^\n]*eslint\(no-debugger\)/);
    assert.match(
      result.output,
      /No oxlint\.config\.ts found/,
      `a missing config went unreported: ${result.output}`
    );
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("an explicit --config still wins", async () => {
  const root = await makeConfigFixture("mjs");

  try {
    const result = await runBin(
      "howells-oxlint",
      ["--config", "oxlint.config.mjs", "src"],
      root
    );

    assert.match(result.output, /no-debugger/);
    assert.doesNotMatch(result.output, /Rename it to oxlint\.config\.ts/);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("howells-check refuses write flags before touching matching files", async () => {
  const source = "export const copy = new Set([...[1, 2]]);\n";
  const root = await makeConsumerFixture({ "src/copy.ts": source });
  try {
    const result = await runBin(
      "howells-check",
      ["--fix", "src/**/*.ts"],
      root
    );
    assert.equal(result.status, 2, result.output);
    assert.match(result.output, /howells-fix/u);
    assert.equal(
      await readFile(path.join(root, "src/copy.ts"), "utf8"),
      source
    );
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("positional patterns are exempt from missing-path checks", () => {
  assert.equal(isPatternTarget("!src/generated/font.json"), true);
  assert.equal(isPatternTarget("src/**/*.ts"), true);
  assert.equal(isPatternTarget("src/a?.ts"), true);
  assert.equal(isPatternTarget("src/{a,b}.ts"), true);
  assert.equal(isPatternTarget("src"), false);
  assert.equal(isPatternTarget("src/a.ts"), false);
});

test("an exclude reaches Oxlint as the flag it honours", () => {
  // Oxfmt takes `!pattern` as written; Oxlint ignores it silently, so the same
  // argument would mean two different things across one command's two stages.
  assert.deepEqual(oxlintExcludeArgs(["src", "!src/skip.ts"]), [
    "--ignore-pattern",
    "src/skip.ts",
  ]);
  assert.deepEqual(pathTargets(["src", "!src/skip.ts"]), ["src"]);
  assert.deepEqual(partitionOxlintArgs(["--config", "!odd.config.ts", "src"]), {
    options: ["--config", "!odd.config.ts"],
    targets: ["src"],
  });
});

test("an exclude pattern passes, excludes, and still leaves a typo failing", async () => {
  const root = await makeConsumerFixture({
    "src/keep.ts": "export const keep = 1;\n",
    // `debugger` is reported by the core preset and by nothing in Oxlint's
    // defaults, so it reads directly on whether the file was linted.
    "src/skip.ts": "export const f = () => {\n  debugger;\n  return 1;\n};\n",
  });

  try {
    for (const binName of ["howells-check", "howells-oxlint", "howells-fix"]) {
      const excluded = await runBin(binName, ["src", "!src/skip.ts"], root);

      assert.equal(
        excluded.status,
        0,
        `${binName} failed on an exclude pattern: ${excluded.output}`
      );
      // The false failure this replaces: the tools ran clean and the wrapper
      // failed afterwards on its own path check.
      assert.doesNotMatch(excluded.output, /no such path/);
      // The exclude has to reach Oxlint, not just Oxfmt.
      assert.doesNotMatch(excluded.output, /debugger/);
    }

    // Without the exclude the same file is linted, so the assertion above is
    // reading an exclusion rather than a rule that never fires.
    const included = await runBin("howells-check", ["src"], root);
    assert.notEqual(included.status, 0);
    assert.match(included.output, /debugger/);

    // A genuine typo alongside an exclude still fails, and names only the typo.
    const typo = await runBin(
      "howells-check",
      ["src", "!src/skip.ts", "nope.ts"],
      root
    );
    assert.notEqual(typo.status, 0);
    assert.match(typo.output, /no such path\(s\): nope\.ts/);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("strict Vitest assertions are reported for review and never rewritten", async () => {
  const source = `import { describe, expect, it } from "vitest";

describe("lookup", () => {
  it("distinguishes a missing key", () => {
    const entries = new Map([["key", "value"]]);
    expect(entries.has("key")).toBe(true);
    expect(entries.has("missing")).toBe(false);
    expect(entries.get("key")).toBeTruthy();
    expect(entries.get("missing")).toBeFalsy();
  });
});
`;
  const file = "src/lookup.test.mjs";
  const root = await makeConsumerFixture({ [file]: source });

  try {
    for (const [bin, args] of [
      ["howells-check", ["src"]],
      ["howells-fix", [file]],
      ["howells-fix", ["--unsafe", "src"]],
    ]) {
      const result = await runBin(bin, args, root);
      assert.equal(result.status, 1, result.output);
      assert.equal(
        result.output.match(/vitest\(prefer-strict-boolean-matchers\)/gu)
          ?.length,
        2,
        result.output
      );
      assert.doesNotMatch(
        result.output,
        /vitest\(prefer-to-be-(truthy|falsy)\)/u
      );
      assert.equal(await readFile(path.join(root, file), "utf8"), source);
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("the bins apply the preset's ignore patterns without a consumer spread", async () => {
  const skipped = "export const f = () => {\n  debugger;\n  return 1;\n};\n";
  const root = await makeConsumerFixture({
    "src/keep.ts": "export const keep = 1;\n",
    "src/generated/client.ts": skipped,
    "src/.vessel/page.ts": skipped,
    "src/types.generated.ts": skipped,
    "src/dist/out.test.ts": skipped,
  });
  // The fixture's default config is the preset itself. A real consumer extends
  // it, which is the form Oxlint drops the ignores from.
  await writeFile(
    path.join(root, "oxlint.config.ts"),
    `import core from ${JSON.stringify(corePresetUrl)};\nexport default { extends: [core] };\n`
  );

  try {
    // A directory walk, then the files named one by one, relative and
    // absolute, which is how lint-staged passes them.
    const named = [
      "src/generated/client.ts",
      "src/dist/out.test.ts",
      "src/.vessel/page.ts",
    ];
    for (const targets of [
      ["src"],
      ["src/keep.ts", ...named],
      ["src/keep.ts", ...named.map((file) => path.join(root, file))],
    ]) {
      for (const binName of [
        "howells-check",
        "howells-oxlint",
        "howells-fix",
      ]) {
        const result = await runBin(binName, targets, root);
        assert.equal(
          result.status,
          0,
          `${binName} ${targets}: ${result.output}`
        );
        assert.doesNotMatch(result.output, /debugger/);
      }
    }
    // `howells-fix` rewrote nothing it was told to ignore, test file included.
    assert.equal(
      await readFile(path.join(root, "src/dist/out.test.ts"), "utf8"),
      skipped
    );
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("a config that sets ignorePatterns keeps control of the list", async () => {
  const source = "export const f = () => {\n  debugger;\n  return 1;\n};\n";
  const root = await makeConsumerFixture({
    "src/keep.ts": "export const keep = 1;\n",
    // `**/build` is in the preset's list, and this repo's `build` is source.
    "src/build/real.ts": source,
  });

  try {
    await writeFile(
      path.join(root, "oxlint.config.ts"),
      `import core from ${JSON.stringify(corePresetUrl)};\nexport default { extends: [core], ignorePatterns: ["**/coverage/**"] };\n`
    );
    for (const binName of ["howells-check", "howells-oxlint", "howells-fix"]) {
      const result = await runBin(binName, ["src"], root);
      assert.notEqual(result.status, 0, `${binName}: ${result.output}`);
      assert.match(
        result.output,
        /real\.ts[\s\S]*debugger|debugger[\s\S]*real\.ts/
      );
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("howells-fix reports tests when the target is the test directory itself", async () => {
  const source = "export const f = () => {\n  debugger;\n  return 1;\n};\n";
  const root = await makeConsumerFixture({
    "src/__tests__/helper.ts": source,
    "test/setup.ts": source,
  });

  try {
    for (const [target, file] of [
      ["src/__tests__", "helper.ts"],
      ["test", "setup.ts"],
    ]) {
      const result = await runBin("howells-fix", [target], root);
      assert.notEqual(result.status, 0, `${target}: ${result.output}`);
      assert.match(result.output, /debugger/);
      // Reported, not fixed: only the whitespace stage may touch a test.
      assert.match(
        await readFile(path.join(root, target, file), "utf8"),
        /debugger;/
      );
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("a quoted glob target does not fail as a missing path", async () => {
  const root = await makeConsumerFixture({
    "src/keep.ts": "export const keep = 1;\n",
  });

  try {
    const result = await runBin(
      "howells-oxfmt",
      ["--check", "src/**/*.ts"],
      root
    );

    assert.equal(result.status, 0, result.output);
    assert.doesNotMatch(result.output, /no such path/);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("quoted globs lint the matches, respect excludes and never widen an empty selection", async () => {
  const bad = "export function stop() {\n  debugger;\n}\n";
  const root = await makeConsumerFixture({
    "src/route/[id]/index.ts": bad,
    "src/keep.ts": "export const keep = 1;\n",
    "outside.ts": bad,
  });
  try {
    for (const bin of ["howells-check", "howells-oxlint", "howells-fix"]) {
      const match = await runBin(bin, ["src/**/*.{ts,js}"], root);
      assert.equal(match.status, 1, match.output);
      assert.match(match.output, /no-debugger/u);
      assert.doesNotMatch(match.output, /outside\.ts/u);
      for (const targets of [
        ["src/**/*.ts", "!src/route/**"],
        ["missing/**/*.ts"],
      ]) {
        const clean = await runBin(bin, targets, root);
        assert.equal(clean.status, 0, clean.output);
        assert.doesNotMatch(clean.output, /no-debugger/u);
      }
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("a glob keeps lint fixes out of tests, including literal route brackets", async () => {
  const source = "const copy = new Set([...[1, 2]]);\n\nexport { copy };\n";
  const root = await makeConsumerFixture({
    "src/[id]/copy.mjs": source,
    "src/[id]/copy.test.mjs": source,
  });
  try {
    const result = await runBin("howells-fix", ["src/**/*.mjs"], root);
    assert.match(result.output, /copy\.test\.mjs.+no-useless-spread/su);
    assert.equal(
      await readFile(path.join(root, "src/[id]/copy.test.mjs"), "utf8"),
      source
    );
    assert.match(
      await readFile(path.join(root, "src/[id]/copy.mjs"), "utf8"),
      /new Set\(\[1, 2\]\)/u
    );
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("globs and directories both leave ignored files untouched", async () => {
  const source = "export const values = new Set([...[1, 2]]);\n";
  const ignored = [
    "src/ignore-me/copy.ts",
    "src/ignore-me/copy.test.ts",
    "src/generated/copy.ts",
    "src/dist/copy.ts",
  ];
  const root = await makeConsumerFixture({
    ".gitignore": "src/ignore-me/\n",
    "src/plain/copy.ts": source,
    "src/[id]/copy.ts": source,
    ...Object.fromEntries(ignored.map((file) => [file, source])),
  });
  try {
    for (const target of ["src/**/*.ts", "src"]) {
      const list = await runBin(
        "howells-oxlint",
        ["--debug", "files", target],
        root
      );
      assert.equal(list.status, 0, list.output);
      assert.match(list.output, /plain[/\\]copy\.ts/u);
      assert.match(list.output, /\[id\][/\\]copy\.ts/u);
      assert.doesNotMatch(list.output, /ignore-me|generated|dist[/\\]/u);
      const fix = await runBin("howells-fix", [target], root);
      assert.doesNotMatch(fix.output, /ignore-me|generated|dist[/\\]/u);
      for (const file of ignored) {
        assert.equal(
          await readFile(path.join(root, file), "utf8"),
          source,
          file
        );
      }
      for (const file of ["src/plain/copy.ts", "src/[id]/copy.ts"]) {
        assert.equal(
          await readFile(path.join(root, file), "utf8"),
          "export const values = new Set([1, 2]);\n"
        );
        await writeFile(path.join(root, file), source);
      }
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
