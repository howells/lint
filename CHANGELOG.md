# Changelog

## 4.5.0 - 2026-12-30

### Changed

- Vitest now reports `toBeTruthy()` and `toBeFalsy()` as errors. Check what the test should prove before choosing a matcher. Use `toBe(true)` or `toBe(false)` for booleans and check the actual value or missing result for lookups. The fixer leaves these assertions for review. See the [migration notes](./MIGRATIONS.md).
- Update Ultracite to 8.4.3, Oxlint to 1.100.0, Oxfmt to 0.85.0 and oxc-parser to 0.165.1.

### Fixed

- Preserve TypeScript guards that compare a string with members of a literal tuple using `some()`. The type-aware rule still checks membership tests written with `indexOf()`. JavaScript keeps the Unicorn rule.
- The companion setup skill checks which config the tools will load without running or rewriting project configs.

## 4.4.0 - 2026-12-30

### Changed

- Core, React, Next and standalone Playwright warn above 600 lines of code in source and tests. Blank lines and comments still don't count. A warning alone lets `howells-check` succeed.
- Provider checks are opt-in. To keep the 4.3.x choices, add `@howells/lint/oxlint/owners` after the existing preset in each applicable config. The list now includes remove.bg and OpenRouter's image endpoint. See [provider checks](./docs/owners.md) for examples and custom lists.

### Fixed

- `howells/use-owner` leaves chat, image model lookups and templates with an uncertain host or endpoint alone.
- Quoted file globs select matching files in Oxlint as well as Oxfmt. File discovery respects ignores when expanding globs and selecting tests for the fixer.
- `howells-check` and `howells-fix` reject raw fix flags that could write during a read-only pass. The fixer also rejects flags that bypass its test-file exclusions. See [migration notes](./MIGRATIONS.md).

## 4.3.1 - 2026-12-29

### Fixed

- `howells/use-owner` also reports `@mastra/tavily`, `@mastra/perplexity` and `parallel-web`, which reach the same providers as Fieldwork, and `@ai-sdk/fal`, which reaches fal.

## 4.3.0 - 2026-12-29

### Added

- `howells/use-owner`, at `error` in core and so in React, Next and Playwright. It reports a package or API host that goes around the one owner agreed for a job: Exa, Firecrawl, Tavily and the other search, read and parse providers belong to `@howells/fieldwork-sdk`, and fal belongs to `@howells/motif-sdk`. It also reports the retired `@howells/ai`, `@howells/mastra`, `@howells/neon/mastra`, `@howells/envelope` and `@howells/stacksheet`. The list is `oxlint/owned-jobs.mjs`. Test files are exempt. Where the owner lacks something a project needs, add it to the owner; until then, disable the line with a reason.

## 4.2.0 - 2026-12-26

### Added

- `@howells/lint/oxlint/three`: React Doctor's 45 Three.js and WebGL rules for projects without React. Extend it after core. They were only reachable through the React preset. On its first project it found six shader calls to `smoothstep` with the edges reversed, which GLSL leaves undefined.

## 4.1.0 - 2026-12-26

### Added

- `max-lines` is back in core at `error`: 600 lines, not counting blank lines and comments, in source and test files. 4.0.0 removed it along with the two function-length limits to match Ultracite, which left consumers with nothing that stops a file growing. The function limits stay off; `complexity` covers a function that is hard to follow.
- Core, React, Next and Playwright export `env`. Oxlint does not inherit it through `extends`, so a consumer config names it: `env: next.env`. Ultracite recommends the same for its own presets.

### Changed

- Ultracite 8.4.2, Oxlint 1.99.0, Oxfmt 0.84.0, `oxlint-tsgolint` 7.1.2000 (type-aware rules on TypeScript 7.1), `oxlint-plugin-react-doctor` 0.9.23, `oxc-parser` 0.164.0, `oxc-resolver` 11.25.1 and `globals` 17.15.1. The vendored `eslint-plugin-playwright` moves to 2.12.3 and `eslint-plugin-boundaries` to 7.4.5.
- Consumers inherit Ultracite's changes as it ships them. Off: `sort-keys`, `no-negated-condition` (its Unicorn twin stays), `react/function-component-definition`, `vitest/prefer-importing-vitest-globals`, and the type-aware rules that untyped code cannot pass, in JavaScript files only. On or stricter: `preserve-caught-error` reports a `catch` with no parameter that throws a new error, and three more JSDoc rules. Unused names starting with an underscore are allowed.

### Removed

- The Next preset's own `react/function-component-definition` setting, now that Ultracite leaves the rule off.

## 4.0.1 - 2026-11-22

### Fixed

- A switch over a closed union that returns from every case lints clean. `typescript/switch-exhaustiveness-check` rejects a `default` there, and Ultracite's `typescript/consistent-return`, which reads control flow without types, then reported the function for a path past the switch. Core turns `typescript/consistent-return` off; TypeScript still rejects a missed path against an annotated return type. Delete `consistent-return` disable comments added for these switches.

## 4.0.0 - 2026-11-13

A breaking release: it deletes rules, exports and a bin so the package sits closer to Ultracite. `MIGRATIONS.md` lists what a consumer changes.

### Fixed

- `howells-check`, `howells-fix` and `howells-oxlint` pass the preset's ignore patterns to Oxlint. Oxlint drops `ignorePatterns` that arrive through `extends`, so a consumer that had not spread the list into its own config was linting, and `howells-fix` was rewriting, build output and generated files. A config that sets `ignorePatterns` itself keeps control: the bins pass nothing over it, so a repo whose `build/` or `out/` directory is source can still lint it. The spread is otherwise only needed for tools that run Oxlint without the bins.

### Removed

- The patched tsgolint build. Type-aware rules run on the stock `oxlint-tsgolint` 7.0.2005 binary again, as they did up to 3.9.1, and the package drops from 136 MB to under 1 MB. `typescript/strict-void-return` stays at `error`; it reports `promisify(execFile)` on the stock engine, which takes a disable comment with a reason. See `docs/adr/0006` and `MIGRATIONS.md`. Releases no longer need a Go toolchain: `release.yml` runs lint and the full test suite, then publishes.
- `howells/no-array-method-this-argument`. Core takes Ultracite's `unicorn/no-array-method-this-argument` again. The replacement existed to exempt `Readable.from(...).map(fn, { concurrency })`, which two files across the consumer repos use; those lines take a disable comment.
- `howells/prefer-supported-import-meta-properties`. `unicorn/prefer-import-meta-properties` stays off, so nothing enforces a module-path style. Remove any config entry or disable comment that names the deleted rule.
- The `howells-ultracite` bin. It forwarded to the Ultracite CLI, which this package only uses as a source of presets; no consumer repo called it.

- `disabledReactDoctorRules`. It switched off every React Doctor rule at once. A package with no React extends `core`; a package with React takes the rules.
- `boundarySettings`, an empty object.
- The `@howells/lint/oxlint/neon` preset and the `@howells/neon` dependency. No consumer extended it.
- Core's size limits: `max-lines` (600), `max-lines-per-function` (120) and `max-statements` (45). Ultracite leaves all three off.

### Changed

- `complexity` is at `error` with Oxlint's default threshold of 20, as Ultracite ships it. It was a warning at 15, and off in test files. Core, React and Next carry no warnings now except `shadcn/no-arbitrary-values`; the Playwright preset keeps the warnings its plugin recommends.
- `boundaryJsPlugins` is renamed `howellsJsPlugins`. It carries the `howells` policy plugin, not the boundaries plugin.
- `howells/no-runtime-dynamic-imports` with `allowLocalModules` allows any `import()` whose specifier is a plain `./` or `../` string literal. It no longer reads the target file or walks its dependency graph, so a missing file, an extensionless path, a relative path into another package and a cycle made of dynamic imports stop reporting. The 768-line module-graph analyser behind that proof is deleted.
- One definition of a test file. Core's four test-file overrides, each on its own glob list, are one override on Ultracite's Vitest globs plus `vitest.setup.*` and `test/setup.*`. The exact-boolean and dynamic-import exemptions now reach `.mts`, `.cts`, `.mjs` and `.cjs` test files and the setup files. `howells-fix` treats `__tests__/` files, type tests (`*.test-d.*`) and setup files as tests: it formats them and reports lint findings without fixing them.

