// Turns Discord's own message JSON into readable text. No page code here, so it can be tested on its own.

/** Discord message types that are events rather than something a person wrote */
const EVENTS = {
  1: (m) => `added ${nameOf(m.mentions?.[0])}`,
  2: (m) => `removed ${nameOf(m.mentions?.[0])}`,
  3: () => "started a call",
  4: (m) => `renamed the channel to "${m.content}"`,
  5: () => "changed the channel icon",
  6: () => "pinned a message",
  7: () => "joined the server",
  8: () => "boosted the server",
  18: (m) => `started a thread: ${m.content}`,
}

/** Pasted text → messages, oldest first, without repeats. Several responses can be pasted one after another. */
export function readMessages(text) {
  const found = new Map()
  for (const value of readJsonValues(text)) collect(value, found)
  if (!found.size) throw new Error("No Discord messages found. Copy the whole response of a request named “messages”.")
  return [...found.values()].sort((a, b) => time(a) - time(b) || compareIds(a.id, b.id))
}

/** Splits text such as `[…] […]` into its JSON values */
function readJsonValues(text) {
  const values = []
  let depth = 0
  let start = -1
  let inString = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inString) {
      if (c === "\\") i++
      else if (c === '"') inString = false
    } else if (c === '"' && depth) inString = true
    else if (c === "[" || c === "{") {
      if (depth++ === 0) start = i
    } else if ((c === "]" || c === "}") && depth && --depth === 0) {
      try {
        values.push(JSON.parse(text.slice(start, i + 1)))
      } catch {
        throw new Error(`Part ${values.length + 1} isn't complete JSON. Copy that response again.`)
      }
    }
  }
  if (depth) throw new Error("The text stops part way through. Copy the whole response again.")
  return values
}

const isMessage = (v) => v && typeof v === "object" && typeof v.id === "string" && v.author && "content" in v

/** Finds messages in a plain list, a search result (lists inside lists) or an object that wraps them */
function collect(value, found) {
  if (isMessage(value)) {
    // A later copy may be the edited one
    const known = found.get(value.id)
    if (!known || (value.edited_timestamp ?? "") >= (known.edited_timestamp ?? "")) found.set(value.id, value)
  } else if (Array.isArray(value)) value.forEach((v) => collect(v, found))
  else if (value && typeof value === "object") for (const key of ["messages", "first_message", "most_recent_messages"]) if (value[key]) collect(value[key], found)
}

const time = (m) => Date.parse(m.timestamp) || 0
const compareIds = (a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0) // ids are too long for numbers

export function nameOf(user) {
  return user?.member?.nick || user?.nick || user?.global_name || user?.username || "Unknown"
}

/** Everyone seen in the messages, so <@123> can become @Name */
function peopleIn(messages) {
  const people = new Map()
  for (const m of messages) for (const user of [m.author, ...(m.mentions ?? []), m.referenced_message?.author]) if (user?.id) people.set(user.id, nameOf(user))
  return people
}

