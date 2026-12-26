import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const required = [
  "AGENTS.md",
  "README.md",
  "LICENSE",
  "CHANGELOG.md",
  "PROGRESS.md",
  "SECURITY.md",
  "docs/ARCHITECTURE.md",
  "docs/DEVELOPMENT.md",
  "docs/DESIGN_DECISIONS.md",
  "docs/ROADMAP.md",
  "docs/FILE_SAFETY.md",
];
const markdownFiles = [];

async function collectMarkdown(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if ([".git", "node_modules", ".next", "out"].includes(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) await collectMarkdown(target);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) markdownFiles.push(target);
  }
}

function headingSlugs(markdown) {
  return new Set(
    [...markdown.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)].map(([, heading]) =>
      heading
        .replace(/`([^`]*)`/g, "$1")
        .toLowerCase()
        .replace(/[^\p{Letter}\p{Number}\s-]/gu, "")
        .trim()
        .replace(/\s+/g, "-"),
    ),
  );
}

await collectMarkdown(root);
const errors = [];
for (const relative of required) {
  try {
    await readFile(path.join(root, relative));
  } catch {
    errors.push(`Missing required file: ${relative}`);
  }
}

for (const file of markdownFiles) {
  const source = await readFile(file, "utf8");
  const links = [...source.matchAll(/!??\[[^\]]*\]\(([^\s)]+)(?:\s+[^)]*)?\)/g)];
  for (const [, rawDestination] of links) {
    const destination = rawDestination.replaceAll("&amp;", "&");
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(destination)) continue;

    const [pathname, fragment] = destination.split("#", 2);
    const target = path.resolve(path.dirname(file), decodeURIComponent(pathname || path.basename(file)));
    if (!target.startsWith(`${root}${path.sep}`) && target !== root) {
      errors.push(`${path.relative(root, file)}: link escapes the repository: ${destination}`);
      continue;
    }

    let targetText;
    try {
      targetText = await readFile(target, "utf8");
    } catch {
      errors.push(`${path.relative(root, file)}: missing link target: ${destination}`);
      continue;
    }
    if (fragment && target.toLowerCase().endsWith(".md") && !headingSlugs(targetText).has(decodeURIComponent(fragment).toLowerCase())) {
      errors.push(`${path.relative(root, file)}: missing heading anchor: ${destination}`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Validated ${required.length} required paths and links in ${markdownFiles.length} Markdown files.`);
}

