import type { MovableHandle } from "./renameInPlace.ts"

export interface Item {
  id: string
  file: File
  /** Set when the file came from an opened folder, so it can be renamed where it is */
  handle?: MovableHandle
  /** The name the file really has right now */
  savedName: string
  /** The name it has in the list so far; the rule below works on this one */
  name: string
  /** Typed by hand for this file only, so the rule leaves it alone */
  typed?: string
}

export type SortBy = "name" | "date" | "custom"

export type RuleKind = "new" | "add" | "replace" | "case"

export interface Rule {
  kind: RuleKind
  base: string
  start: number
  /** Where the number goes: "Photo (1)", "Photo 1", "Photo - 1", "Photo_1" */
  numbers: "brackets" | "space" | "dash" | "underscore"
  digits: 1 | 2 | 3
  before: string
  after: string
  find: string
  swap: string
  casing: "title" | "lower" | "upper"
}
