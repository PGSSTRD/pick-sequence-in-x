import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { unzipSync, strFromU8 } from "fflate";

const release = join(process.cwd(), "release");
const files = await readdir(release);
const engineFile = files.find((file) => file.endsWith("-core.zip"));
const languageFile = files.find((file) => file.endsWith("-lang-english.zip"));
if (!engineFile || !languageFile) throw new Error("Expected engine and English language ZIP files.");

const engine = unzipSync(new Uint8Array(await readFile(join(release, engineFile))));
const language = unzipSync(new Uint8Array(await readFile(join(release, languageFile))));
const allPaths = [...Object.keys(engine), ...Object.keys(language)];
for (const path of allPaths) {
  if (path.startsWith("/") || /^[A-Za-z]:/.test(path) || path.split("/").includes("..")) {
    throw new Error(`Unsafe ZIP path: ${path}`);
  }
  if (path.endsWith(".map")) throw new Error(`Source map in package: ${path}`);
}
if (new Set(allPaths).size !== allPaths.length) throw new Error("Engine and language ZIP paths overlap.");
if (!engine["index.html"]) throw new Error("Engine ZIP lacks root index.html.");
const licenses = JSON.parse(strFromU8(engine["licenses.json"]));
if (!Array.isArray(licenses.assets)) throw new Error("Engine ZIP licenses.json is invalid.");
if (Object.keys(engine).some((path) => path.startsWith("lang/"))) {
  throw new Error("Engine ZIP contains a lang/ directory.");
}
if (Object.keys(language).some((path) => !path.startsWith("lang/english/"))) {
  throw new Error("Language ZIP contains a path outside lang/english/.");
}
const content = JSON.parse(strFromU8(language["lang/english/pick_sequence.json"]));
if (!Array.isArray(content) || content.length !== 3) throw new Error("Packaged content is incomplete.");
for (const [word, imageName] of [["dip", "dip"], ["cab", "cab"], ["flag", "flag_green"]]) {
  if (!engine[`assets/images/${imageName}.svg`]) {
    throw new Error(`Engine ZIP lacks the ${word} reward image (${imageName}.svg).`);
  }
}

console.log(`ZIP integrity passed: ${allPaths.length} disjoint files.`);
