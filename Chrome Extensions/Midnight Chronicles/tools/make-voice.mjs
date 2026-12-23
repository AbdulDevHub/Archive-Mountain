// Builds voice/ from tools/voice-worker.js: the worker with the Kokoro library inside, and the ONNX
// Runtime files it loads. An extension may not load code from the internet, so all of it ships here.
// Only needed to move to a newer voice library:
//   npm install --no-save kokoro-js@1.2.1 esbuild && node tools/make-voice.mjs
import { build } from "esbuild"
import { copyFileSync } from "node:fs"

await build({
  entryPoints: ["tools/voice-worker.js"],
  outfile: "voice/tts-worker.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "chrome120",
  minify: true,
  legalComments: "none",
  // The runtime's "external wasm" entry: its .mjs and .wasm load from voice/ (wasmPaths in the worker).
  conditions: ["onnxruntime-web-use-extern-wasm"],
  logLevel: "info",
})
for (const f of ["ort-wasm-simd-threaded.jsep.mjs", "ort-wasm-simd-threaded.jsep.wasm"]) copyFileSync(`node_modules/onnxruntime-web/dist/${f}`, `voice/${f}`)
