// Each job names one owner and the packages, hosts or endpoints that bypass it.
// Presets use the table in `owned-jobs.mjs`. Consumers can supply their own.

const isFromPackage = (specifier, name) =>
  specifier === name || specifier.startsWith(`${name}/`);

/**
 * ESLint-style rule factory for `use-owner`. Reports an import of a package,
 * or a URL on an API host or endpoint that another package owns.
 *
 * @param {{ options?: Array<{ owners?: Array<{ use: string, packages?: string[], hosts?: string[], endpoints?: string[] }> }>, report: Function }} context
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
    if (!/^https?:\/\//iu.test(text)) {
      return;
    }
    const url = URL.parse(text);
    if (!url) {
      return;
    }
    const endpoint = url.hostname + url.pathname.replace(/\/$/u, "");
    const owner = owners.find(
      ({ hosts, endpoints }) =>
        hosts?.includes(url.hostname) || endpoints?.includes(endpoint)
    );
    if (owner) {
      const target = owner.endpoints?.includes(endpoint)
        ? endpoint
        : url.hostname;
      context.report({
        message: `${owner.use} instead of calling ${target}.`,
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
