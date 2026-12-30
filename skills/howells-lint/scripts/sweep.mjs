import { readdirSync, readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
const root = resolve(process.argv[2] ?? ".");
const project = /^oxlint\.config\.(ts|mts)$/;
const discovered = (name) =>
  project.test(name) || /^\.oxlintrc\.jsonc?$/.test(name);
const skip = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  ".turbo",
  ".worktrees",
  "build",
  "coverage",
]);
const pkgs = [];
const walk = (d, depth) => {
  if (depth > 4) return;
  const ents = readdirSync(d, { withFileTypes: true });
  if (ents.some((e) => e.name === "package.json")) pkgs.push(d);
  for (const e of ents)
    if (e.isDirectory() && !skip.has(e.name) && !e.name.startsWith("."))
      walk(join(d, e.name), depth + 1);
};
walk(root, 0);
const rows = [];
for (const d of pkgs) {
  const manifest = join(d, "package.json");
  const pj = JSON.parse(readFileSync(manifest, "utf8"));
  const local = createRequire(manifest);
  const deps = { ...pj.dependencies, ...pj.devDependencies };
  const alias = Object.entries(deps).find(([, v]) =>
    /^npm:@howells\/lint@/.test(v)
  );
  const usesLint = "@howells/lint" in deps || alias !== undefined;
  const names = readdirSync(d).filter((n) =>
    /^oxlint\.config\.|^\.oxlintrc\.jsonc?$/.test(n)
  );
  const lintScript = pj.scripts?.lint ?? "";
  const hasReact = "react" in deps;
  const hasNext = "next" in deps;
  if (!usesLint && names.length === 0) continue;
  const issues = [];
  if (alias) issues.push(`aliased as ${alias[0]}`);
  const good = names.filter((name) => project.test(name));
  const bad = names.filter((name) => !discovered(name));
  let extendsWhat = "";
  for (const n of good) {
    const src = readFileSync(join(d, n), "utf8");
    for (const [, specifier] of src.matchAll(
      /from\s+["'](@howells\/lint\/[^"']+)["']/g
    )) {
      try {
        local.resolve(specifier);
      } catch (error) {
        if (
          !["MODULE_NOT_FOUND", "ERR_PACKAGE_PATH_NOT_EXPORTED"].includes(
            error.code
          )
        )
          throw error;
        issues.push(`cannot resolve ${specifier}`);
      }
    }
    const ext = src.match(/extends:\s*\[([^\]]*)\]/);
    extendsWhat = ext
      ? ext[1].replace(/\s+/g, "")
      : /@howells\/lint/.test(src)
        ? "no-extends"
        : "no-howells";
    if (extendsWhat === "no-howells")
      issues.push("config does not import @howells/lint");
    if (hasNext && !/next/.test(extendsWhat) && extendsWhat !== "no-howells")
      issues.push(`next app extends ${extendsWhat}`);
    else if (
      hasReact &&
      !hasNext &&
      !/react|next/.test(extendsWhat) &&
      extendsWhat !== "no-howells"
    )
      issues.push(`react pkg extends ${extendsWhat}`);
  }
  if (bad.length) issues.push(`not auto-discovered: ${bad.join(",")}`);
  if (usesLint && names.length === 0) {
    // is there a config above it (monorepo root)?
    let up = d,
      found = false;
    while (up !== root) {
      up = join(up, "..");
      const parents = readdirSync(up);
      if (parents.some(discovered)) {
        found = true;
        break;
      }
      if (parents.some((n) => /^oxlint\.config\./.test(n))) {
        issues.push(
          `parent config not auto-discovered at ${relative(root, up) || "."}`
        );
        found = true;
        break;
      }
    }
    if (!found) issues.push("no oxlint config anywhere");
  }
  if (/(^|\s)(--config|-c)(\s|=|$)/.test(lintScript))
    issues.push("lint script passes --config");
  if (/(^|\s)--quiet(\s|$)/.test(lintScript))
    issues.push("lint script can hide warnings with --quiet");
  if (
    usesLint &&
    !/howells-check|oxlint/.test(lintScript) &&
    !pj.workspaces &&
    !existsSync(join(d, "pnpm-workspace.yaml"))
  )
    issues.push(`lint script: ${lintScript || "(none)"}`);
  rows.push({
    d: relative(root, d) || ".",
    v: deps["@howells/lint"] ?? alias?.[1] ?? "-",
    cfg: names.join(",") || "-",
    ext: extendsWhat,
    issues,
  });
}
rows.sort((a, b) => a.d.localeCompare(b.d));
for (const r of rows)
  console.log(
    `${r.issues.length ? "✗" : "✓"} ${r.d} | ${r.v} | ${r.cfg} | ${r.ext} ${r.issues.length ? "| " + r.issues.join("; ") : ""}`
  );
console.log(
  `\n${rows.length} packages, ${rows.filter((r) => r.issues.length).length} with issues`
);
