import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { resolve, dirname, relative, join } from "node:path";
import assert from "node:assert/strict";

const root = process.cwd();
const read = (path) => readFileSync(path, "utf8");
const errors = [];
const skillsDir = ".agents/skills";
const names = new Set();
function parseSkill(content, folder) {
  const front = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
  const name = front?.match(/^name:\s*([a-z0-9-]+)\s*$/m)?.[1];
  const description = front?.match(/^description:\s*(\S[^\r\n]*)$/m)?.[1];
  return name === folder && name.length < 64 && description
    ? { name, description }
    : null;
}
for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const path = join(skillsDir, entry.name, "SKILL.md");
  if (!existsSync(path)) {
    errors.push("Skill sem SKILL.md " + entry.name);
    continue;
  }
  const skill = parseSkill(read(path), entry.name);
  if (!skill || names.has(skill.name))
    errors.push("Front matter inválido ou duplicado " + path);
  else names.add(skill.name);
}
// Exercise invalid and valid metadata without altering repository files.
assert.equal(
  parseSkill("---\nname: sample\ndescription: Teste\n---\n", "sample")?.name,
  "sample",
);
assert.equal(parseSkill("---\nname: other\n---\n", "sample"), null);

const workspaces = ["apps", "packages"].flatMap((base) =>
  readdirSync(base, { withFileTypes: true })
    .filter(
      (e) => e.isDirectory() && existsSync(join(base, e.name, "package.json")),
    )
    .map((e) => join(base, e.name)),
);
const instructions = [
  "AGENTS.md",
  ...workspaces.map((p) => join(p, "AGENTS.md")),
  "tools/AGENTS.md",
  "tests/AGENTS.md",
];
const sizes = [];
for (const path of instructions) {
  if (!existsSync(path)) {
    errors.push("Instrução ausente " + path);
    continue;
  }
  const bytes = statSync(path).size;
  const chainBytes =
    path === "AGENTS.md" ? bytes : bytes + statSync("AGENTS.md").size;
  sizes.push({ path, bytes, chainBytes });
  if (chainBytes > 24576) errors.push("Cadeia acima de 24 KiB " + path);
}
const docs = [
  ...instructions,
  ".agents/README.md",
  ...readdirSync(".agents/rules").map((p) => ".agents/rules/" + p),
  ...readdirSync(".agents/templates").map((p) => ".agents/templates/" + p),
  ...[...names].map((n) => skillsDir + "/" + n + "/SKILL.md"),
  "docs/architecture/MODULE-MAP.md",
];
const scripts = JSON.parse(read("package.json")).scripts;
for (const path of docs.filter(existsSync)) {
  const content = read(path);
  for (const match of content.matchAll(/\]\(([^)]+)\)/g)) {
    const link = match[1].split("#")[0];
    if (!link || /^(https?:|mailto:)/.test(link)) continue;
    if (!existsSync(resolve(dirname(path), decodeURIComponent(link))))
      errors.push("Link ausente " + path + " → " + link);
  }
  for (const match of content.matchAll(/npm run ([\w:-]+)/g))
    if (!(match[1] in scripts))
      errors.push("Script ausente " + path + " → " + match[1]);
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    JSON.stringify(
      {
        status: "PASS",
        skills: names.size,
        workspaces: workspaces.length,
        instructionChains: sizes.map((x) => ({
          ...x,
          path: relative(root, resolve(x.path)),
        })),
        defaultCodexLimitBytes: 32768,
      },
      null,
      2,
    ),
  );
