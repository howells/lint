// One job, one owner. Scaffold's "One job, one owner" table is the source:
// https://github.com/howells/scaffold/blob/main/docs/reference/stack-decisions.md
// A real exception is a disable comment that gives the reason.

export const ownedJobs = [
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