## 3.10.2 - 2026-11-05

### Fixed

- `howells-fix` applies `anti-slop/require-readable-spacing` in test files. Its fixes are blank lines only, which cannot change an assertion, so they join formatting as the changes made to tests; every other fix stays report-only there. Without this, the new rule's findings in tests could only be fixed by hand.

## 3.10.1 - 2026-11-05

### Fixed

- Take `@boundaries/elements` 3.3.1 and pin `handlebars` to 4.7.10, which fixes three JavaScript-injection advisories (two critical) in 4.7.9.

### Changed

- Oxlint 1.91.0, Oxfmt 0.76.0, Ultracite 8.1.1, `oxlint-plugin-react-doctor` 0.9.22, `oxc-parser` 0.157.0 and `globals` 17.14.0. Ultracite 8.1 adds `anti-slop/require-readable-spacing` (blank lines around declarations, multi-line bindings, blocks and control statements); consumers inherit it as Ultracite ships it, so expect new findings on first run. `lint:fix` applies them.
- The bundled type-aware backend is tsgolint 7.0.2005 (Oxlint 1.91 requires at least that), still built with the `strict-void-return` correction. Its Go modules move to `golang.org/x/sys` 0.49.0, `x/text` 0.43.0, `x/sync` 0.24.0 and `regexp2` 2.8.4, with licenses and executable hashes updated in the manifest.
- Vendored rules refreshed: `eslint-plugin-boundaries` 7.4.1, `eslint-plugin-playwright` 2.12.2 and `@shadcn/lint` 0.2.5. The boundaries runtime now takes `@boundaries/config` and `@boundaries/policies` and no longer needs direct `handlebars` or `micromatch` dependencies; `handlebars` stays at 4.7.10 through `@boundaries/elements`.
- The six native tsgolint binaries are built locally and attached to the GitHub release, and publishing that release triggers `release.yml`, which checks each binary against its committed hash before packing. The release build no longer runs the upstream tsgolint and typescript-go Go test suites. `pnpm native:build` resolves a symlinked work directory, so `/tmp` and `mktemp` paths work on macOS.

## 3.10.0 - 2026-11-05

### Removed

- `howells-ratchet`, its `lint:ratchet` and `lint:rebaseline` wiring, `docs/lint-ratchet.md` and the `prepush` script. The finding-count gate is gone from the package; consumers delete their `lint:ratchet`, `lint:rebaseline` and `lint-baseline.json` and run `lint` as is. The pre-push hook that ran `prepush` is also removed, and the release workflow no longer runs it before packing.

### Fixed

- Replace native `unicorn/no-array-method-this-argument` centrally with `howells/no-array-method-this-argument`. The native matcher and library exclusions remain; only directly proven Node `Readable.from(...)` operator receivers permit their options argument. Lexical import identity rejects shadows, type-only/foreign imports, and detected constructor/prototype mutation or escape. Ordinary and unknown receivers still report. Neither fixes nor suggestions are offered; the native rule remains available for explicit opt-in.
- Add `allowLocalModules` to `howells/no-runtime-dynamic-imports`, defaulting to false, and enable it in core and inherited presets. Fixed relative string literals may defer existing same-package JavaScript/TypeScript modules with a statically traced, acyclic runtime graph. Trace actual static package and canonical CommonJS dependencies across Node/browser import/require profiles, including conditional exports and browser aliases; no arbitrary external packages are opaque leaves. Type-only edges are erased and fixed JSON/CSS assets and ordinary builtins can be leaves. Loader aliases/escapes, created loaders, computed dependency arguments and other unproved loading retain the finding. URL and real ownership checks preserve package/workspace boundaries and cycles; the initial import still rejects bare packages, templates, escaped/encoded paths, redirects and extension searching. Existing boundary rules remain enabled, with the graph check covering native dynamic-cycle/self-import omissions. Context-local caches avoid stale source/manifest proofs. No tool pins change. These applicability corrections do not certify consumer cleanup or approve publication.
- Replace native declaration-style checking with `howells/consistent-type-definitions`, retaining its interface default and type preference while preserving explicit module/global augmentation interfaces. Ordinary declarations still report and fix. Ambiguous implicit modules and rewrites that would discard comments remain reported without unsafe fixes; migration notes explain the new preference key and compiler-context limit.
- Replace native `unicorn/prefer-import-meta-properties` with `howells/prefer-supported-import-meta-properties` in core and its inherited presets. It prefers a native filename or dirname only where an enclosing branch establishes that property, preserves unknown-context and absent-property portable resolution, and retains URL-directory trailing separators. Binding, direct/destructuring/loop mutation and execution-block initialization checks keep fixes within the established contract; hoisted calls and mutually exclusive cases retain their original failures. Possible outer aliases and unknown computed global writes invalidate mutation proofs. Portable real-binary tests cover all four presets, guarded fixes, independent anti-slop behavior, exact directory strings and native hosts with either or both path properties absent. Tool and dependency versions are unchanged.

### Changed

- Permit `new Promise` callback bridges across all four presets by making `promise/avoid-new` opt-in. Browser event, timer and message APIs need these bridges in supported browsers without `Promise.withResolvers`. Executor-safety and other Promise correctness checks remain enabled; real-binary fixtures verify valid bridges, rejected async executors and rejected executor return values.
- Make `react-doctor/no-layout-property-animation` opt-in in the shared React preset, inherited by Next. Some expanding elements need to move adjacent content throughout an animation. A transform alone leaves that content in place. The blanket rule no longer gates any layout animation by default, including numeric dimensions and positional offsets; this is a policy change, not an intrinsic-size exemption or a claim about runtime performance. The plugin and exported rule sets remain available for explicit audits. Other performance checks stay enabled, with real-file tests covering both presets, the Playwright overlay and explicit opt-in.

## 3.9.1 - 2026-10-31

### Changed

- Retire `anti-slop/no-shape-in-symbol-names` in the shared core policy, inherited by React, Next and standalone Playwright. Its substring ban rejects canonical schema identifiers, geometry terms and imported contract names. Other anti-slop rules remain enabled. Real-file regression tests cover all four presets and prove that input-boundary checks still report.

## 3.9.0 - 2026-10-18

### Added

- `howells/require-disable-reason`, on at `error` in core and inherited by every preset. An `oxlint-disable` or `eslint-disable` comment of any form must say why after `--`. Every bare disable comment in a consumer reports on first run; see `MIGRATIONS.md`. This entry was added retrospectively: 3.9.0 shipped without one.

## 3.8.0 - 2026-10-17

### Fixed

