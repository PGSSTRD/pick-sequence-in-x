import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/", import.meta.url));

async function filesIn(path) {
  const entries = await readdir(path, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const child = join(path, entry.name);
    if (entry.isDirectory()) files.push(...await filesIn(child));
    else files.push(child);
  }
  return files;
}

const failures = [];
let files;
try {
  files = await filesIn(root);
} catch {
  throw new Error("dist/ does not exist. Run npm.cmd run build first.");
}

for (const file of files) {
  const rel = relative(root, file).replaceAll("\\", "/");
  if (file.endsWith(".map")) failures.push(`${rel}: source map is forbidden`);
  if (rel.startsWith("lang/") || rel.startsWith("assets/") || rel === "index.html") {
    if ((await stat(file)).size === 0) failures.push(`${rel}: file is empty`);
  }
  if (/\.(?:html|css|json|js)$/.test(file)) {
    const text = await readFile(file, "utf8");
    if (/(['"])\/assets\//.test(text)) failures.push(`${rel}: root-relative /assets path`);
    if (/url\(\s*['"]?\//i.test(text)) failures.push(`${rel}: root-relative CSS url()`);
    if (/src\s*=\s*['"]\//i.test(text) || /href\s*=\s*['"]\//i.test(text)) {
      failures.push(`${rel}: root-relative HTML reference`);
    }
    if (/navigator\.serviceWorker\.register|caches\.open\(/.test(text)) {
      failures.push(`${rel}: forbidden service worker or Cache Storage reference`);
    }
  }
}

const json = JSON.parse(
  await readFile(new URL("../dist/lang/english/pick_sequence.json", import.meta.url), "utf8"),
);
if (!Array.isArray(json) || json.length === 0) failures.push("language JSON must contain trials");

const words = [...new Set(json.map((trial) => trial.target_word))];
for (const word of words) {
  try {
    const image = new URL(`../dist/assets/images/${word}.svg`, import.meta.url);
    const svg = await readFile(image, "utf8");
    if (!svg.replace(/^\uFEFF/, "").trimStart().startsWith("<svg")) {
      failures.push(`${word}.svg is not an SVG document`);
    }
  } catch {
    failures.push(`${word}.svg is missing from the built assets`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Offline audit passed: ${files.length} files, no critical remote or file://-unsafe references.`);
}
