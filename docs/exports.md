# What @howells/lint exports

## Oxlint presets

- `@howells/lint/oxlint/core` - Node or non-React TypeScript.
- `/oxlint/react`
- `/oxlint/next`
- `/oxlint/playwright` - an [override for packages using both Vitest and Playwright](./consumer-wiring.md#vitest-and-playwright-in-one-package), or a standalone preset for a dedicated E2E package.
- `/oxlint/owners` - optional [Howells provider checks](./owners.md) for a project that uses those SDKs.
- `/oxlint/boundaries` - the workspace boundary rule alone, for configs that can't extend a standard preset.
- `/oxlint/react-doctor-rules` - the React Doctor rule sets, for composing a config by hand.
- `/oxlint/shadcn` - the shadcn plugin and `componentSourceOverride`.
- `/oxlint/three` - React Doctor's Three.js and WebGL rules, for a project that uses Three.js without React: `extends: [core, three]`. They catch GPU memory that is never freed, work repeated every frame, and shader code GLSL leaves undefined. React and Next include them.
- `/oxlint/gdp` - Ultracite's authorization-proof rules as a standalone export for custom configs; included by core, React, Next and standalone Playwright.

`@howells/lint/oxlint/core` also exports `ignorePatterns`, a `string[]` containing Ultracite's exclusions and generated-file patterns. The `howells-*` bins pass it to Oxlint when the root config has no `ignorePatterns` key, so a consumer config needs no entry for it. A config that sets `ignorePatterns` owns the list and should spread this export into it. Oxlint does not read `ignorePatterns` through `extends`, so a tool that runs Oxlint without the bins (an editor extension, bare `oxlint`) only sees the list if the root config spreads it: `ignorePatterns: [...ignorePatterns]`.

Every Oxlint preset enforces the Howells workspace convention: apps under `apps/*`, shared packages under `packages/*`, packages never import apps, apps never import sibling apps.

## Oxfmt preset

`@howells/lint/oxfmt`, a default-exported config object.

## Binaries

`howells-check` runs Oxfmt `--check` and Oxlint, reports both results and fails if either fails. `howells-fix` runs Oxfmt `--write` then Oxlint `--fix`, limiting test-file fixes to whitespace. Use `howells-oxlint` and `howells-oxfmt` to run each tool separately. The workspace commands are `howells-workspace-check` and `howells-workspace-fix`.

Pass directories, explicit files or quoted file globs to the file commands. For example, `howells-check 'src/**/*.{ts,tsx}' '!src/generated/**'` checks matching files outside the generated directory. The binaries expand file globs for Oxlint and translate `!` exclusions to `--ignore-pattern`. An unmatched glob selects nothing. A missing literal path fails.

Prefer directories for large trees. Quoted file globs require an extra file discovery pass and pass the matched paths as arguments. Shell-expanded files are explicit paths and can bypass Git ignores. Keep globs quoted to let Oxlint apply its ignore rules during discovery.

`howells-check` and `howells-fix` refuse raw Oxlint fix flags. Use `howells-fix` directly to apply fixes. The fixer also rejects `--no-ignore` and variants that disable command-line exclusions, since those exclusions protect tests.

## Preset composition rules

- Core warns on `max-lines` above 600 lines in source and tests, excluding blank lines and comments. React, Next and standalone Playwright inherit it. Three.js projects get it from `[core, three]`. `howells-check` shows warnings and succeeds if there are no errors. `--quiet` hides warnings and `--deny-warnings` makes them fail the run.
- Each app preset exports `env`. Oxlint does not inherit it through `extends`, so a consumer config names it: `env: core.env`. Without it `no-implied-eval` and `no-eval` miss calls through browser globals.
- Core follows Ultracite in turning off, for `.js`, `.jsx`, `.cjs` and `.mjs` files, the type-aware rules that only typed code can pass.
- Core takes `unicorn/no-array-method-this-argument` as Ultracite ships it. A Node `Readable.from(...).map(fn, { concurrency })` call reports, because the rule cannot tell a stream operator's options from an array `thisArg`; that line takes a disable comment with a reason.
- Core enables `howells/no-runtime-dynamic-imports` with `{ allowLocalModules: true }`, inherited by React, Next and standalone Playwright. The plugin default is false. With the option on, `import("./chunk.ts")` is allowed when the specifier is a plain string literal starting `./` or `../` and the call has no second argument. Package names, `node:` builtins, `#` aliases, templates and computed specifiers report. The check is syntactic: it does not read the target file. Test files are exempt. Neither mode offers fixes.
- Core permits callback-to-Promise constructors, inherited by React, Next and standalone Playwright. `promise/avoid-new` is opt-in because `Promise.withResolvers` is unavailable in some supported browsers. Executor-safety and other Promise correctness checks remain enabled; see the [3.10.0 adoption notes](../MIGRATIONS.md).
- Core enables `howells/consistent-type-definitions` with the interface preference, inherited by React, Next and standalone Playwright. It replaces the native rule so explicit module/global augmentation interfaces remain mergeable in type mode. Move an existing preference to the new rule key without changing its value. Implicit-module ambiguity still reports without unsafe fixes; see the [3.10.0 adoption notes](../MIGRATIONS.md).
- Core turns `unicorn/prefer-import-meta-properties` off. Its fix rewrites `fileURLToPath(import.meta.url)` to `import.meta.filename`, which bundlers leave undefined. A Node-only repo can turn it back on.
- Core enables GDP by default, so React, Next and standalone Playwright inherit it. It uses Ultracite's GDP rules and overrides unchanged, with the pinned plugin resolved from this package. Every type assertion except `as const` is rejected outside trusted modules under `proofs/` and branded-ID constructors under `lib/ids.ts`, including in projects without GDP application code. See [GDP usage](./gdp.md).
- The Playwright export turns the Vitest rules off across the lane it governs, because Ultracite scopes them to `*.spec.*` and two of them can't be satisfied by a Playwright spec. The disable only takes effect in an override entry that also names `plugins: ["vitest"]` - Oxlint drops a rule entry whose plugin isn't in scope and reports nothing. `playwrightOverride(files)` carries all three parts; use it rather than assembling one by hand.
- The React and Next presets load the shadcn plugin and enable two of its six rules: `no-arbitrary-values` (warn, with the layout category and lone CSS-variable references allowed) and `require-static-classes` (error). Those two need no project configuration and stay silent without Tailwind. The severity split is deliberate: what survives the arbitrary-value allowances needs a judgement call, so at error it gates every upgrade behind unrelated work.
- The other four shadcn rules (`no-restyle`, `no-inline-styles`, `no-unknown-classes`, `no-raw-colors`) each enforce a policy only a consumer holds. Configure them in the project that owns the design system.
- `componentSourceOverride(files)` stops the call-site rules at the component directory, including `require-static-classes`, which can't read a prop-forwarding wrapper and so is unsatisfiable there.
- The core preset extends Ultracite core, Vitest, GDP and anti-slop, in that order. Anti-slop must stay last: it disables `typescript/consistent-indexed-object-style` and `unicorn/no-immediate-mutation`, which deadlock against `anti-slop/no-known-value-widening`.

### Membership checks

TypeScript files use `typescript/prefer-includes` for membership checks such as `items.indexOf(value) !== -1`. A type guard can still use `items.some(item => item === value)` to narrow a string against a literal tuple. Calling `includes(value)` on that tuple would require narrowing the string first. JavaScript keeps `unicorn/prefer-includes`.

### Vitest assertions

`vitest/prefer-strict-boolean-matchers` reports `toBeTruthy()` and `toBeFalsy()`. Use `toBe(true)` or `toBe(false)` for booleans. For other values, see the [adoption notes](../MIGRATIONS.md) before changing the matcher. The Playwright preset and `playwrightOverride` turn this rule off for their files.

## Opt-in rules a consumer enables itself

- `howells/use-owner` reports packages, hosts and endpoints that bypass a chosen SDK. Choose [the Howells list or your own](./owners.md).
- `howells/no-raw-jsx-elements` bans lowercase JSX host elements so markup renders only design-system components. No preset enables it; a consumer adds it with an `allow` list, and a Next root shell needs `html` and `body`.
- `howells/no-raw-type-utilities` bans Tailwind typographic utilities outside the project's own `allow` list of type tokens. Colour, alignment and wrapping aren't governed by default; add them to `match` to police them.
- `howells/no-raw-motion-namespace` bans the full animation namespace so components render the lazy primitives instead. `namespace`, `replacement` and `allowIn` are all options; `allowIn` exempts the module that owns the namespace.
- `howells/no-avoidable-arbitrary-spacing` reports an arbitrary spacing value that lands on a clean step of the scale, because it has an exact standard equivalent. `utilities` names the governed family, `step` the rem step, `allowHalfSteps` whether a half step counts as clean.
- `howells/design-token-alpha` pins a utility that mirrors a design token inline to that token's alpha. `tokens` is a list of `{ utility, alpha }` pins; with none the rule is inert. `requireAlphaSuffix` also reports a bare token carrying no alpha.
- `howells/transition-after-focus-helper` reports an unprefixed transition literal written before a helper that emits its own transition value in the same merge call. `mergeFunctions` defaults to `["cn"]`, `helpers` is required, `conflictPrefix` defaults to `transition`.
- `howells/no-deep-package-imports` keeps consumers on a package's published shim. `prefixes` is a list of `{ prefix, depth, allow }`; a subpath the target package declares literally in its own `exports` map is never reported, so `allow` is only for a package the lint run cannot resolve.
- `howells/no-out-of-bounds-package-imports` confines a dependency namespace to the directory that owns it. `packages` takes exact names or `*`-suffixed prefixes, `within` the owning directories; with either list empty the rule is inert.
- `howells/no-raw-colour-in-class-strings` bans a raw colour value inside a bracketed arbitrary class value, because it cannot answer a mode switch or be retuned centrally. `functions` names the merge helpers whose arguments are class strings, `allowFunctions` the CSS functions permitted inside the brackets (default `["var"]`), `allowIn` the paths exempt from it.
- The `howells` plugin is already loaded by every preset through `jsPlugins`, so a consumer only adds the rule entry. That holds for `shadcn` too, which extends no other preset: a config extending a preset that lacked the entry was refused with "Plugin 'howells' not found" and linted nothing at all.
- The four shadcn design-system rules are the other opt-in set. The plugin is loaded by the React and Next presets, so a consumer on either only adds the rule entry. A repo whose components resolve through a workspace alias also needs `settings.shadcn.ui` in its own root config: Oxlint reads `settings` from the root config only and doesn't merge it through `extends`.
