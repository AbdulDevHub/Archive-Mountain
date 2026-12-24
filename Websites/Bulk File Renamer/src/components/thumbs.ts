/** Small pictures already made, by file id. They stay valid after a rename. */
export const made = new Map<string, string>()

export function forgetThumbs(ids: Iterable<string>) {
  for (const id of ids) {
    const url = made.get(id)
    if (url) URL.revokeObjectURL(url)
    made.delete(id)
  }
}
