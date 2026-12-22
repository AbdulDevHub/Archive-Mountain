import { BadFile, compress, decompress, isHuf } from "./huffman.js"

/** Works on whole files away from the page, so the page never freezes */
onmessage = async ({ data: file }) => {
  try {
    const data = new Uint8Array(await file.arrayBuffer())
    const size = data.length
    if (isHuf(data)) {
      const { name, data: out, counts, lengths, packed } = decompress(data)
      postMessage({ restored: true, name, size, out, counts, lengths, packed, head: out.slice(0, 120) }, [out.buffer])
    } else {
      const { file: out, counts, lengths, packed } = compress(data, file.name)
      postMessage({ name: file.name, size, out, counts, lengths, packed, head: data.slice(0, 120) }, [out.buffer])
    }
  } catch (error) {
    postMessage({ error: error instanceof BadFile ? error.message : "This file couldn't be read. It may be too big for your browser" })
  }
}
