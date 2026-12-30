import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import {
  corePresetUrl,
  diagnosticsForRule,
  makeFixtureRoot,
  runOxlint,
  writeFixture,
} from "./preset-harness.mjs";

const ownersUrl = new URL("../oxlint/owners.mjs", import.meta.url);
const ownerConfig = `import core from "${corePresetUrl}";
import owners from "${ownersUrl}";
export default { env: core.env, extends: [core, owners] };
`;

test("the owners preset reports direct access and exempts tests", async () => {
  const root = await makeFixtureRoot();

  try {
    await writeFixture(root, "oxlint.config.mjs", ownerConfig);
    const bypasses = [
      'import { Exa } from "exa-js";',
      'import { createTavilySearchTool } from "@mastra/tavily";',
      'export { fal } from "@fal-ai/client";',
      'import { model } from "@howells/ai/models";',
      'export const search = "https://api.exa.ai/search";',
      'export const cutout = "https://api.remove.bg/v1.0/removebg";',
      'export const edit = "https://openrouter.ai/api/v1/images";',
      'export const render = "https://OPENROUTER.ai/api/v1/images/?t=1";',
      "export const run = (id: string) => `https://queue.fal.run/${id}`;",
      "export const client = new Exa(model);",
    ].join("\n");
    await writeFixture(root, "src/bypass.ts", `${bypasses}\n`);
    for (const file of [
      "src/bypass.test.ts",
      "src/bypass.spec.mts",
      "src/__tests__/client.ts",
      "src/vitest.setup.ts",
      "src/test/setup.ts",
    ]) {
      await writeFixture(root, file, `${bypasses}\n`);
    }
    await writeFixture(
      root,
      "src/allowed.ts",
      [
        'import { fieldwork } from "@howells/fieldwork-sdk";',
        'import { exa } from "@howells/fieldwork-sdk/exa";',
        'export const docs = "https://docs.exa.ai/reference";',
        'export const lookalike = "https://fal.run.example.com/x";',
        'export const pricing = "https://openrouter.ai/api/v1/images/models";',
        'export const chat = "https://openrouter.ai/api/v1/chat/completions";',
        "export const web = fieldwork({ adapter: exa() });",
      ].join("\n")
    );

    const result = await runOxlint(root);
    const found = diagnosticsForRule(result.stdout, "howells(use-owner)");

    assert.equal(result.status, 1);
    assert.ok(found.every(({ severity }) => severity === "error"));
    assert.deepEqual(
      found.map(({ filename }) => path.basename(filename)),
      Array.from({ length: 9 }, () => "bypass.ts")
    );
    const messages = found.map(({ message }) => message).join("\n");
    assert.match(
      messages,
      /@howells\/motif-sdk instead of calling openrouter\.ai\/api\/v1\/images/u
    );
    assert.match(
      messages,
      /@howells\/motif-sdk instead of calling api\.remove\.bg/u
    );
    assert.match(
      messages,
      /@howells\/fieldwork-sdk instead of importing "exa-js"/u
    );
    assert.match(
      messages,
      /@howells\/fieldwork-sdk instead of calling api\.exa\.ai/u
    );
    assert.match(
      messages,
      /@howells\/motif-sdk instead of calling queue\.fal\.run/u
    );
    assert.match(
      messages,
      /models\.ts instead of importing "@howells\/ai\/models"/u
    );
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("an interpolated URL must identify the configured host or exact endpoint", async () => {
  const root = await makeFixtureRoot();
  try {
    await writeFixture(root, "oxlint.config.mjs", ownerConfig);
    await writeFixture(
      root,
      "src/urls.ts",
      [
        "export const models = (path: string) => `https://openrouter.ai/api/v1/images/${path}`;",
        "export const otherHost = (suffix: string) => `https://fal.run${suffix}/job`;",
        "export const otherPath = (suffix: string) => `https://openrouter.ai/api/v1/images${suffix}`;",
        "export const query = (id: string) => `https://openrouter.ai/api/v1/images?request=${id}`;",
        "export const job = (id: string) => `https://fal.run/${id}`;",
        "",
      ].join("\n")
    );

    const result = await runOxlint(root);
    const found = diagnosticsForRule(result.stdout, "howells(use-owner)");
    assert.deepEqual(
      found.map(({ labels }) => labels[0].span.line).sort(),
      [4, 5]
    );
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});

test("a custom owner list works without the Howells owner choices", async () => {
  const root = await makeFixtureRoot();
  try {
    await writeFixture(
      root,
      "oxlint.config.mjs",
      `import core from "${corePresetUrl}";
export default {
  env: core.env,
  extends: [core],
  rules: {
    "howells/use-owner": ["error", { owners: [{
      packages: ["@example/transport"],
      hosts: ["api.example.com"],
      endpoints: ["shared.example.com/v1/send"],
      use: "Use @example/mail"
    }] }]
  }
};
`
    );
    await writeFixture(
      root,
      "src/mail.ts",
      [
        'import "@example/transport";',
        'export * from "@example/transport/subpath";',
        'export const client = require("@example/transport");',
        'export const load = () => import("@example/transport");',
        'export const api = "https://API.EXAMPLE.COM/anything";',
        'export const send = "https://shared.example.com/v1/send/?key=1#result";',
        'import "@example/transport-extra";',
        'import "@example/mail";',
        'import "exa-js";',
        'export const docs = "https://api.example.com.example.org/";',
        'export const jobs = "https://shared.example.com/v1/send/jobs";',
        'export const image = "https://api.remove.bg/v1.0/removebg";',
        "",
      ].join("\n")
    );

    const result = await runOxlint(root);
    const found = diagnosticsForRule(result.stdout, "howells(use-owner)");
    assert.deepEqual(
      found.map(({ labels }) => labels[0].span.line).sort(),
      [1, 2, 3, 4, 5, 6]
    );
    for (const { message } of found) {
      assert.match(message, /^Use @example\/mail instead of/u);
    }
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
