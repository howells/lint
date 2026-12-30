# Wiring a consumer repo

1. Install `@howells/lint` as the only direct lint dependency. Don't add `oxlint`, `oxfmt`, `oxlint-tsgolint`, `ultracite`, `oxlint-plugin-react-doctor`, `eslint` or `@manypkg/cli` directly; they're pinned transitively.
2. Set `engines.node` and `packageManager` to the house versions, and add a matching root `.node-version`.
3. Add `oxlint.config.ts` extending the closest preset and naming its `env` (`env: next.env`), and `oxfmt.config.ts` re-exporting `@howells/lint/oxfmt`.
4. Scripts: `"lint": "howells-check ."` and `"lint:fix": "howells-fix ."`. Keep `lint` non-mutating; every write goes in `lint:fix` or `format`. The Oxlint lane has no `lint:strict` - type-aware linting, React Doctor, boundaries and Playwright overlays all belong in the normal check.
5. Monorepo roots only: `"lint": "turbo run lint && howells-workspace-check"` and `"lint:fix": "turbo run lint:fix && howells-workspace-fix"`. Never put workspace lint in an individual package or a single-package app, and call `pnpm lint` rather than `turbo lint`, which bypasses it. Where packages import each other through built output, give the Turbo `lint` task `dependsOn: ["^build"]` as `typecheck` has: type-aware lint resolves sibling types from `dist`, so without it a clean clone reports errors that a machine with stale build output hides.
6. Verify with `pnpm lint`.

## File length and provider checks

Core, React, Next and standalone Playwright warn above 600 lines of code by default, including in tests. A normal `howells-check .` prints the warning without failing on it. Look for local `max-lines` settings, suppressions or `--quiet` if the warning is missing. `--deny-warnings` makes warnings fail the check.

Projects using the [Howells provider list](./owners.md) add `owners` after their base preset in every relevant config. A plain preset leaves provider selection open. In a monorepo, use `extends: [core]` or the equivalent in nested configs. Re-exporting the whole preset there also sets root-only options such as `typeAware`, which Oxlint rejects when run from the root. Avoid pinning `--config` across packages with different policies.

## Vitest and Playwright in one package

Vitest rules match `*.spec.ts` files, including Playwright specs. If a Next.js app keeps its Playwright tests in `e2e/`, use this `oxlint.config.ts` in the app directory.

```ts
import next from "@howells/lint/oxlint/next";
import {
  playwrightJsPlugins,
  playwrightOverride,
} from "@howells/lint/oxlint/playwright";

export default {
  env: next.env,
  extends: [next],
  jsPlugins: playwrightJsPlugins,
  overrides: [playwrightOverride(["e2e/**/*.{ts,tsx}"])],
};
```

`jsPlugins` registers the Playwright plugin. The override applies its rules and turns off Vitest rules only for the matching files. Adjust the glob to match your browser tests. If you already have plugins or overrides, append the new entries to the existing arrays.

In a package dedicated to Playwright, use the default export from `@howells/lint/oxlint/playwright` as the base preset.

## Config discovery

`howells-oxfmt`, `howells-check` and `howells-fix` discover `oxfmt.config.*` upwards from the cwd and fall back to the packaged preset. An explicit `--config` on `howells-oxfmt` always wins; on `howells-check` and `howells-fix` the config flag is reserved for Oxlint.

A pinned config applies to the whole run, so formatting a directory that holds its own configs deeper down would format those packages to the outer settings. The write paths warn and name every config they bypass; run the formatter from the package directory, or name explicit paths, to use their settings.

Type-aware Oxlint is on by default. `options: { typeAware: false }` is a migration exception with a removal path, not a project preference.
