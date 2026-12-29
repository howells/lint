// Policy for jobs with one agreed owner. Each entry names what to use and the
// packages and API hosts that go around it. The table a preset ships is in
// `owned-jobs.mjs`; a consumer can pass its own.

const HTTP_HOST_PATTERN = /^https?:\/\/(?<host>[^/:?#\s]+)/u;

const hostOf = (text) =>
  HTTP_HOST_PATTERN.exec(text)?.groups?.host?.toLowerCase();

const isFromPackage = (specifier, name) =>
  specifier === name || specifier.startsWith(`${name}/`);

/**
 * ESLint-style rule factory for `use-owner`. Reports an import of a package,
 * or a URL on an API host, that belongs to a job another package owns.
 *
 * @param {{ options?: Array<{ owners?: Array<{ use: string, packages?: string[], hosts?: string[] }> }>, report: Function }} context
 */
export function createUseOwnerRule(context) {
  const owners = context.options?.[0]?.owners ?? [];

  if (owners.length === 0) {
    return {};
  }

  function checkSpecifier(node) {
    const specifier = node?.value;
    if (typeof specifier !== "string") {
      return;
    }
    const owner = owners.find(({ packages = [] }) =>
      packages.some((name) => isFromPackage(specifier, name))
    );
    if (owner) {
      context.report({
        message: `${owner.use} instead of importing "${specifier}".`,
        node,
      });
    }
  }

  function checkUrl(node, text) {
    const host = hostOf(text);
    if (!host) {
      return;
    }
    const owner = owners.find(({ hosts = [] }) => hosts.includes(host));
    if (owner) {
      context.report({
        message: `${owner.use} instead of calling ${host}.`,
        node,
      });
    }
  }

  const checkSource = (node) => checkSpecifier(node.source);

  return {
    CallExpression(node) {
      if (
        node.callee?.type === "Identifier" &&
        node.callee.name === "require"
      ) {
        checkSpecifier(node.arguments?.[0]);
      }
    },
    ExportAllDeclaration: checkSource,
    ExportNamedDeclaration: checkSource,
    ImportDeclaration: checkSource,
    ImportExpression: checkSource,
    Literal(node) {
      if (typeof node.value === "string") {
        checkUrl(node, node.value);
      }
    },
    TemplateLiteral(node) {
      checkUrl(node, node.quasis[0]?.value.raw ?? "");
    },
  };
}
