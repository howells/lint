# `@howells/lint`

Pinned Oxlint/Oxfmt, Ultracite and React Doctor presets for Howells projects. One package pins every lint tool, and every consumer extends the same small preset matrix.

## Install

Requires Node 24.15.0+ and pnpm. Install only this package; `oxlint`, `oxfmt`, `oxlint-tsgolint`, `ultracite`, `oxlint-plugin-react-doctor` and `@manypkg/cli` are pinned transitively.

```bash
pnpm add -D @howells/lint
```

## Use

`oxlint.config.ts`, extending the closest preset (`core`, `react`, `next` or `playwright`):

```ts
import next from "@howells/lint/oxlint/next";

export default {
  env: next.env,
  extends: [next],
};
```

Oxlint doesn't inherit `env` through `extends`, so name it from the preset you extend.

Core, React, Next and Playwright warn above 600 lines of code in a source or test file. Blank lines and comments don't count. `howells-check` prints the warning and exits 0 if there are no errors. Split a long file where its responsibilities separate.

`oxfmt.config.ts`:

```ts
export { default } from "@howells/lint/oxfmt";
```

Scripts:

```json
{
  "lint": "howells-check .",
  "lint:fix": "howells-fix ."
}
```

Monorepo roots use `turbo run lint && howells-workspace-check`.

## Optional provider checks

The standard presets leave provider choices to each project. To use the Howells choices, including Fieldwork for web research and Motif for images, add `owners` after your preset in each applicable `oxlint.config.ts`.

```ts
import next from "@howells/lint/oxlint/next";
import owners from "@howells/lint/oxlint/owners";

export default {
  env: next.env,
  extends: [next, owners],
};
```

See [Provider checks](./docs/owners.md) for the exact matches, test exemptions and an example using your own SDK.

## Architecture boundaries

Use `turbo boundaries` for package dependencies in a Turborepo, keeping the policies in `turbo.json`.

For a Next.js app with `src/app`, `src/pages`, `src/components`, `src/features`, `src/entities`, `src/lib` and `src/shared`, compose the upstream boundary plugin into `oxlint.config.ts`:

```ts
import { createNextFeatureBoundaryConfig } from "@howells/lint/oxlint/boundaries";
import next from "@howells/lint/oxlint/next";

export default {
  ...createNextFeatureBoundaryConfig(import.meta.dirname),
  env: next.env,
  extends: [next],
};
```

The factory loads `eslint-plugin-boundaries` directly in Oxlint and resolves TypeScript aliases from the app's `tsconfig.json`. Imports can stay in the same layer or go down: app/pages → components → features → entities → lib/shared. Keep the factory's `settings` at the config root; Oxlint does not inherit them through `extends`. When adding your own `rules` or `settings`, merge them with the factory's values. The normal `howells-check` run enforces these checks.

## Reference

These ship with the package:

- [Wiring a consumer repo](./docs/consumer-wiring.md)
- [Exports and presets](./docs/exports.md)
- [GDP authorization proofs](./docs/gdp.md)
- [Migrations](./MIGRATIONS.md)

The [changelog](https://github.com/howells/lint/blob/main/CHANGELOG.md) is on GitHub.

The `howells-lint` agent skill walks an agent through setup:

```bash
npx skills@latest add howells/lint --skill howells-lint --global
```

## Developing

Documentation, specifications and outstanding work live in Linear (howells, HOW).

```sh
pnpm lint
pnpm test
```
