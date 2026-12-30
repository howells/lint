import { existsSync } from "node:fs";
import path from "node:path";

import {
  GLOB_METACHARACTER_PATTERN,
  oxlintExcludeArgs,
  partitionOxlintArgs,
  pathTargets,
} from "./parse-oxlint-args.mjs";
import { withOxlintConfig } from "./resolve-oxlint-config.mjs";
import { spawnPackageBinCapture } from "./run-package-bin.mjs";
import { isDirectory } from "./target-args.mjs";

// Forward only file selection settings. A second --debug would conflict,
// and neither output modes nor write flags belong in a discovery pass.
const selectsFiles = (arg) =>
  /^(?:-c|--(?:config|disable-nested-config|ignore-path|ignore-pattern|no-ignore))(?:=|$)/u.test(
    arg
  );

// Naming a file directly bypasses Oxlint's VCS ignores. Let Oxlint discover
// the eligible files first, including when selecting tests for howells-fix.
export function discoverOxlintFiles(directories, options) {
  if (!directories.length) {
    return [];
  }
  const result = spawnPackageBinCapture("oxlint", "oxlint", [
    "--debug=files",
    ...partitionOxlintArgs(options, selectsFiles).options,
    ...new Set(directories),
  ]);
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(
      `Oxlint could not list files: ${result.stderr}${result.stdout}`
    );
  }
  return result.stdout
    .split(/\r?\n/u)
    .filter(Boolean)
    .map((file) => path.resolve(file));
}

// Oxlint takes positive paths literally. Keep explicit files such as
// app/[id]/page.tsx intact, and expand globs from their fixed parent directory.
export function resolveOxlintTargets(args) {
  const { options: flags, targets } = partitionOxlintArgs(args);
  const options = withOxlintConfig([...flags, ...oxlintExcludeArgs(targets)]);
  const paths = pathTargets(targets);
  const globs = paths.filter(
    (file) => GLOB_METACHARACTER_PATTERN.test(file) && !existsSync(file)
  );
  if (!globs.length) {
    return { options, paths, targets };
  }

  const roots = globs.map((glob) => {
    const prefix = glob.slice(0, glob.search(GLOB_METACHARACTER_PATTERN));
    return path.resolve(path.dirname(`${prefix}*`));
  });
  const patterns = globs.map((glob) => path.resolve(glob));
  const matches = discoverOxlintFiles(
    roots.filter(isDirectory),
    options
  ).filter((file) =>
    patterns.some((pattern) => path.matchesGlob(file, pattern))
  );
  // An unmatched pattern must stay on the command line. Dropping the last
  // argument would make Oxlint check or fix the whole working directory.
  const selected = paths
    .filter((file) => !globs.includes(file))
    .concat(matches);
  return { options, paths: selected.length ? selected : globs, targets };
}
