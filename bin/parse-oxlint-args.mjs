// Oxlint flags that consume the following argument when written in space form
// (e.g. `--config oxlint.config.ts`). Without pairing, that value would be
// misread as a lint target. The `--flag=value` form never needs pairing.
const VALUE_FLAGS = new Set([
  "-c",
  "--config",
  "--tsconfig",
  "-f",
  "--format",
  "--ignore-path",
  "--ignore-pattern",
  "--stdin-filepath",
  "--threads",
  "--debug",
  "-A",
  "--allow",
  "-D",
  "--deny",
  "-W",
  "--warn",
  "--max-warnings",
  "--report-unused-disable-directives-severity",
]);

// Split raw CLI args into oxlint options and lint targets, keeping any value
// that belongs to a space-form value flag attached to that flag rather than
// treating it as a target.
export const partitionOxlintArgs = (args, keepOption = () => true) => {
  const options = [];
  const targets = [];

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (!arg.startsWith("-")) {
      targets.push(arg);
      continue;
    }

    const paired = VALUE_FLAGS.has(arg) && index + 1 < args.length;
    if (keepOption(arg)) {
      options.push(arg);
      if (paired) {
        options.push(args[index + 1]);
      }
    }
    if (paired) {
      index += 1;
    }
  }

  return { options, targets };
};

// Oxfmt accepts both excludes (`!**/fixtures/*.js`) and globs (`src/**/*.ts`).
export const GLOB_METACHARACTER_PATTERN = /[*?[\]{}]/u;

export const isPatternTarget = (target) =>
  target.startsWith("!") || GLOB_METACHARACTER_PATTERN.test(target);

export const isOxlintFixFlag = (arg) =>
  ["--fix", "--fix-dangerously", "--fix-suggestions"].includes(arg);

// Oxfmt honours a `!pattern` positional natively. Oxlint does not: measured on
// 1.82.0, it neither errors nor excludes - it lints the file anyway - so the
// same argument would mean two different things across the two stages of one
// command. These translate an exclude into the flag Oxlint does honour, so a
// consumer writes the exclude once and both tools obey it.
export const oxlintExcludeArgs = (targets) =>
  targets
    .filter((target) => target.startsWith("!"))
    .flatMap((target) => ["--ignore-pattern", target.slice(1)]);

export const pathTargets = (targets) =>
  targets.filter((target) => !target.startsWith("!"));
