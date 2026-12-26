import ts from "typescript";
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { resolve, relative, dirname, sep } from "node:path";

const root = process.cwd();
const normalize = (p) => relative(root, p).split(sep).join("/");
const owner = (p) =>
  normalize(p)
    .match(/^(apps|packages)\/([^/]+)\//)?.[0]
    .slice(0, -1);
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(dir, entry.name);
    return entry.isDirectory()
      ? walk(path)
      : /\.tsx?$/.test(path)
        ? [path]
        : [];
  });
}
const files = ["apps", "packages"].flatMap((dir) => walk(resolve(dir)));
const manifests = new Map();
for (const base of ["apps", "packages"]) {
  for (const entry of readdirSync(base, { withFileTypes: true })) {
    const path = resolve(base, entry.name, "package.json");
    if (entry.isDirectory() && existsSync(path)) {
      const manifest = JSON.parse(readFileSync(path, "utf8"));
      manifests.set(manifest.name, { directory: dirname(path), manifest });
    }
  }
}
const edges = new Map(),
  imports = [],
  violations = [];
function target(from, spec) {
  const base = resolve(dirname(from), spec);
  return [
    base,
    base + ".ts",
    base + ".tsx",
    resolve(base, "index.ts"),
    resolve(base, "index.tsx"),
  ].find((p) => existsSync(p) && statSync(p).isFile());
}
for (const file of files) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const visit = (node) => {
    let spec;
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    )
      spec = node.moduleSpecifier.text;
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    )
      spec = node.arguments[0].text;
    if (spec?.startsWith(".") || spec?.startsWith("@arena-rift/")) {
      let to;
      if (spec.startsWith(".")) to = target(file, spec);
      else {
        const [scope, name, ...rest] = spec.split("/");
        const entry = manifests.get(scope + "/" + name);
        const exported =
          entry?.manifest.exports?.[rest.length ? "./" + rest.join("/") : "."];
        if (entry && typeof exported === "string")
          to = resolve(entry.directory, exported);
      }
      if (!to)
        violations.push("Import ausente " + normalize(file) + " → " + spec);
      else if (owner(file) && owner(to) && owner(file) !== owner(to)) {
        const fromOwner = owner(file),
          toOwner = owner(to);
        if (!edges.has(fromOwner)) edges.set(fromOwner, new Set());
        edges.get(fromOwner).add(toOwner);
        imports.push({ from: normalize(file), to: normalize(to) });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}
const graph = Object.fromEntries(
  [...edges].sort().map(([k, v]) => [k, [...v].sort()]),
);
if (process.argv.includes("--inventory")) {
  console.log(JSON.stringify({ graph, imports, violations }, null, 2));
} else {
  const allowed = JSON.parse(
    readFileSync("docs/architecture/dependencies.json", "utf8"),
  );
  for (const [from, tos] of Object.entries(graph))
    for (const to of tos)
      if (!allowed[from]?.includes(to))
        violations.push("Dependência não autorizada " + from + " → " + to);
  const visiting = new Set(),
    done = new Set();
  function visit(node, chain) {
    if (visiting.has(node)) {
      violations.push("Ciclo " + [...chain, node].join(" → "));
      return;
    }
    if (done.has(node)) return;
    visiting.add(node);
    for (const next of graph[node] ?? []) visit(next, [...chain, node]);
    visiting.delete(node);
    done.add(node);
  }
  for (const node of Object.keys(graph)) visit(node, []);
  for (const item of imports) {
    if (!item.to.startsWith("packages/")) continue;
    const workspace = item.to.split("/").slice(0, 2).join("/");
    const manifest = JSON.parse(
      readFileSync(resolve(workspace, "package.json"), "utf8"),
    );
    const publicPaths = Object.values(manifest.exports ?? {}).map(
      (p) => workspace + "/" + p.replace(/^\.\//, ""),
    );
    if (!publicPaths.includes(item.to))
      violations.push("Entrada interna " + item.from + " → " + item.to);
  }
  if (violations.length) {
    console.error(violations.join("\n"));
    process.exitCode = 1;
  } else
    console.log(
      "PASS fronteiras e grafo acíclico",
      Object.keys(graph).length,
      "workspaces com dependências internas",
    );
}
