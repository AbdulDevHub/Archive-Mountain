// Run with: node --test "Websites/Discord Thread Extractor/tests/"
import assert from "node:assert/strict"
import { test } from "node:test"
import { format, readMessages, simplify } from "../extract.js"

const ana = { id: "1", username: "ana_01", global_name: "Ana" }
const ben = { id: "2", username: "ben", global_name: null }
const msg = (id, author, content, minute, more = {}) => ({ id, type: 0, author, content, timestamp: `2026-03-01T12:${String(minute).padStart(2, "0")}:00.000Z`, mentions: [], ...more })
const all = { format: "text", dates: false, replies: true, extras: true, events: true, bots: true }
const run = (list, options = {}) => format(simplify(readMessages(JSON.stringify(list))), { ...all, ...options })

test("puts messages in time order and joins runs by one person", () => {
  assert.equal(run([msg("12", ana, "two", 1), msg("11", ana, "one", 0), msg("13", ben, "hi", 2)]), "Ana:\none\ntwo\n\nben:\nhi")
})

test("joins several pasted pages without repeats, keeping the edited copy", () => {
  const a = JSON.stringify([msg("11", ana, "old", 0), msg("12", ben, "b", 9)])
  const b = JSON.stringify([msg("11", ana, "new", 0, { edited_timestamp: "2026-03-01T13:00:00Z" })])
  const list = readMessages(`${a}\n\n${b}`)
  assert.deepEqual(list.map((m) => m.content), ["new", "b"])
})

test("reads search results and brackets inside strings", () => {
  const text = JSON.stringify({ total_results: 1, messages: [[msg("11", ana, 'a ] } " [ tricky \\', 0)]] })
  assert.equal(readMessages(text)[0].content, 'a ] } " [ tricky \\')
})

test("turns mentions, emoji, channels and times into words", () => {
  const out = run([msg("11", ben, "<@1> see <#5> <:party:99> <@&7> <@404>", 0, { mentions: [ana] })])
  assert.equal(out, "ben:\n@Ana see #channel :party: @role @someone")
})

test("keeps replies, files, stickers, link previews and reactions", () => {
  const out = run([
    msg("12", ben, "", 1, {
      type: 19,
      referenced_message: msg("11", ana, "the plan", 0),
      attachments: [{ filename: "map.png", url: "https://cdn/map.png" }],
      sticker_items: [{ name: "Wave" }],
      embeds: [{ title: "Trail", description: "Long walk" }],
      reactions: [{ emoji: { id: null, name: "👍" }, count: 3 }],
    }),
  ])
  assert.equal(out, "ben:\nReplying to Ana: the plan\nLink preview: Trail — Long walk\nSticker: Wave\nReactions: 👍 3\nFile: map.png https://cdn/map.png")
})

test("shows events, and can hide events and bots", () => {
  const list = [msg("11", ana, "", 0, { type: 7 }), msg("12", { ...ben, bot: true }, "beep", 1), msg("13", ana, "hey", 2)]
  assert.equal(run(list), "* Ana joined the server\n\nben:\nbeep\n\nAna:\nhey")
  assert.equal(run(list, { events: false, bots: false }), "Ana:\nhey")
})

test("includes forwarded messages and polls", () => {
  const out = run([msg("11", ana, "", 0, { message_snapshots: [{ message: { content: "from afar" } }], poll: { question: { text: "Lunch?" }, answers: [{ poll_media: { text: "Yes" } }, { poll_media: { text: "No" } }] } })])
  assert.equal(out, "Ana:\nForwarded: from afar\nPoll: Lunch? (Yes / No)")
})

test("explains what is wrong with bad input", () => {
  assert.throws(() => readMessages("hello"), /No Discord messages/)
  assert.throws(() => readMessages('[{"id": "1"'), /stops part way/)
  assert.throws(() => readMessages('{"message": "401: Unauthorized", "code": 0}'), /No Discord messages/)
})

test("makes JSON and Markdown", () => {
  const list = [msg("11", ana, "hi", 0)]
  assert.equal(JSON.parse(run(list, { format: "json" }))[0].author, "Ana")
  assert.equal(run(list, { format: "markdown" }), "**Ana**\n\nhi")
})

test("a thread's opening message is shown in full, as its own message", () => {
  const long = "word ".repeat(40).trim()
  const out = run([msg("21", ana, "", 1, { type: 21, referenced_message: msg("20", ana, long, 0) })])
  assert.equal(out, `Ana:\n${long}`)
})
