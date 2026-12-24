import { memo, useEffect, useRef, useState } from "react"
import { made } from "./thumbs.ts"

/** The first frame, shrunk, so thousands of photos don't fill the memory */
async function makeThumb(file: File): Promise<string> {
  try {
    const bitmap = await createImageBitmap(file, { resizeWidth: 320, resizeQuality: "medium" })
    const canvas = document.createElement("canvas")
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0)
    bitmap.close()
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.8))
    if (blob) return URL.createObjectURL(blob)
  } catch {
    // SVG and a few other kinds can't be shrunk this way
  }
  return URL.createObjectURL(file)
}

const Thumb = memo(({ id, file, ending }: { id: string; file: File; ending: string }) => {
  const box = useRef<HTMLSpanElement>(null)
  const [url, setUrl] = useState(made.get(id))
  const isPicture = file.type.startsWith("image/")

  useEffect(() => {
    if (!isPicture || made.has(id)) return
    let gone = false
    const seen = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return
      seen.disconnect()
      const picture = await makeThumb(file)
      if (made.has(id)) URL.revokeObjectURL(picture)
      else made.set(id, picture)
      if (!gone) setUrl(made.get(id))
    })
    seen.observe(box.current!)
    return () => {
      gone = true
      seen.disconnect()
    }
  }, [id, file, isPicture])

  return (
    <span className="thumb" ref={box}>
      {url ? <img src={url} alt="" draggable={false} onError={() => setUrl(undefined)} /> : <span className="thumb__kind">{ending.slice(1, 6).toUpperCase() || "FILE"}</span>}
    </span>
  )
})

export default Thumb
