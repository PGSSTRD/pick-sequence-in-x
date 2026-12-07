import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { readdir, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { zipSync } from "fflate";

const engine = process.env.PSX_ENGINE_SLUG?.trim() || "pick-sequence-in-x-preview";
if (!/^[a-z0-9-]+$/.test(engine)) throw new Error("PSX_ENGINE_SLUG must be a lowercase slug.");
if (process.env.PSX_RELEASE === "true" && engine.endsWith("-preview")) {
  throw new Error("A reserved non-preview PSX_ENGINE_SLUG is required for release packaging.");
}
if (process.env.PSX_RELEASE === "true" && !process.env.VITE_SUB_APP_ID?.trim()) {
  throw new Error("An approved VITE_SUB_APP_ID is required for release packaging.");
}

const dist = join(process.cwd(), "dist");
const release = join(process.cwd(), "release");
const encoder = new TextEncoder();

async function collect(root, predicate) {
  const output = {};
  async function walk(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const full = join(path, entry.name);
      if (entry.isDirectory()) await walk(full);
      else {
        const rel = relative(root, full).replaceAll("\\", "/");
        if (predicate(rel)) output[rel] = new Uint8Array(await readFile(full));
      }
    }
  }
  await walk(root);
  return output;
}

await stat(dist).catch(() => {
  throw new Error("dist/ is missing. Run npm.cmd run build first.");
});
await rm(release, { recursive: true, force: true });
await mkdir(release, { recursive: true });

const engineFiles = await collect(dist, (path) => !path.startsWith("lang/"));
const languageFiles = await collect(dist, (path) => path.startsWith("lang/"));
if (!engineFiles["index.html"]) throw new Error("Engine package is missing index.html.");
if (!engineFiles["licenses.json"]) throw new Error("Engine package is missing licenses.json.");
if (!languageFiles["lang/english/pick_sequence.json"]) {
  throw new Error("Language package is missing pick_sequence.json.");
}
if (
  process.env.PSX_RELEASE === "true"
  && Object.entries(engineFiles).some(([path, bytes]) =>
    /\.(?:html|js)$/.test(path)
    && new TextDecoder().decode(bytes).includes("pick-sequence-in-x-preview"))
) {
  throw new Error("The preview sub_app_id is embedded; rebuild with the approved VITE_SUB_APP_ID.");
}

await writeFile(
  join(release, `${engine}-core.zip`),
  zipSync(engineFiles, { level: 0 }),
);
await writeFile(
  join(release, `${engine}-lang-english.zip`),
  zipSync(languageFiles, { level: 0 }),
);
await writeFile(
  join(release, "manifest.json"),
  encoder.encode(JSON.stringify({
    engine,
    release: process.env.PSX_RELEASE === "true",
    files: [`${engine}-core.zip`, `${engine}-lang-english.zip`],
  }, null, 2)),
);

console.log(`Created engine and English language ZIPs for "${engine}".`);
if (engine.endsWith("-preview")) {
  console.warn("Preview package only: the production engine slug and sub_app_id remain release-time inputs.");
}
