#!/usr/bin/env node

import { writeSync } from "node:fs";
import process from "node:process";

import { exitFromStages, runStage } from "./empty-target-set.mjs";
import { resolveOxlintTargets } from "./oxlint-targets.mjs";
import { isOxlintFixFlag } from "./parse-oxlint-args.mjs";
import { withOxfmtConfig } from "./resolve-oxfmt-config.mjs";
import { hasStdinFlag, refuseStdin } from "./stdin-mode.mjs";

const args = process.argv.slice(2);

// Both stages need a path on disk: the linter has no stdin mode, and a two-tool
// pass cannot hand one source to two tools. Fail loudly rather than returning
// nothing.
if (hasStdinFlag(args, ["--stdin-filepath", "--stdin"])) {
  refuseStdin("howells-check");
  process.exit(2);
}

if (args.some(isOxlintFixFlag)) {
  writeSync(2, "howells-check is read-only. Use howells-fix to apply fixes.\n");
  process.exit(2);
}

const { options, paths, targets } = resolveOxlintTargets(args);
const resolvedTargets = targets.length > 0 ? targets : ["."];

// Run the formatter check and the linter unconditionally so a single pass
// surfaces every problem, then fail with the first genuine non-zero status. A
// path set that resolves to nothing after ignore rules passes: a check with
// nothing to check has found nothing wrong. See `empty-target-set.mjs`.
const formatStage = runStage(
  "oxfmt",
  "oxfmt",
  withOxfmtConfig(["--check", ...resolvedTargets])
);
const lintStage = runStage("oxlint", "oxlint", [...options, ...paths]);

exitFromStages("howells-check", [formatStage, lintStage], targets);
