import fs from "fs";
import path from "path";

// Verify relative markdown links in all documentation files
const docsDir = path.join(process.cwd(), "docs");
const rootDir = process.cwd();

const markdownFiles = [
  path.join(rootDir, "README.md"),
  path.join(rootDir, "CONTRIBUTING.md"),
  ...fs
    .readdirSync(docsDir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => path.join(docsDir, f)),
];

let totalLinksChecked = 0;
let failedLinks = 0;

for (const file of markdownFiles) {
  if (!fs.existsSync(file)) continue;
  const content = fs.readFileSync(file, "utf-8");
  const dirname = path.dirname(file);

  // Match relative markdown links [text](path)
  const regex = /\[([^\]]+)\]\((?!http|mailto|#|file:)([^)]+)\)/g;
  let match;

  while ((match = regex.exec(content)) !== null) {
    totalLinksChecked++;
    const rawLink = match[2].split("#")[0]; // ignore hash anchor
    if (!rawLink) continue;

    // Resolve relative path
    const resolvedPath = path.resolve(dirname, rawLink);
    if (!fs.existsSync(resolvedPath)) {
      console.error(`❌ Broken link in ${path.relative(rootDir, file)}: '${rawLink}' -> '${resolvedPath}'`);
      failedLinks++;
    }
  }
}

console.log(`\n=== Markdown Link Validation Summary ===`);
console.log(`Total Links Checked: ${totalLinksChecked}`);
console.log(`Broken Links: ${failedLinks}`);

if (failedLinks > 0) {
  process.exit(1);
} else {
  console.log("✅ All documentation relative links validated successfully!");
}
