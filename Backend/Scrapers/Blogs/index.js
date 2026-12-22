import { mkdir, writeFile } from "node:fs/promises";
import puppeteer from "puppeteer";
import { scrape } from "./scrape.js";
import { sites } from "./sites.js";

const browser = await puppeteer.launch();
await mkdir("extractedData", { recursive: true });

// One blog changing its layout shouldn't stop the others
for (const site of sites) {
  try {
    const posts = await scrape(browser, site);
    if (!posts.length) throw new Error("no posts found, so its layout may have changed");
    await writeFile(`extractedData/${site.name}.json`, JSON.stringify(posts, null, 2) + "\n");
    console.log(`${site.name}: saved ${posts.length} posts`);
  } catch (error) {
    console.error(`${site.name}: ${error.message}`);
    process.exitCode = 1;
  }
}

await browser.close();
