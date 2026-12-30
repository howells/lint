# Provider checks

Use `howells/use-owner` when a project has agreed to call a provider through a particular SDK. The rule reports the direct dependency and names its replacement. It reads source code locally and makes no network requests.

Core, React, Next and standalone Playwright load the rule but leave it off. Choose either the Howells list or your own list.

## Use the Howells list

Add `owners` after the existing preset in `oxlint.config.ts`. Keep any other rules, overrides and plugins.

```ts
import next from "@howells/lint/oxlint/next";
import owners from "@howells/lint/oxlint/owners";

export default {
  env: next.env,
  extends: [next, owners],
};
```

Use `[core, owners]`, `[react, owners]`, `[playwright, owners]` or `[core, three, owners]` with the corresponding imports and the base preset's `env`. A nested package with its own config must also opt in, either directly or through a shared config it extends. Run `pnpm exec howells-check src` in that package.

The [full list](../oxlint/owners.mjs) reports errors in production code. It exempts [test and setup files](../oxlint/test-files.mjs) so they can simulate providers and check the exact requests sent to them.

| Direct dependency | Use instead |
| --- | --- |
| The listed web search, scraping and parsing providers, including Exa, Firecrawl and Tavily | `@howells/fieldwork-sdk` |
| fal, remove.bg and the OpenRouter `/api/v1/images` endpoint | `@howells/motif-sdk` |
| `@howells/ai` | Model names in the project's `models.ts` |
| `@howells/mastra` or `@howells/neon/mastra` | The project's `packages/mastra` |
| `@howells/envelope` | OpenRouter |
| `@howells/stacksheet` | `@patternmode/stacksheet` |

For OpenRouter, `https://openrouter.ai/api/v1/images?size=large` reports. Chat, model lookups such as `/api/v1/images/models` and other OpenRouter endpoints pass.

The listed fal packages and hosts match every use. The rule cannot tell which task a provider will run. Before migrating, check that the suggested SDK supports the operation. If one adapter legitimately needs direct access, document why and scope the exception to that adapter in the project's config. A package that implements the SDK itself can stay on the base preset.

## Use your own list

Set the rule on your existing preset. This example applies to every linted file, including tests. To narrow it, put the rule in a local `overrides` entry with the relevant `files`.

```ts
import core from "@howells/lint/oxlint/core";

export default {
  env: core.env,
  extends: [core],
  rules: {
    "howells/use-owner": [
      "error",
      {
        owners: [
          {
            packages: ["@example/transport"],
            hosts: ["api.example.com"],
            endpoints: ["shared.example.com/v1/send"],
            use: "Use @example/mail",
          },
        ],
      },
    ],
  },
};
```

Each entry needs a `use` message and at least one match to produce a diagnostic. The first matching entry wins. An empty list does nothing.

- `packages` matches a package name or its slash-delimited subpaths in imports, re-exports, dynamic imports and `require` calls with string literals. For example, `@example/transport/http` matches and `@example/transport-extra` passes.
- `hosts` matches the exact hostname of an HTTP or HTTPS URL. Write it in lowercase without the scheme or port. Subdomains are separate hosts.
- `endpoints` matches the lowercase hostname plus the exact, case-sensitive pathname. Omit the scheme, port, trailing slash, query and fragment. A match ignores a single trailing slash, query and fragment in the URL.

The rule checks URL strings and the part of a template before the first substitution. A host must be complete. An endpoint's path must also be complete, so a variable query is fine and a variable path is left alone. A URL constant can report even if it is never fetched. The rule does not evaluate expressions or follow variables at runtime.