function readable(content, people) {
  return (content ?? "")
    .replace(/<@!?(\d+)>/g, (_, id) => `@${people.get(id) ?? "someone"}`)
    .replace(/<@&\d+>/g, "@role")
    .replace(/<#\d+>/g, "#channel")
    .replace(/<a?:(\w+):\d+>/g, ":$1:")
    .replace(/<\/([^:>]+):\d+>/g, "/$1")
    .replace(/<t:(-?\d+)(?::\w)?>/g, (_, seconds) => formatDate(new Date(seconds * 1000)))
    .trim()
}

const pad = (n) => String(n).padStart(2, "0")
const formatDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const formatTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
const formatDate = (d) => `${formatDay(d)} ${formatTime(d)}`

const short = (text, length = 80) => {
  const line = text.replace(/\s+/g, " ").trim()
  return line.length > length ? `${line.slice(0, length - 1).trimEnd()}…` : line
}

/** One plain object per message: the shape used by every output format */
export function simplify(messages) {
  const people = peopleIn(messages)
  return messages.map((message) => {
    // A thread starts with an empty type 21 message that points at the real first one
    const m = message.type === 21 && message.referenced_message ? message.referenced_message : message
    const forwarded = (m.message_snapshots ?? []).map((s) => s.message).filter(Boolean)
    const parts = [m, ...forwarded]
    const replied = m.referenced_message
    return {
      id: m.id,
      author: nameOf(m.author),
      bot: Boolean(m.author.bot),
      date: m.timestamp ?? null,
      edited: Boolean(m.edited_timestamp),
      event: EVENTS[m.type]?.(m) ?? null,
      text: EVENTS[m.type] ? "" : [readable(m.content, people), ...forwarded.map((f) => `Forwarded: ${readable(f.content, people)}`)].filter(Boolean).join("\n"),
      replyTo: replied ? { author: nameOf(replied.author), text: short(readable(replied.content, people)) || "an attachment" } : null,
      files: parts.flatMap((p) => p.attachments ?? []).map((a) => ({ name: a.filename, url: a.url })),
      stickers: (m.sticker_items ?? []).map((s) => s.name),
      embeds: parts
        .flatMap((p) => p.embeds ?? [])
        .map((e) => ({ title: e.title ?? e.author?.name ?? null, text: e.description ? short(readable(e.description, people), 280) : null, url: e.url ?? null }))
        .filter((e) => e.title || e.text),
      poll: m.poll ? { question: m.poll.question?.text ?? "Poll", answers: (m.poll.answers ?? []).map((a) => a.poll_media?.text ?? "") } : null,
      reactions: (m.reactions ?? []).map((r) => ({ emoji: r.emoji?.id ? `:${r.emoji.name}:` : r.emoji?.name, count: r.count })),
    }
  })
}

/**
 * @param items from simplify()
 * @param {{format: "text"|"markdown"|"json", dates: boolean, replies: boolean, extras: boolean, events: boolean, bots: boolean}} options
 */
export function format(items, options) {
  const shown = items.filter((i) => (options.events || !i.event) && (options.bots || !i.bot))
  if (options.format === "json") return JSON.stringify(shown, null, 2)

  const md = options.format === "markdown"
  const blocks = []
  let day = null
  let previous = null
  for (const item of shown) {
    const date = item.date ? new Date(item.date) : null
    if (options.dates && date && formatDay(date) !== day) {
      day = formatDay(date)
      blocks.push(md ? `## ${day}` : `--- ${day} ---`)
      previous = null
    }
    const stamp = options.dates && date ? formatTime(date) : ""
    if (item.event) {
      blocks.push(md ? `*${item.author} ${item.event}*` : `* ${item.author} ${item.event}`)
      previous = null
      continue
    }

    const lines = []
    if (options.replies && item.replyTo) lines.push(`${md ? "> " : ""}Replying to ${item.replyTo.author}: ${item.replyTo.text}`)
    if (item.text) lines.push(item.text + (item.edited && options.extras ? " (edited)" : ""))
    if (options.extras) {
      for (const e of item.embeds) lines.push(`Link preview: ${[e.title, e.text].filter(Boolean).join(" — ")}`)
      for (const s of item.stickers) lines.push(`Sticker: ${s}`)
      if (item.poll) lines.push(`Poll: ${item.poll.question} (${item.poll.answers.join(" / ")})`)
      if (item.reactions.length) lines.push(`Reactions: ${item.reactions.map((r) => `${r.emoji} ${r.count}`).join(", ")}`)
    }
    for (const f of item.files) lines.push(md ? `[${f.name}](${f.url})` : `File: ${f.name} ${options.extras ? f.url : ""}`.trimEnd())
    if (!lines.length) continue // nothing to show, such as a sticker when extras are off

    // Messages sent in a row by one person, within 7 minutes, share a heading as they do in Discord
    const joins = previous?.author === item.author && date && previous.date && date - previous.date < 7 * 60_000 && !item.replyTo
    const body = lines.join(md ? "\n\n" : "\n")
    if (joins) blocks[blocks.length - 1] += (md ? "\n\n" : "\n") + body
    else blocks.push(md ? `**${item.author}**${stamp ? ` ${stamp}` : ""}\n\n${body}` : `${stamp ? `[${stamp}] ` : ""}${item.author}:\n${body}`)
    previous = { author: item.author, date }
  }
  return blocks.join("\n\n")
}
