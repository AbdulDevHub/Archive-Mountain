import type { MovableHandle } from "./renameInPlace.ts"

export interface FileItem {
  id: string
  originalFile: File
  /** Set when the file came from Open Folder, so it can be renamed where it is */
  handle?: MovableHandle
  originalName: string
  currentName: string
  nameWithoutExt: string
  extension: string
  size: number
  dateModified: number
  isRenamed: boolean
  order: number
}

export type SortMode = "name" | "date" | "custom"
export type SortDirection = "asc" | "desc"
