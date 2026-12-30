import { defineConfig } from "oxlint";

import { howellsJsPlugins } from "./boundaries.mjs";
import { testFileGlobs } from "./test-files.mjs";

// Only this optional preset chooses which tools to use.
const owners = [
  {
    hosts: [
      "api.cloud.llamaindex.ai",
      "api.exa.ai",
      "api.firecrawl.dev",
      "api.parallel.ai",
      "api.perplexity.ai",
      "api.search.brave.com",
      "api.tavily.com",
      "platform.reducto.ai",
      "serpapi.com",
    ],
    packages: [
      "@mastra/perplexity",
      "@mastra/tavily",
      "@mendable/firecrawl-js",
      "@tavily/core",
      "exa-js",
      "firecrawl",
      "parallel-web",
    ],
    use: "Search, read and parse the web through @howells/fieldwork-sdk",
  },
  {
    endpoints: ["openrouter.ai/api/v1/images"],
    hosts: ["api.remove.bg", "fal.run", "queue.fal.run"],
    packages: ["@ai-sdk/fal", "@fal-ai/client", "@fal-ai/serverless-client"],
    use: "Make and edit images through @howells/motif-sdk",
  },
  {
    packages: ["@howells/ai"],
    use: "Name models in the repo's own models.ts",
  },
  {
    packages: ["@howells/mastra", "@howells/neon/mastra"],
    use: "Wire Mastra in the repo's own packages/mastra",
  },
  {
    packages: ["@howells/envelope"],
    use: "Call models through OpenRouter",
  },
  {
    packages: ["@howells/stacksheet"],
    use: "Use @patternmode/stacksheet",
  },
];

export default defineConfig({
  jsPlugins: howellsJsPlugins,
  // Tests can stub the provider and verify the exact URL sent to it.
  overrides: [{ files: testFileGlobs, rules: { "howells/use-owner": "off" } }],
  rules: { "howells/use-owner": ["error", { owners }] },
});
