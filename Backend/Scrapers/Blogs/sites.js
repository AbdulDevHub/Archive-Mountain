// The blogs to read. `post` matches one post's link; `title` finds its name inside the link (optional).
export const sites = [
  { name: "joshwcomeau", url: "https://www.joshwcomeau.com", post: "article > a[href]" },
  { name: "swizec", url: "https://swizec.com/blog", post: 'a[href*="/blog/"]' },
  { name: "overreacted", url: "https://overreacted.io", post: 'a[href]:has(h2)', title: "h2" },
];
