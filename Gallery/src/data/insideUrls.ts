/** Where the page pictures live. Kept apart from inside.ts so the browser bundle doesn't carry all of inside.json. */
export const pageUrl = (slug: string, page: number) => `/inside/${slug}/${page}.webp`