- Reconcile switch rules following [xo's configuration](https://github.com/xojs/eslint-config-xo-typescript/blob/main/index.js): disable `default-case` and configure `typescript/switch-exhaustiveness-check` with `allowDefaultCaseForExhaustiveSwitch: false` and `requireDefaultForNonUnion: true`. Exhaustive unions need no default, redundant defaults report, and switches over open types still need a default. `unicorn/no-useless-switch-case` stays enabled. Binary fixtures remove each option independently to prove that Oxlint 1.86.0 honours both.
- Disable `typescript/no-unsafe-assignment`, `typescript/no-unsafe-argument` and `typescript/no-unsafe-member-access` only in test and test setup files. Vitest deliberately returns `any` from asymmetric matchers, as confirmed by [the revert of its stricter return type](https://github.com/vitest-dev/vitest/pull/8129). Production keeps all three checks; tests keep `no-unsafe-call` and `no-unsafe-return`.
- Configure `class-methods-use-this` with [Oxlint's upstream options](https://github.com/oxc-project/oxc/blob/oxlint_v1.86.0/crates/oxc_linter/src/rules/eslint/class_methods_use_this.rs) `ignoreOverrideMethods: true` and `ignoreClassesWithImplements: "all"`. Interface implementations and override methods pass; ordinary methods without `this` still report. Fixtures remove each option independently, including a private method in an implementing class.
- Allow variable assertion messages with `vitest/valid-expect`'s documented `maxArgs: 2` option. Oxlint 1.86.0 already accepts literal strings and template literals through [oxc#18975](https://github.com/oxc-project/oxc/pull/18975); a variable message still reports with the default settings. Missing arguments, three arguments and missing matcher calls still report.

### Added

- Typed `ignorePatterns` export from `@howells/lint/oxlint/core`, preserving Ultracite's existing exclusions including `**/*.generated.*` and adding explicit `**/generated/**` coverage. Oxlint 1.86.0 does not inherit these patterns through `extends`: consumers must spread the export into their root config, as shown in `MIGRATIONS.md`. Fixtures verify directory walks and explicit file targets, preserving consumer exclusions and findings in ordinary source.

## 3.7.0 - 2026-10-13

### Added

- `createNextFeatureBoundaryConfig(rootPath)` from `@howells/lint/oxlint/boundaries`, enforcing Next.js source-layer direction with upstream `eslint-plugin-boundaries` 7.2.0 directly in Oxlint. TypeScript aliases use `eslint-import-resolver-oxc` 0.15.0. Both runtimes are vendored with their licenses to avoid installing an unused ESLint peer; packed-install tests verify enforcement and the dependency graph.

## 3.6.0 - 2026-10-13

### Added

- `@howells/lint/oxlint/gdp`, exposing Ultracite's GDP authorization-proof rules and trusted-module overrides. Core enables GDP by default, so React, Next and standalone Playwright inherit it. Ultracite's strict mode rejects every type assertion except `as const` outside `proofs/` and `lib/ids.ts`, even in projects without GDP application code; see `MIGRATIONS.md`. The `@gdp-ts/core` lint plugin is pinned to 0.1.0 and resolved inside this package, so consumers do not need a direct plugin dependency. Applications using the proof library install it as a runtime dependency.

### Changed

- Upgrade Ultracite from 7.12.0 to 8.0.0, with its Oxlint/Oxfmt toolchain pinned to Oxlint 1.86.0, Oxfmt 0.71.0, oxlint-tsgolint 7.0.2004 and oxlint-plugin-react-doctor 0.9.16. The shared core preset already enables type-aware linting, so consumers need no configuration migration.
- The README is a short public guide to installing and wiring the package, linking the reference docs that ship with it. Project documentation moved to Linear.

## 3.5.3 - 2026-09-30

### Fixed

- `shadcn/no-raw-colors` no longer reports a type role the project declares in its own `@theme`. With `--text-caption: 0.75rem` declared, `className="text-caption"` was reported as `"text-caption" is not a declared theme color`, because the rule classified `text-<name>` with the stock `cn` grammar, where anything that is not a t-shirt size is a text colour, and never looked at the theme's `--text-*` namespace. Reproduced in one app: 95 errors, every one on a named type role (`text-caption`, `text-paragraph`, `text-heading` and the rest). A name that is declared nowhere still reports, as does `text-pink-500` and `bg-caption`.
- The fix is upstream's: the vendored `@shadcn/lint` moves from 0.1.0 to 0.2.0, whose `no-raw-colors` asks the theme which namespace declares the name before calling it a colour. No local patch; the copy is refreshed as `docs/internals.md` describes. Covered by a test that lints a declared type role, an undeclared `text-heading`, `text-pink-500` and `bg-caption`, and fails on 0.1.0.

## 3.5.2 - 2026-09-24

### Changed

- Dependency refresh: Oxlint 1.85.0, Oxfmt 0.70.0, oxc-parser 0.151.0, Ultracite 7.12.0, oxlint-tsgolint 7.0.2002, oxlint-plugin-react-doctor 0.9.14 and cn 0.4.0.
- The core preset turns `no-bitwise` off. The rule guards against `&` or `|` typed for `&&` or `||`, and TypeScript already rejects that as TS2447, so on this preset it only ever reported code that means its operators: FNV-1a hashes and TypeScript flag masks. Six repos suppressed it, by config or inline. Nothing to migrate: an existing `no-bitwise` disable becomes inert, and unused disable directives aren't reported. Covered by a test that lints an FNV-1a fixture clean.

## 3.5.1 — 2026-09-19

### Fixed

- `howells-ratchet` resolves each unit's Oxfmt and Oxlint config from that unit's own directory. `measureFormatting` resolved the Oxfmt config from the process working directory instead, so in a monorepo every package was measured against whatever config sat at the repo root - or, in a repo with no root config, against the packaged preset - and a pinned `--config` applies to the whole run and beats the nested config the package's own lint would have discovered. Reported from the rollout against one repo, where 9 of its 10 units failed `--migrate` on 874 files that `howells-check` passes inside those packages: each package config there is `{ extends: [howells] }`, and `packages/foundation` adds an `ignore` list for two drizzle-generated files, none of which the pinned preset carries.
- The error runs in both directions, so neither "phantom failures" nor "a false pass" describes it on its own: whichever of the two configs is stricter wins, and it is the wrong one either way. Measured both - one repo fails on files its packages format correctly, while a fixture whose root sets a wider `printWidth` than the package passes a file the package rejects. The contract is now the one the gate is meant to enforce: each unit measures exactly what `howells-check` run inside that package measures, confirmed against that repo's `packages/mastra` with that unit's own target list.
- Covered by three tests, each confirmed to fail with the guard broken: an end-to-end Oxfmt pair (a package whose config sets a narrower width fails on a file the root's width allows, and the same file passes once that config is removed), a module-level pair on `measureFormatting` contributed by ratchet-d, who found the bug, and an Oxlint-side test pinning the same property for finding counts. The Oxlint path already passed the unit's directory and needed no change; its test uses `no-console` against `eqeqeq` rather than `no-debugger`, which Oxlint enables by default and so cannot tell two configs apart.

## 3.5.0 — 2026-09-19

### Added

- `howells-ratchet`, the lint ratchet as a binary. A gate that lets each rule's finding count fall but never rise against a committed `lint-baseline.json` existed as a hand-copied script in 26 repos in diverging variants, with the same bugs fixed repo by repo; consumers replace theirs with `"lint:ratchet": "howells-ratchet"` and `"lint:rebaseline": "howells-ratchet --write"`. Units and their targets come from each package's own `lint` script - the `howells-check` segment, `!`-prefixed excludes honoured - with the repo root as a unit when it names any, and each unit is measured from its own directory so both tools resolve the config and tsconfig that package's own lint run resolves. `--migrate` converts any of the three legacy shapes (`{unit: {rule: n}}`, a flat `{rule: n}`, and `{rules, unformatted}`) and deletes the old file; `--json` prints machine-readable output; `--root` measures a repo other than the cwd's. Measured read-only against three consumer repos, the totals are identical to what their own scripts report today: 95 across 18 units in one, 1393 in another and 38295 across 39 units in the largest, unit for unit. `docs/lint-ratchet.md` is the reference.
- The ratchet makes four failures of the copied variants impossible. Finding no unit, or a unit reaching no files when it has targets, is a failure rather than a pass printed over nothing - one variant read the root's targets from a script name that had since been renamed, found nothing and went green, and a `lint` script that runs the ratchet itself is now refused by name. The Oxlint report is read from the resolved executable spawned directly, never through a package manager, and parsed from the first brace, so an engine warning on stdout ahead of the JSON cannot invalidate the measurement. A write is always a full measurement of every unit, because a partial scan written as a whole baseline erases the units it did not visit. And `--write` refuses when any count rose, naming each one, unless `--allow-rise` is given, which a repo needs once when a newly enabled rule is the reason; falls and removed rules always write.
- Every diagnostic counts, whatever its severity, where one family of variants counted only errors. `pnpm lint` runs Oxlint with `--deny-warnings`, so a warning fails it, and a baseline omitting warnings is weaker than the lint it stands in for. A structural migration therefore says how far today's measurement exceeds the numbers it carried across, and names the counts, rather than absorbing the difference: on the largest repo that is 706 warnings against a baseline of 38295.
- Formatting stays a hard check inside the ratchet rather than a ratcheted count: `howells-oxfmt --check` over each unit's targets must pass. It is kept in the gate so a repo whose `prepush` calls `lint:ratchet` rather than `lint` does not quietly lose it. A repo moving onto a preset that enables a new formatter option can ratchet the count instead with `--write --unformatted`, which adds an `unformatted` map to the baseline and keeps it.
- 37 tests over fixture workspaces cover single-unit and monorepo measurement, an `!exclude`, the zero-unit and zero-file failures, a rise blocked, a fall passing and prompting a rebaseline, `--write` refusing a rise, `--allow-rise`, each legacy shape migrating to identical counts, and stdout noise ahead of the report. Each of the 14 guards was broken on purpose and its test confirmed to fail.

### Changed

- `spawnPackageBinCapture` takes an optional working directory, so a caller measuring a workspace can run a tool from the package being measured.

## 3.4.2 — 2026-09-19

### Fixed

- `howells-oxfmt --stdin-filepath=<path>` returns the formatted source again. Every wrapper ran its tool through `spawnPackageBinCapture`, which captures stdio so it can tell an empty path set apart from a real failure, and a captured child inherits no stdin: oxfmt read nothing, printed nothing and exited 0, so a consumer piping source in got an empty string back and no error. Reported from a consumer whose docs-manifest generator piped a source file through the formatter and silently wrote a zero-byte file. A stdin run now bypasses the capture path entirely and inherits the parent's stdio, so the tool reads the piped source and its stdout passes through unchanged; nothing classifies that output, because the bytes are the formatted file and an empty path set cannot arise where there is no path. Both flag forms work, `--stdin-filepath=x.ts` and `--stdin-filepath x.ts`, and the flag is paired in the argument partition so its space-form value is not read as a lint target.
- `howells-oxlint`, `howells-check` and `howells-fix` refuse a stdin request with a one-line message and exit 2. Oxlint 1.82.0 has no stdin mode, and a two-tool pass cannot hand one piped source to two tools, so there is nothing to serve; failing loudly beats the previous empty output and exit 0, which reads as success.

## 3.4.1 — 2026-09-19

### Fixed

- An exclude pattern is no longer read as a path that does not exist. Both tools take a `!`-prefixed exclude and a quoted glob as positional arguments, and `missingTargets` checked every positional with `existsSync`, so a pattern could never exist and `howells-check`, `howells-fix` and `howells-oxfmt` printed `no such path(s): !…` and exited non-zero after both tools had run clean. Reported from a consumer where a package whose lint script excludes one generated JSON file could not go green: oxfmt had correctly excluded the file and reported all 196 remaining files well formatted, and the wrapper failed afterwards on its own check. A pattern is now exempt from the disk check, and a genuine typo still fails.
- An exclude now reaches Oxlint as well as Oxfmt. Oxfmt honours a `!pattern` positional natively; Oxlint, measured on 1.82.0, neither errors nor excludes - it lints the file anyway - so one argument meant two different things across the two stages of a single command, and the file a consumer had excluded was still linted. `howells-check`, `howells-fix` and `howells-oxlint` translate an exclude into the `--ignore-pattern` flag Oxlint does honour. Covered by a test asserting that the excluded file's finding is absent with the exclude and present without it, so the assertion reads an exclusion rather than a rule that never fires.

## 3.4.0 — 2026-09-19

### Added

- Six opt-in policy rules, each param-driven and enabled by no preset. `howells/no-raw-motion-namespace` bans the full animation namespace (`motion.*`) in favour of the lazy primitives, so the animation engine stays out of every consumer's bundle; it reads JSX member names, call callees and `typeof` type queries, so the namespace's name in a comment or a string is not a finding. `howells/no-avoidable-arbitrary-spacing` reports an arbitrary spacing value only where it lands on a clean step of the scale and therefore has an exact standard equivalent; `w-[13px]` is not on a step and stays quiet. `howells/design-token-alpha` pins a utility that mirrors a design token inline to the token's alpha, anchored to the whole utility so a different shade or a longer utility containing the same text is not a match. `howells/transition-after-focus-helper` reports an unprefixed transition literal that sits before a helper emitting its own transition value in the same merge call, because tailwind-merge keeps the last class in the group and the helper silently deletes the earlier one. `howells/no-deep-package-imports` stops a consumer reaching past a package's published shim into its file layout, and reads the target package's own `exports` map so a subpath the package declares literally is never reported. `howells/no-out-of-bounds-package-imports` confines a dependency namespace to the directory that owns it. Each rule replaces a hand-rolled script in a consumer repo; together they retire six. Covered by a test per rule, with the positive and negative fixtures each spec names, and each test was confirmed to fail with its rule stubbed out.
- `howells/no-raw-colour-in-class-strings`, a seventh opt-in rule. A raw colour value inside a bracketed arbitrary class value is invisible to the theme: it does not answer a mode switch, it cannot be retuned centrally, and it is not audited for contrast. Hex in all three lengths, `oklch`/`oklab`/`lch`/`lab`/`color`, and `rgb`/`rgba`/`hsl`/`hsla` all report; a `var(--token)` reference inside the brackets is the sanctioned escape and stays quiet, as does a length such as `w-[13px]`. `functions`, `allowIn` and `allowFunctions` are the options. It replaces the `hex` rule in a consumer's own class scanner, which should be retired in the same release rather than left as a second implementation.
- `howells-oxfmt --write` and `howells-fix` warn when the config they pin would bypass nested oxfmt configs, naming each one. A pinned `--config` applies to the whole run, so formatting a directory that holds its own configs deeper down formatted those packages to the outer settings and read nothing of theirs. Three consumer repos carried that as prose telling agents never to run the formatter from the repo root. The warning fires only where a nested config exists below a directory target, and formatting still proceeds, because failing would break `howells-fix .` at every monorepo root. Covered by a test asserting which configs are named and that an explicit file path names none.

### Fixed

- A path glob in an `allowIn` option handles `**/` and a trailing `*`, so `**/*.stories.tsx` and `**/motion-config*` match at the repo root as well as at depth. `**/` spans any number of directories including none; a single `*` still stops at a separator.
- A `within` entry in `howells/no-out-of-bounds-package-imports` is the same directory whether it is written `packages/mastra`, `./packages/mastra` or `packages/mastra/`.
- Every Oxlint preset carries the policy plugin in `jsPlugins`, so extending any one of them is enough for a consumer to name a `howells/*` rule. The `shadcn` and `neon` presets extend no other preset and so carried no entry for it: a config extending either and enabling a `howells/*` rule was refused outright with "Plugin 'howells' not found", which aborts the whole run, so nothing in the config was linted and the rule looked as though it had simply found nothing. Covered by an assertion over every preset's resolved plugin list and a fixture that extends `shadcn` alone.

### Notes

- The `catalog:` resolution noise seen in catalogued monorepos is the retired SonarJS plugin, and 3.x does not load it. Six `eslint-plugin-sonarjs` rules read a dependency manifest per directory - `stable-tests`, `no-skipped-tests`, `no-implicit-dependencies`, `no-default-utility-imports`, `prefer-specific-assertions` and `no-forced-browser-interaction` - through a resolver that writes one `console.debug` line for every `catalog:` reference it cannot resolve against the catalog source. Two of them were on at error in the 2.2.0 lane, `stable-tests` and `no-skipped-tests`; `no-implicit-dependencies`, the obvious suspect, was off. It resolves catalogs from the closest parent manifest or `pnpm-workspace.yaml` **within its top directory**, so a lint run whose working directory is a workspace package never sees the root `pnpm-workspace.yaml` and every catalogued dependency in that package reports. Measured on 2026-09-19: 59 lines from one app in a monorepo (on 2.2.0), which is why a `turbo run lint` across its packages produces hundreds; another repo, on 3.3.3, has no sonarjs installed and is silent. The lines land on **stdout**, not stderr, so a `--format json` run comes back with them interleaved and the report no longer parses. The plugin went in 3.0.0 (`docs/adr/0004`) and no rule in any preset reads a manifest now, so the fix for an affected repo is the upgrade; two assertions keep it from returning quietly, one over every preset's plugin and rule lists and one linting a fixture whose manifest holds unresolvable `catalog:` references.

## 3.3.5 — 2026-09-18

### Fixed

- The core preset scopes `howells/no-runtime-dynamic-imports` off for test files. It and `vitest/prefer-import-in-mock`, which Ultracite's Vitest preset enables at `error`, contradict each other: `prefer-import-in-mock` demands that the module named in `vi.mock` be written as `import("./dep")`, and `no-runtime-dynamic-imports` reports every import expression, so a `vi.mock` call reported under one rule or the other whichever way it was written and neither report was clearable. That accounts for the 1,013 findings the preset bump could not clear. The dynamic-import ban exists to keep runtime package loading traceable and a test file has no runtime to trace, so it is the rule that yields, and only inside `**/*.{test,spec,test-d,spec-d}.*`, `**/__tests__/**` and the Vitest setup files. Both rules stay on everywhere else and both are now satisfiable. Covered by a preset test that lints the `vi.mock(import("./dep"), …)` form and asserts neither rule reports.
- `howells-fix` no longer applies lint autofixes to `*.test.*` or `*.spec.*` files. Those files are still linted and still formatted by oxfmt; the lint pass over them is report-only, run as a second stage after the fixing one. 3.3.4 turned two assertion-rewriting Vitest rules off after their safe autofix loosened 397 assertions across two repos, but the property that made them dangerous belongs to the file rather than the rule: Oxlint calls a fix safe when it preserves the behaviour of the code it rewrites, and in a test the code is the assertion. Consumers run `howells-fix` from a pre-commit hook, so any fix landing in a test file lands unreviewed. Covered by a binary test asserting that a fixable finding in a `.test.mjs` file is reported and the file left byte-for-byte unchanged.

### Notes

- Nothing under `bin/` writes, renames or deletes an rc file. `bin/resolve-oxlint-config.mjs:30` names `.oxlintrc.json` and `.oxlintrc.jsonc` only to test for their existence during upward config discovery, and every filesystem call in `bin/` is `existsSync`, `readdirSync` or `readFileSync`. A named rc file such as `.oxlintrc.barrels.json` is neither discovered nor touched by this package.

## 3.3.4 — 2026-09-17

### Fixed

- The core preset turns off `vitest/prefer-to-be-truthy` and `vitest/prefer-to-be-falsy`. Their autofixes rewrite `toBe(true)` to `toBeTruthy()` and `toBe(false)` to `toBeFalsy()`, which is a different assertion: `toBe(true)` fails on the string `"yes"` and on `1`, and `toBeTruthy()` passes both. A test that pinned an exact boolean came out of `howells-fix` accepting anything truthy, and because consumers run `howells-fix` from a pre-commit hook, the rewrite landed in a commit nobody reviewed. Oxlint applies these fixes even at `warn` because it considers both of them safe. Covered by a preset test that asserts the fixer's output rather than the rule table, so a later Ultracite bump cannot reintroduce it quietly.

### Notes

- Remove local overrides for these two rules on 3.3.4.

## 3.3.3 — 2026-09-16

### Changed

- `howells-check`, `howells-fix` and `howells-oxlint` print a one-line warning when no `oxlint.config.*` exists in the working directory or any parent. The run still uses Oxlint's defaults, as before; nothing is imposed. A sweep of one machine on 2026-09-16 found ten repos depending on this package with no config anywhere, each linting on the defaults and each looking, from its green `pnpm lint`, exactly like a repo on the preset. The same sweep found five repos on `oxlint.config.mjs`, which 3.3.0 already reports. Covered by a binary test.

## 3.3.2 — 2026-09-16

### Changed

- `componentSourceOverride` also turns off `shadcn/require-static-classes` inside the component directory. The rule cannot read a forwarding wrapper: `const { className, ...rest } = props` followed by `<Badge {...rest} />` reports on the rest element, because the rule does not see that `className` was destructured out. That is the shape of every component in a design-system directory, so the rule is unsatisfiable there. Upstream's own Oxlint preset, shipped in Ultracite 7.12, turns it off in the component directory for the same reason. Call sites keep the rule.

### Notes

- Ultracite 7.12 ships `ultracite/oxlint/shadcn`. It does not replace the vendored copy here: it names `@shadcn/lint` by package and expects the consumer to install it, and that package hard-depends on `@typescript-eslint/parser`, whose required peer is ESLint. A fresh install still lands ESLint 10.10.0 and TypeScript 6.0.3. The parser is only a fallback the plugin reaches when `oxc-parser` is absent, so the upstream fix is small and is tracked at shadcn-ui/lint#1. When it lands, the vendored copy can go.

## 3.3.1 — 2026-09-15

### Fixed

- `howells-check`, `howells-fix`, `howells-oxlint` and `howells-oxfmt` no longer die with `ENOBUFS` on a large finding set. The binaries capture each tool's output through `spawnSync` to tell an empty path set apart from a real failure, and `spawnSync` kills the child once that capture exceeds `maxBuffer` - 1MB by default. A monorepo package carrying a lint backlog of tens of thousands of findings produces tens of megabytes of output, so the wrapper crashed precisely where a repo needed it working. The capture buffer is now 256MB, which holds any plausible finding set and still catches a runaway child.

## 3.3.0 — 2026-09-15

### Fixed

- `howells-check`, `howells-fix` and `howells-oxlint` now apply an `oxlint.config.*` that Oxlint does not discover on its own. Measured against the pinned Oxlint, `oxlint.config.ts` and `oxlint.config.mts` are found; `oxlint.config.cts`, `.js`, `.mjs` and `.cjs` are not. A project writing one of the latter got no preset, no plugins and no rules, and the run stayed quiet and exited 0, so nothing announced that the config had never been read. One consumer repo had 26 such files and had been linting on Oxlint's defaults throughout.

  The binaries now walk up from the working directory the way the Oxfmt side already did, and pass `--config` only for a spelling Oxlint ignores. A spelling Oxlint finds is left alone deliberately: Oxlint applies a nested config to the directory it sits in, and `--config` pins one config for the whole run, which would flatten a monorepo where each package configures itself. An explicit `--config` still wins, and a project with no config at all keeps Oxlint's defaults.

  Passing the flag costs that nested behaviour, so the run prints a one-line warning naming the rename to `oxlint.config.ts` that restores it.

  **Expect new findings.** A repo whose config was never read has a backlog it has never seen. Take this upgrade on its own, with someone watching it.

## 3.2.5 — 2026-09-15

### Changed

- Releases publish from GitHub Actions. Pushing a `vX.Y.Z` tag runs `pnpm check` and then `npm publish`, authenticating through npm Trusted Publishing: GitHub mints a short-lived OIDC token scoped to this repository and `.github/workflows/release.yml`, and npm exchanges it for publish rights. No token is stored in the repository or on any machine, the account keeps `auth-and-writes` two-factor, and no release waits on someone being at a browser to approve it.

  Published tarballs now carry provenance, so each version on npmjs.com links back to the commit and the workflow run that built it.

  3.2.3 and 3.2.4 were tagged but never reached the registry, because every publish needed an interactive confirmation. Their changes are in this release; going from 3.2.2 to 3.2.5 skips nothing.

## 3.2.4 — 2026-09-15

### Changed

- `shadcn/no-arbitrary-values` warns rather than errors. What survives the layout and variable allowances is a real signal with legitimate exceptions: `rounded-[3px]` is a mechanical fix, `rounded-[min(1vw,12px)]` is a fluid radius with no scale to move to, and `transition-[outline-color]` names a CSS property rather than a design value. A repo cannot reach zero without a judgement call or a suppression, so at error severity the rule gated every upgrade behind unrelated work, including the upgrade that removes ESLint. Core already takes this position for `complexity`, `max-lines-per-function` and `max-statements`.

  `howells-check` does not pass `--deny-warnings`, so a warning prints with its suggested replacement and exits 0. Add `--deny-warnings` in CI to make it blocking, or raise the rule to `error` in a repo whose design system is tight enough to hold it.

  `shadcn/require-static-classes` stays at error. It reports a className no rule can read, there are roughly 50 across every consumer repo, and each has a mechanical fix.

### Fixed

- The binaries set `process.exitCode` instead of calling `process.exit()`. They capture each tool's output and re-emit it, and a write to a pipe is asynchronous, so `process.exit()` discards whatever has not drained: measured at a 64KB truncation. No finding was observed lost in practice, since Oxlint's output is well under that in the repos checked, but a large enough finding set would have lost the tail silently, and Oxlint writes findings to stderr where the loss would not have changed the reported status.

## 3.2.3 — 2026-09-15

### Changed

- `shadcn/no-arbitrary-values` now allows the `layout` category. The layout values repos actually write have no token to move to: a reading measure (`max-w-[68ch]`), a grid track (`grid-cols-[minmax(0,1fr)_392px]`), a fluid offset (`top-[clamp(1.5rem,5vw,5rem)]`). Tailwind has no scale for any of them, so the rule at error severity was unsatisfiable and blocked the upgrade instead of improving the design system. It is also the allowance upstream's own quickstart uses.

  Appearance keeps every check, which is where an off-token value is a real problem. `rounded-[3px]`, `bg-[#ec4899]`, `text-[19px]` and `shadow-[inset_0_2px_6px_rgba(0,0,0,0.12)]` all still report, and the message still names the scale value or theme colour to use.

  The cost is that a width with an exact scale equivalent, `w-[280px]` for `w-70`, now passes. A repo that wants those back drops `layout` from the allow list in its own config.

  Measured: this takes one repo from 10 errors to 0, and clears the grid, clamp and measure findings that made up most of another repo's 134.

## 3.2.2 — 2026-09-15

### Fixed

- `howells-oxfmt`, `howells-oxlint` and `howells-check` no longer fail when the path set resolves to nothing after ignore rules. A commit whose staged files are all generated data that the tools ignore made every one of them exit non-zero, so a pre-commit hook blocked any regenerate-only commit and the only way through was `--no-verify`, which switches off every other check with it. `howells-fix` already treated an empty set as success; that logic now lives in `bin/empty-target-set.mjs` and all four share it.

  A path named on the command line that is not on disk still fails, so a typo is still an error rather than a silent pass. A genuine formatting or lint failure is unchanged.

- `shadcn/no-arbitrary-values` no longer reports a variable reference written with one of Tailwind's type hints, `text-[length:var(--theme-text-small)]`. The hint tells Tailwind how to read the variable and adds no value of its own, so it is the same token reference 3.2.1 exempted in its bare spelling.

  A composite still reports: `border-[color:color-mix(in_oklab,var(--theme-border)_60%,transparent)]`, `bg-[color-mix(…)]` and `shadow-[inset_0_0_0_1px_var(--theme-text)]` all carry hardcoded parts.

### Changed

- The four binaries share one exit path, so the message printed when a path set is empty is now `nothing to do` in all of them. `howells-fix` previously said `nothing to fix`. Adjust anything that greps for the old wording.

## 3.2.1 — 2026-09-15

### Fixed

- `shadcn/no-arbitrary-values` no longer reports a class whose arbitrary value is one CSS variable reference. `text-[var(--theme-text)]` reads a design token, so calling it an off-token value inverted the rule, and its suggested fix, to use a theme token, was what the class already did. Upstream passes Tailwind v4's `text-(--theme-text)` shorthand for the same thing, which makes the bracket form an inconsistency rather than a policy.

  A value that merely contains a variable still reports, because it still carries hardcoded parts: `shadow-[0_0_0_1px_var(--theme-border)]` and `p-[calc(var(--gap)*2)]` are both unchanged. Variant and important forms follow the class they qualify.

  A repo with many arbitrary track expressions (`grid-cols-[minmax(0,1fr)_20rem]`, `top-[clamp(…)]`) still sees those. They are real findings with two real fixes: name the track in `@theme`, or pass `allow: ["layout"]` to the rule in your own config.

## 3.2.0 — 2026-09-15

### Added

- `@shadcn/lint` 0.1.0, an agent-first linter for Tailwind design systems, vendored into `vendor/shadcn-lint/` and loaded by the React and Next presets. Its diagnostics name the fix from the project's own code: a `p-4` on a Button reports the sizes that Button declares and the file they live in. It is vendored for the same reason the Playwright rules are: the published package depends on `@typescript-eslint/parser`, which declares ESLint as a required peer, and a fresh consumer install measured `eslint@10.10.0` and `typescript@6.0.3` because of it. See `docs/adr/0005-vendor-the-shadcn-design-system-rules.md`.
- Two of its rules at error severity in the React and Next lanes: `shadcn/no-arbitrary-values`, which rejects an off-token value such as `p-[13px]` and names the scale value that matches, and `shadcn/require-static-classes`, which rejects a `className` the linter cannot read. Both report a malformed class rather than a disallowed one, so both stay silent in a project without Tailwind.
- `@howells/lint/oxlint/shadcn`, exporting the plugin, the enabled rules, the names of the four opt-in ones, and `componentSourceOverride(files)`, which stops the call-site rules at the component directory so a component can style its own internals.
- `cn` 0.2.6 and `oxc-parser` 0.148.0, the two dependencies the vendored bundle needs. Neither declares an ESLint peer. `oxc-parser` is what keeps the plugin off its `@typescript-eslint/parser` fallback.

### Changed

- The version pin in `package.json` only. No preset export, binary or existing rule changed.

## 3.1.0 — 2026-09-11

### Removed

- ESLint is no longer installed, here or in any consumer. The Playwright rules now load from a vendored copy of `eslint-plugin-playwright` 2.11.0, because the published package declares ESLint as a required peer and pnpm installs it automatically. The rules and the `@howells/lint/oxlint/playwright` exports are unchanged. See `docs/adr/0004-vendor-the-playwright-rules.md`.
- The direct `oxc-parser` pin. Nothing imports it, and React Doctor now resolves its own copy.

### Changed

- Oxlint 1.80.0 to 1.82.0, Oxfmt 0.65.0 to 0.67.0, Ultracite 7.10.6 to 7.11.1, React Doctor 0.9.12 to 0.9.13, `@howells/neon` 0.1.1 to 0.2.0. Ultracite 7.11.1 needs Oxlint 1.82: it passes `checkConditionalExpressions` to `no-unmodified-loop-condition`, which older Oxlint refuses to parse.
- The Next preset's route-export allowlist follows Next.js 16.3.4. It adds `instant` and `prefetch`, the route segment exports introduced in 16, and drops `experimental_ppr`, which 16 removed. `instant` needs the entry in its object form (`{ level: "warning" }`), which the constant-export allowance does not cover.
- From Ultracite 7.11.1: `no-unmodified-loop-condition` now checks each branch of a ternary loop condition; `unicorn/no-nested-ternary` is off, because its fix fights Oxfmt, and core `no-nested-ternary` still reports the construct; `unicorn/prefer-reflect-apply` is off, because it contradicts `no-reflect-apply`; and the test-file globs now cover Vitest type tests (`*.test-d.*`, `*.spec-d.*`).

## 3.0.0 — 2026-09-07

### Removed

- The GitHub and SonarJS JS plugins and the 188 rules they supplied to the core preset. Their latest versions still require the legacy TypeScript compiler API; type-aware checks continue through oxlint-tsgolint. See MIGRATIONS.md.

### Fixed

- `howells/no-raw-type-utilities` now governs a size written with the important marker after its variant. `baseUtility` stripped a leading `!` before splitting on the variant colon, so `hover:!text-xl` reduced to `!text-xl`, matched no glob, and was reported by nothing - while the bare `!text-xl` was caught. The marker now comes off after the split, covering all three positions Tailwind allows.

- Tailwind v4's CSS-variable shorthand `text-(length:--my-size)` is now governed. It is shorthand for `text-[length:var(--my-size)]`, so it is always a size, but the colon inside its parentheses split the token because depth counted only brackets. Depth now counts parentheses too, which also keeps `text-[calc(1rem/2)]` whole.

- `howells/no-raw-type-utilities` now governs a size carrying Tailwind v4's suffix `!` or a leading modifier. `baseUtility` stripped only v3's prefix `!`, so `text-xl!` and `text-2xl/8` reduced to themselves, matched no glob in the namespace, and were reported by nothing - while `!text-xl` was caught. A size is a size however it is shouted or paired with a leading, and both suffixes are now stripped at depth zero, leaving `text-[calc(1rem/2)]` intact.

- Arbitrary colours written as `text-[color:var(--x)]` or `text-[color-mix(…)]` are no longer reported by this rule. `ARBITRARY_COLOUR_PATTERN` matched the functional `color(` but not the `color:` type hint or the `color-mix()` blend, so both fell through to the size namespace and drew a typography finding on a colour. Colour remains the colour rule's territory.

### Changed

- `howells/no-raw-type-utilities` now gives an arbitrary size (`text-[13px]`) its own fix, separate from a named one: use the nearest step on the scale, or add a named step to `@theme`. A one-off pixel value names nothing, so the next file writes its own and the ramp grows a step nobody chose. The escape hatch stays open via `allow`.

## 2.2.0 — 2026-08-27

### Changed

- Oxlint 1.80.0, Ultracite 7.10.6 and Oxfmt 0.65.0. `react/react-compiler` no longer exists: Oxlint split it into per-category rules and Ultracite enables 22 of them at `error`, so a config that names the old rule fails to parse. Core gains `one-var` (never) and `jsdoc/no-blank-blocks`. See "The React Compiler rule becomes twenty-two rules" in `MIGRATIONS.md`. This entry was added retrospectively: 2.2.0 shipped without one.

## 2.1.0 — 2026-08-20

### Added

- `playwrightOverride(files)`, `vitestRulesOff`, and `playwrightPlugins` on `@howells/lint/oxlint/playwright`. `playwrightOverride` returns a complete Oxlint override entry for an app's E2E globs - the Playwright rules, Ultracite's Vitest rules off, and `plugins: ["vitest"]` - and is now the documented overlay shape. `playwrightRules` and `playwrightJsPlugins` are unchanged and still exported.

### Fixed

- The Playwright lane no longer draws Vitest findings. **This is a 2.0.0 regression.** Before that release the core preset carried `vitest` in its top-level `plugins` and named twelve rules at top level, where a consumer's later `"vitest/x": "off"` could reach them. 2.0.0 replaced that with Ultracite's Vitest preset, which is a single `overrides` entry scoped to `*.test.*`, `*.spec.*`, and `__tests__` - and an override beats top level for the files it matches, so the disable stopped working. A Playwright spec is named the same way under either convention, so the whole Vitest set now applies to E2E tests and lints them against a runner that is not there.

  `vitest/prefer-importing-vitest-globals` is the rule that bites in practice. It matches on the _names_ `expect` and `test` rather than on the import source, so it fires on a correctly imported Playwright `expect` and no call site can satisfy it; aliasing both imports silences it but blinds `sonarjs/no-empty-test-file`, which then reports the spec has no tests, trading one finding for a worse one. `vitest/consistent-test-filename` is the second - it demands `.spec.ts` be renamed to `.test.ts`. Playwright's own default `testMatch` accepts both spellings, so that one only conflicts in a repo whose config pins `.spec.ts` by name.

  The exemption is read out of Ultracite's own preset rather than listed by hand, so a Vitest rule added upstream is covered without this package being touched. It is scoped by path: a Vitest test outside the Playwright globs keeps every rule, and `sonarjs/no-empty-test-file` still reports a genuinely empty spec. Both are held by tests.

  The disable has to carry `plugins: ["vitest"]` wherever it lands. Oxlint resolves a rule entry against the plugin set in scope at that point, and `vitest` is absent from the core preset's top-level `plugins` - Ultracite enables it inside its own override. Without the plugin named, `"vitest/x": "off"` is discarded without a word, at top level and inside an override alike; that silence is why this looked unfixable from a consumer's config. A test holds the broken shape and asserts the findings survive it, so the fix cannot rot into a no-op.

  Only a consumer on 2.0.0 that lints its E2E directory is affected. A repo still on 1.x or 0.x inherits this the moment it upgrades.

## 2.0.0 — 2026-08-15

### Removed

- **The Biome lane.** The `@howells/lint/biome/core`, `/biome/react` and `/biome/next` presets, the `howells-biome` binary, and the `@biomejs/biome` dependency are gone. Oxlint/Oxfmt is the whole toolchain. Seven repositories held a `biome.json` extending these presets at the point of removal, but only two still ran Biome from a `lint` script - the other five had already moved to `howells-check` and left dead config behind. This ships as a major precisely so nothing is taken by surprise: a consumer only crosses 2.0.0 by asking for it, and 1.x keeps working for as long as a project stays there. `docs/adr/0003-remove-the-biome-lane.md` records the reasoning; `docs/adr/0002` is marked superseded rather than deleted.

ESLint is unaffected and is not going anywhere. It is not a lane and never was: `eslint-plugin-github`, `eslint-plugin-sonarjs` and `eslint-plugin-playwright` run _inside_ Oxlint through its JS-plugin bridge, and account for 188 of the core preset's 678 enabled rules plus all 36 in the Playwright preset. The pinned `eslint` dependency is the runtime they resolve against.

### Added

- The core preset carries Ultracite's build of the [anti-slop](https://github.com/dmmulroy/anti-slop) plugin, so React, Next and Playwright inherit it. It rejects the low-evidence TypeScript that turns up when code is written fast: type assertions with no stated reason, `unknown` in parameters and returns, `Reflect.get`/`Reflect.apply` property access, module mocking, widen-then-assert. No new dependency - the plugin is unpublished upstream and Ultracite vendors a bundled build. It is extended last, after Ultracite's core preset, because it disables `typescript/consistent-indexed-object-style` and `unicorn/no-immediate-mutation`, which deadlock against `anti-slop/no-known-value-widening` - the autofix of one produces the input of the other. Nothing after core turns them back on, so React and Next inherit the resolution too.
- The core preset carries Ultracite's Vitest rules, scoped by upstream to `*.test.*`, `*.spec.*`, and `__tests__` files. This replaces the twelve rules this package hand-rolled at top level with roughly sixty, and picks up the conflict resolutions Ultracite maintains against them (`valid-title` off against `prefer-describe-function-title`, `prefer-called-times` off against `prefer-called-once`, and so on). Vitest rules no longer apply outside test files, which is where they were always inert anyway.

### Changed

- Refresh the toolchain: Ultracite 7.10.5, Oxlint 1.78.0, Oxfmt 0.63.0, React Doctor's Oxlint plugin 0.9.12, `oxc-parser` 0.144.0. The JS-plugin bridge set (GitHub 6.1.2, SonarJS 4.2.0, Playwright 2.11.0) and `oxlint-tsgolint` 7.0.2001 are unchanged and already current.

### Fixed

- The Next preset accepts a route file's segment exports again. React Doctor 0.9.x rewrote its port of the react-refresh rule with a stripped-down default - no framework detection, no route-file awareness - so under 0.9.12 every `page.tsx` exporting `metadata`, `dynamic`, `revalidate`, or `generateStaticParams` alongside its component reported itself as unsafe for Fast Refresh. Upstream's remedy is `settings: { "react-doctor": { portedRuleMode: "curated" } }`, which a shared preset cannot deliver: Oxlint reads `settings` from the root config only and does not merge it through `extends`, so it would have to be pasted into every consumer's own `oxlint.config.ts`. The React preset keeps React Doctor's default, which is the genuine react-refresh contract. The Next preset turns the ported rule off and runs Oxlint's native `react/only-export-components` with an allowlist of Next's route-segment export names - rule options, unlike `settings`, do flow through `extends`.

### Notes

- Oxlint 1.78.0 no longer lints a path it considers ignored - `node_modules`, any dot-prefixed directory, anything matched by `.gitignore` - even when that path is named explicitly on the command line, and `--no-ignore` does not lift it. It reports "No files found to lint" instead. This package's own preset fixtures lived under `node_modules` for plugin resolution and now run from a temp directory with a `node_modules` symlink. A consumer linting a hidden directory (`.storybook`, `.github/scripts`) will see the same silence; `howells-check` surfaces it as "Expected at least one target file".
- ESLint stays on 9.39.5 and TypeScript on 6.0.3. Both holds were rechecked against this refresh and both still stand for the reasons given in 1.2.0: `eslint-plugin-github` still pulls `eslint-plugin-import@2.32.0` and `eslint-plugin-jsx-a11y@6.10.2`, neither of which admits ESLint 10, and `@typescript-eslint/utils` still declares peer `typescript >=4.8.4 <6.1.0`.

## 1.2.1 — 2026-08-13

### Fixed

- The React and Next presets accept the casing React and Next.js require. `sonarjs/function-name` defaults to `^[_a-z][a-zA-Z0-9]*$` and Ultracite enables it - SonarJS itself ships it disabled in `recommended` - so in a React lane it fired on the one place the ecosystem _mandates_ PascalCase, and in a Next lane it fired on names the framework dispatches on and which therefore cannot be renamed at all: `GET`, `POST`, `PATCH`, `DELETE`. This made 1.2.0's Next relaxation self-contradicting: the preset deliberately re-allowed `export default function Page()` and then rejected the name `Page`. Measured on a ~460-file consumer app it was 70 errors, none of them fixable in the app - 55 route-handler exports and 15 components; with the fix, zero. The format widens to camelCase or PascalCase in the React preset and is inherited by Next. `core` keeps the strict default: a lowercase JSX tag resolves to an intrinsic element, so the exemption is meaningless outside a React lane and should not leak into Node packages. Two tests cover it, including that `_Mixed_Up` is still rejected - the rule is widened, not switched off - and that `core` still rejects PascalCase.

## 1.2.0 — 2026-08-03

### Changed

- Refresh the Oxlint/Oxfmt lane: Ultracite 7.10.0, Oxlint 1.76.0, Oxfmt 0.61.0, React Doctor's Oxlint plugin 0.9.3, `oxc-parser` 0.142.0, Biome 2.5.6, and the JS-plugin bridge set (GitHub 6.1.2, SonarJS 4.2.0, Playwright 2.11.0). Oxlint 1.76.0 declares a hard peer on `oxlint-tsgolint` `>=7.0.2001`, so tsgolint moves from 0.24.0 to 7.0.2001 with it - a renumbering, not 7 majors of change.
- The Next preset relaxes Ultracite's new `react/function-component-definition` to accept the function-declaration form for named components. Upstream requires arrow functions; Next.js requires a default export from every page, layout, and error boundary and writes it as `export default function Page()`, so the arrow-only form makes the framework's own generated code unlintable. The relaxation is narrower than it reads: core's `func-style` still rejects named function declarations that are not default exports, so this frees the shape Next.js mandates and nothing else. The React preset keeps upstream's arrow-only position.
- The React preset no longer carries React Doctor's TanStack Start rules. Ultracite moved them behind an opt-in preset because several fire on generic JSX - `tanstack-start-no-anchor-element` rejects a plain `<a>` - and this lane targets Next.js. The `query-*` rules stay, since they only match TanStack Query's own API and cannot fire in a repo that never calls it.

### Fixed

- Restore React Doctor's 23 `react-doctor/nextjs-*` rules to the Next preset. Ultracite 7.10.0 moved them out of `ultracite/oxlint/js-plugins` into a separate opt-in preset, which silently emptied the Next.js set from this package's presets - every consumer would have kept passing CI while losing the rules that catch a raw `<img>`, a missing `sizes`, an async client component, or a redirect inside `try`/`catch`. The Next preset now extends Ultracite's Next JS-plugin preset directly, and a test asserts the rules arrive.
- The `disabledReactDoctorRules` escape hatch derives from the presets this package actually enables rather than from the plugin's static exports, so it stays complete when Ultracite next moves rules between its JS-plugin presets.

### Notes

Both of these are deliberate holds, not oversights. The caps are cited so the next refresh can re-check them directly instead of rediscovering why.

- ESLint stays on 9.39.5. ESLint 10.8.0 is published and all three direct plugins accept it - `eslint-plugin-github@6.1.2` and `eslint-plugin-sonarjs@4.2.0` both declare `^10`, `eslint-plugin-playwright@2.11.0` declares `>=8.40.0`. It was tried and reverted: `eslint-plugin-github` still pulls `eslint-plugin-import@2.32.0` (peer `^2 || ^3 || ^4 || ^5 || ^6 || ^7.2.0 || ^8 || ^9`) and `eslint-plugin-jsx-a11y@6.10.2` (peer `^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9`), neither of which admits ESLint 10, and `pnpm peers check` fails on both. Moving now would reintroduce the broken peer graph 1.1.0 repaired. Recheck when those two ship an ESLint 10 peer.
- TypeScript stays on 6.0.3, the newest published 6.x. TypeScript 7.0.2 is published, but the JS-plugin bridge caps below it: `@typescript-eslint/utils@8.65.0` - Ultracite's own dependency, and the runtime the bridge loads - declares peer `typescript >=4.8.4 <6.1.0`, and `eslint-plugin-sonarjs@4.2.0` depends on `typescript >=5 <6.1.0`. Recheck when `@typescript-eslint` lifts its cap past 6.1.

## 1.1.2 — 2026-07-17

### Fixed

- The Oxlint core preset turns off core `require-await`. Ultracite enables it alongside typed `typescript/promise-function-async`, and together they contradict: the typed rule forces `async` onto every promise-returning function, and core `require-await` then rejects any of them with nothing to await - making a no-await implementation of a promise-typed signature (test stubs, passthrough adapters) unwritable. The typed rule carries the intent; the untyped one yields. Covered by a preset regression test.

## 1.1.1 — 2026-07-12

### Fixed

- `howells-workspace-check` no longer demands one exact Node version. The repo's `.node-version` is now the source of truth: it must be a plain `x.y.z` pin at or above the `24.15.0` floor, and the root `engines.node` lower bound must cover it. A repo pinning `24.16.0` with `engines.node: ">=24.16.0 <25"` now passes.
- `howells-fix` exits 0 with an informational notice when the given paths resolve to nothing lintable after ignore rules (for example a JSON-only lint-staged commit), instead of failing with Oxlint's "No files found to lint" error. Explicitly-named paths that do not exist still fail.

## 1.1.0 — 2026-07-11

### Added

- Add the opt-in `howells/no-raw-jsx-elements` rule for enforcing component primitives.
- Add the opt-in `howells/no-raw-type-utilities` rule for enforcing governed typography utilities and size ladders.
- Add isolated packed-consumer verification for peer dependencies, preset loading, and Oxfmt configuration.

### Changed

- Upgrade Ultracite to 7.9.3, Biome to 2.5.3, GitHub's ESLint plugin to 6.1.0, and React Doctor's Oxlint plugin to 0.7.3.
- Preserve GitHub, SonarJS, and React Doctor coverage after Ultracite moved those rules into its opt-in JS-plugin preset.
- Pin every owned tool dependency exactly, including `@manypkg/cli`.

### Fixed

- Repair the ESLint and TypeScript runtime graph used by Oxlint's JavaScript-plugin bridge without consumer overrides.
- Resolve JavaScript plugins from `@howells/lint` so consumers continue to install only this package.
- Make `howells-check`, `howells-fix`, and `howells-oxfmt` discover the nearest Oxfmt config and use the packaged preset when none exists.
