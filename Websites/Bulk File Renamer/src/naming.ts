// Works out new names. Nothing here touches a file.
import { findBadName } from "./renameInPlace.ts"
import type { Item, Rule } from "./types.ts"

export const EMPTY_RULE: Rule = {
  kind: "new",
  base: "",
  start: 1,
  numbers: "brackets",
  digits: 1,
  before: "",
  after: "",
  find: "",
  swap: "",
  casing: "title",
}

/** The same choices with the words cleared, ready for the next group */
export const clearedRule = (rule: Rule): Rule => ({ ...rule, base: "", before: "", after: "", find: "", swap: "", kind: rule.kind === "case" ? "new" : rule.kind })

/** "a.tar.gz" ends in ".gz"; ".gitignore" has no ending */
export function splitName(name: string): [base: string, ending: string] {
  const dot = name.lastIndexOf(".")
  return dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""]
}

/** The part of a planned name the person can type, and the ending the file keeps even when the rest is empty */
export function splitPlanned(planned: string, savedName: string): [base: string, ending: string] {
  const ending = splitName(savedName)[1]
  return planned.endsWith(ending) ? [planned.slice(0, planned.length - ending.length), ending] : [planned, ""]
}

const NOT_ALLOWED = /[<>:"/\\|?*]/g
export const cleaned = (text: string) => text.replace(NOT_ALLOWED, "")
export const hasNotAllowed = (rule: Rule) => [rule.base, rule.before, rule.after, rule.swap].some((text) => cleaned(text) !== text)

/** Whether the rule changes anything yet */
export function isActive(rule: Rule): boolean {
  if (rule.kind === "new") return cleaned(rule.base).trim() !== ""
  if (rule.kind === "add") return cleaned(rule.before + rule.after) !== ""
  if (rule.kind === "replace") return rule.find !== ""
  return true
}

function numbered(base: string, n: number, { numbers, digits }: Rule): string {
  const number = String(n).padStart(digits, "0")
  if (numbers === "brackets") return `${base} (${number})`
  return base + { space: " ", dash: " - ", underscore: "_" }[numbers] + number
}

const titleCase = (text: string) => text.toLowerCase().replace(/(^|[\s_\-([])(\p{L})/gu, (_, gap: string, letter: string) => gap + letter.toUpperCase())

/** The name the rule gives one file. `index` counts the files the rule covers; a single file gets no number. */
export function applyRule(rule: Rule, name: string, index: number, count: number): string {
  if (!isActive(rule)) return name
  const [base, ending] = splitName(name)
  switch (rule.kind) {
    case "new": {
      const wanted = cleaned(rule.base).trim()
      return (count === 1 ? wanted : numbered(wanted, rule.start + index, rule)) + ending
    }
    case "add":
      return cleaned(rule.before) + base + cleaned(rule.after) + ending
    case "replace": {
      // Upper and lower case count as the same, and the typed text is never read as a pattern
      const pattern = new RegExp(rule.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu")
      return base.replace(pattern, () => cleaned(rule.swap)) + ending
    }
    case "case":
      return (rule.casing === "title" ? titleCase(base) : rule.casing === "lower" ? base.toLowerCase() : base.toUpperCase()) + ending
  }
}

/** The name every file would get, by id. Only ticked files follow the rule. */
export function planNames(items: Item[], ticked: Set<string>, rule: Rule): Map<string, string> {
  const covered = items.filter((item) => ticked.has(item.id) && item.typed === undefined)
  const plan = new Map(items.map((item) => [item.id, item.typed ?? item.name]))
  covered.forEach((item, i) => plan.set(item.id, applyRule(rule, item.name, i, covered.length)))
  return plan
}

/**
 * What is wrong with the planned names, by id. Unticked files in an opened folder keep their names, so those are taken,
 * and so are `others`: names in the folder that aren't on the list.
 */
export function findProblems(items: Item[], ticked: Set<string>, plan: Map<string, string>, others: string[] = []): Map<string, string> {
  const problems = new Map<string, string>()
  const users = new Map<string, number>()
  const count = (name: string) => users.set(name.toLowerCase(), (users.get(name.toLowerCase()) ?? 0) + 1)
  others.forEach(count)
  for (const item of items) {
    if (ticked.has(item.id)) count(plan.get(item.id)!)
    else if (item.handle) count(item.savedName)
  }
  for (const item of items) {
    if (!ticked.has(item.id)) continue
    const name = plan.get(item.id)!
    if (splitPlanned(name, item.savedName)[0].trim() === "") problems.set(item.id, "The name is empty")
    else if (name !== item.savedName && findBadName([name])) problems.set(item.id, "Windows doesn't allow this name")
    else if (users.get(name.toLowerCase())! > 1) problems.set(item.id, "Another file has this name")
  }
  return problems
}

/** A new order with `ids` lifted out and put back before position `at` of what is left */
export function moveTo<T extends { id: string }>(items: T[], ids: Set<string>, at: number): T[] {
  const moving = items.filter((item) => ids.has(item.id))
  const rest = items.filter((item) => !ids.has(item.id))
  const index = Math.max(0, Math.min(at, rest.length))
  return [...rest.slice(0, index), ...moving, ...rest.slice(index)]
}

export function sortItems(items: Item[], by: "name" | "date", down: boolean): Item[] {
  const sign = down ? -1 : 1
  return items.toSorted((a, b) => sign * (by === "name" ? a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }) : a.file.lastModified - b.file.lastModified))
}
