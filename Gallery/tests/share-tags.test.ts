import { describe, expect, it } from "vitest"
// @ts-expect-error plain JavaScript build tool without types
import { addShareTags } from "../tools/add-share-tags.mjs"

const project = {
  name: "UNO",
  description: 'Cards & "friends" for $1',
  href: "Websites/My Game/index.html",
  image: "Websites/My Game/Screenshot.png",
}

describe("addShareTags", () => {
  it("adds every missing tag with full, encoded links", () => {
    const html = addShareTags("<head><title>x</title></head>", project)
    expect(html).toContain('<meta name="description" content="Cards &amp; &quot;friends&quot; for $1.">')
    expect(html).toContain('content="https://archive-mountain.netlify.app/Websites/My%20Game/Screenshot.png"')
    expect(html.match(/<meta/g)).toHaveLength(8)
  })

  it("keeps tags the page already has, in any quote style", () => {
    const html = addShareTags("<head><meta content='mine' name='description'><meta property=og:title content=Mine></head>", project)
    expect(html.match(/name=["']description/g)).toHaveLength(1)
    expect(html).not.toContain('property="og:title"')
    expect(html).toContain('property="og:image"')
  })

  it("changes nothing when run twice", () => {
    const once = addShareTags("<head></head>", project)
    expect(addShareTags(once, project).match(/<meta/g)).toHaveLength(8)
  })
})
