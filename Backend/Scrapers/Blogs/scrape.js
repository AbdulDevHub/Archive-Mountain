const LIMIT = 3;

// Returns the newest posts on a blog's page as [{ title, url }]
export async function scrape(browser, { url, post, title }) {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(post);

  const posts = await page.$$eval(
    post,
    (links, title) =>
      links.map((link) => ({
        title: (title ? link.querySelector(title) : link)?.innerText.trim(),
        url: link.href,
      })),
    title
  );
  await page.close();

  const seen = new Set();
  return posts
    .filter((p) => p.title && !seen.has(p.url) && seen.add(p.url))
    .slice(0, LIMIT);
}
