---
name: howells-lint
description: "Put a repo on @howells/lint so the preset actually loads. Use for lint setup or a config named .mjs/.json."
---

# Howells lint

Put a repo on `@howells/lint` so the preset actually loads, and keep it that way. The package is the policy; this skill is the setup and the checks the package cannot make for you.

The package pins [Ultracite](https://www.ultracite.ai) and adds house rules. For a repo that doesn't want those rules, use Ultracite directly (`npx ultracite@latest init`) and stop here.

State at the start that you are using the `howells-lint` skill.

## The trap this exists for

Use `oxlint.config.ts` or `oxlint.config.mts` for automatic discovery of a JavaScript or TypeScript config. A project that depends on `@howells/lint` without loading a preset can pass on Oxlint's defaults.

The wrappers can pass an otherwise ignored spelling such as `oxlint.config.mjs` with `--config` and print a warning. This pins one config for the whole run and defeats nested per-package discovery. Rename it to `oxlint.config.ts`.

## Setup, in order

Before renaming or deleting any lint or format config, search the repo for its filename. Package scripts, `knip.json` and custom runners name config files by path and break silently on a rename. A `biome.json` or `.oxlintrc.<name>.json` may also be a published package export or a file a script reads as data, and must stay.

1. Node 24.15.0 or later, pinned in `.node-version`; pnpm named in `packageManager`.
2. `@howells/lint` is the only direct lint dependency, at the latest published version. Never add `oxlint`, `oxfmt`, `ultracite`, `oxlint-tsgolint` or `oxlint-plugin-react-doctor` directly. Never alias an old version under another name (`"@x/lint-policy": "npm:@howells/lint@0.5.0"`); that is a rule disposal by another route.
3. One `oxlint.config.ts` per package that lints, extending the closest preset:
   - `@howells/lint/oxlint/core` for Node or non-React TypeScript
   - `@howells/lint/oxlint/react` when `react` is a dependency
   - `@howells/lint/oxlint/next` when `next` is a dependency
   - `@howells/lint/oxlint/playwright` as an overlay for E2E specs
   - `@howells/lint/oxlint/three` as well as `core` for Three.js without React

   In a monorepo the root gets `core` for its scripts and each app or package gets its own.

4. `oxfmt.config.ts` that re-exports or spreads `@howells/lint/oxfmt`. Oxfmt has no `extends` key; an object it does not recognise formats to its defaults in silence.
5. Scripts: `"lint": "howells-check ."` and `"lint:fix": "howells-fix ."`. No `--config` in a monorepo package script: it defeats nested discovery.
6. Run `pnpm lint`. Check config discovery warnings and verify a representative rule in each package. A clean run alone cannot prove which preset loaded.

Minimal config:

```ts
import next from "@howells/lint/oxlint/next";

export default {
  env: next.env,
  extends: [next],
};
```

Oxlint doesn't inherit `env` through `extends`, so a config without that line misses browser globals.

For projects that use the Howells provider choices, add `import owners from "@howells/lint/oxlint/owners";` and append `owners` to each applicable preset list, for example `extends: [next, owners]`. Use `extends` in nested packages, since re-exporting a whole preset exposes root-only options. The overlay is optional as of 4.4.0. It suggests Fieldwork or Motif for direct provider imports and URL literals, and exempts tests. Keep SDK implementations free to call their own providers. See [provider checks](https://github.com/howells/lint/blob/main/docs/owners.md) for the full list and custom rules.

The `howells-*` bins pass the preset's ignore list (build output, generated files, lockfiles) to Oxlint themselves. A config that sets `ignorePatterns` owns the whole list instead: spread `ignorePatterns` from `@howells/lint/oxlint/core` into it, and re-include source that lives in a `build/` or `out/` directory with a `!` entry.

## What a consumer may not do

- Switch rules off at config level to shrink a backlog. The preset ships as ultracite ships it; a rule that is wrong for every repo is changed in `@howells/lint` itself, once, so all repos agree. `func-style` is `expression`: arrow functions, so the fix for a declaration backlog is a codemod to arrows, never the reverse.
- Keep a `compat` or `policy` shim that "preserves the previous rule set". That is the same disposal with a longer comment.
- Add a rule entry for a plugin not in scope. `"vitest/foo": "off"` outside an override that names `plugins: ["vitest"]` is discarded without a message.
- Run `howells-oxfmt --write .` from a monorepo root. It formats every file under the root config and ignores the package configs.

## A backlog that appears on first load

Expect tens of thousands of findings in a repo that has never had the preset.

Review `vitest/prefer-strict-boolean-matchers` by hand. Use `toBe(true)` and `toBe(false)` only for booleans. For lookups, check the expected value or the exact missing result. A blanket replacement or a `Boolean(...)` cast can change what the test proves. Run the affected tests.

1. Fix by rule, with a codemod (ts-morph) per rule, one commit and one typecheck-plus-test run per rule. Order by count. Rules whose autofix changes behaviour and must be checked against the test suite: `sort-vars`, `unicorn/no-useless-undefined`, `typescript/consistent-type-definitions`, `unicorn/catch-error-name`, `typescript/no-unnecessary-type-assertion`, `typescript/promise-function-async`, `new-cap`, `vitest/prefer-strict-equal`, `vitest/prefer-called-with`, `vitest/prefer-describe-function-title`, `vitest/prefer-import-in-mock`.
2. `max-lines` warns above 600 lines in source and tests, excluding blank lines and comments. Keep warnings visible. Check script flags such as `--quiet` and local overrides. Split by responsibility, preserve behavior and verify the result. Avoid arbitrary cuts and files that only re-export.
3. Rules that need a human sentence per site burn down as files are touched: `anti-slop/require-safety-comment-for-type-assertion`, `typescript/strict-boolean-expressions`.

## Check a checkout

Run `node scripts/sweep.mjs <repo>` from this skill's directory. It only reads files. It looks up to four directories deep for missing presets, unusual config names and lint flags that can hide warnings or override nested configs. Confirm findings with the actual command in each package.

Edit the existing config and dependency declaration in place. Preserve package-specific settings and referenced files. Update the lockfile with the project's package manager, inspect the diff and run the checks above. The package command `howells-fix` is for source fixes, not setup.
