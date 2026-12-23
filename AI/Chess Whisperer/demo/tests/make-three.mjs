// Makes vendor/three.js again with only the THREE.* names the demo uses. Run from the repo root after `npm install` in Gallery:
// node "AI/Chess Whisperer/demo/tests/make-three.mjs"
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const demo = fileURLToPath(new URL("../", import.meta.url)), gallery = fileURLToPath(new URL("../../../../Gallery/", import.meta.url));
const { rolldown } = await import(pathToFileURL(createRequire(gallery + "package.json").resolve("rolldown")));
const code = readdirSync(demo).filter((f) => f.endsWith(".js")).map((f) => readFileSync(demo + f, "utf8")).join("\n");
const names = [...new Set([...code.matchAll(/THREE\.(\w+)/g)].map((m) => m[1]))].sort();
const entry = gallery + ".three-entry.js";
writeFileSync(entry, `export { ${names.join(", ")} } from "three";\n`);
try {
  const bundle = await rolldown({ input: entry });
  await bundle.write({ file: demo + "vendor/three.js", format: "esm", minify: true });
} finally {
  rmSync(entry);
}
console.log(`${names.length} names, ${Math.round(readFileSync(demo + "vendor/three.js").length / 1024)} KB`);
