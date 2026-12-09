// Copies the vendored OFL fonts out of @fontsource-variable packages into fonts/.
// Run once after: npm install --no-save @fontsource-variable/literata @fontsource-variable/fraunces @fontsource-variable/inter
import { copyFile, mkdir } from "node:fs/promises"

const base = "node_modules/@fontsource-variable"
const files = {
  "literata.woff2": `${base}/literata/files/literata-latin-opsz-normal.woff2`,
  "literata-italic.woff2": `${base}/literata/files/literata-latin-opsz-italic.woff2`,
  "fraunces.woff2": `${base}/fraunces/files/fraunces-latin-opsz-normal.woff2`,
  "fraunces-italic.woff2": `${base}/fraunces/files/fraunces-latin-opsz-italic.woff2`,
  "inter.woff2": `${base}/inter/files/inter-latin-wght-normal.woff2`,
}
await mkdir("fonts", { recursive: true })
for (const [name, src] of Object.entries(files)) await copyFile(src, `fonts/${name}`)
console.log("Fonts copied to fonts/")
