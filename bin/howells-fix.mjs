#!/usr/bin/env node

import { writeSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { testFileGlobs } from "../oxlint/test-files.mjs";
import { exitFromStages, runStage } from "./empty-target-set.mjs";
import {
  discoverOxlintFiles,
  resolveOxlintTargets,
} from "./oxlint-targets.mjs";
import { isOxlintFixFlag, oxlintExcludeArgs } from "./parse-oxlint-args.mjs";
import {
  warnOnShadowedOxfmtConfigs,
  withOxfmtConfig,
} from "./resolve-oxfmt-config.mjs";
import { presetIgnoreArgs } from "./resolve-oxlint-config.mjs";
import { hasStdinFlag, refuseStdin } from "./stdin-mode.mjs";
import { isDirectory } from "./target-args.mjs";

// A lint autofix is never applied to a test file. Oxlint calls a fix safe when
// it preserves the behaviour of the code it rewrites, but in a test the code is
// the assertion, so "same behaviour" is the wrong test: 3.3.4 had to turn
// `vitest/prefer-to-be-truthy` and `vitest/prefer-to-be-falsy` off outright
// because their safe fix turned `toBe(true)` into `toBeTruthy()` and loosened
// exact boolean assertions in pre-commit hooks.
//
// That was one rule pair caught after the fact. The property that made it
// dangerous belongs to the file, not the rule: every consumer runs `howells-fix`
// from a pre-commit hook, so any fix landing in a test file lands unreviewed.
// So the whole class is excluded here rather than rule by rule in the preset.
// Test files are still linted - a later stage reports on them - and oxfmt
// still formats them, because formatting moves whitespace and cannot change
// what an assertion asserts. For the same reason, rules whose fixes are
// whitespace alone (`oxlint/test-whitespace.mjs`) are fixed in test files.
const isTestFile = (target) =>
  testFileGlobs.some((glob) => path.matchesGlob(path.resolve(target), glob));
const TEST_WHITESPACE_CONFIG = fileURLToPath(
  new URL("../oxlint/test-whitespace.mjs", import.meta.url)
);

// The report-only stage needs the test files named explicitly, because there is
// no inverse of `--ignore-pattern` to say "these and nothing else".
const testFileTargets = (paths, options) => {
  const directories = paths.filter(isDirectory);
  const files = paths.filter((file) => !isDirectory(file));
  return [
    ...new Set([...files, ...discoverOxlintFiles(directories, options)]),
  ].filter(isTestFile);
};

const args = process.argv.slice(2);

// Both stages need a path on disk: the linter has no stdin mode, and a two-tool
// pass cannot hand one source to two tools. Fail loudly rather than returning
// nothing.
if (hasStdinFlag(args, ["--stdin-filepath", "--stdin"])) {
  refuseStdin("howells-fix");
  process.exit(2);
}

// Raw fix flags would reach the report-only stage. Disabling CLI ignores
// would make Oxlint disregard the test exclusions in the first stage.
const unsafeFlag = args.find(
  (arg) =>
    isOxlintFixFlag(arg) ||
    arg === "--no-ignore" ||
    (arg.startsWith("--no-ignore=") &&
      arg
        .slice("--no-ignore=".length)
        .split(",")
        .some((kind) => kind === "all" || kind === "cli"))
);
if (unsafeFlag) {
  writeSync(
    2,
    `howells-fix: remove ${unsafeFlag} to keep lint fixes out of test files.\n`
  );
  process.exit(2);
}

const useDangerousFixes = args.includes("--unsafe");
const filteredArgs = args.filter((arg) => arg !== "--unsafe");
const { options, paths, targets } = resolveOxlintTargets(filteredArgs);
const resolvedTargets = targets.length > 0 ? targets : ["."];
const testTargets = testFileTargets(paths.length ? paths : ["."], options);

warnOnShadowedOxfmtConfigs(resolvedTargets);

// Format first so the linter fixes clean input, but run both stages and report
// the first genuine failure rather than stopping after the formatter.
const formatStage = runStage(
  "oxfmt",
  "oxfmt",
  withOxfmtConfig(["--write", ...resolvedTargets])
);
const lintFixStage = runStage("oxlint", "oxlint", [
  useDangerousFixes ? "--fix-dangerously" : "--fix",
  ...testFileGlobs.flatMap((glob) => ["--ignore-pattern", glob]),
  ...options,
  ...paths,
]);
const stages = [formatStage, lintFixStage];

if (testTargets.length > 0) {
  // Whitespace-only fixes, under a config that enables nothing else.
  stages.push(
    runStage("oxlint", "oxlint", [
      "--config",
      TEST_WHITESPACE_CONFIG,
      "--fix",
      ...presetIgnoreArgs(options),
      ...oxlintExcludeArgs(resolvedTargets),
      ...testTargets,
    ])
  );
  stages.push(runStage("oxlint", "oxlint", [...options, ...testTargets]));
}

exitFromStages("howells-fix", stages, targets);
