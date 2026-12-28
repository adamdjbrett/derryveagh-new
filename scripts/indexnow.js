// Tell IndexNow search engines about every URL in the sitemap. Run after a deploy.
import fs from "node:fs";

const urlList = [...fs.readFileSync("_site/sitemap.xml", "utf8").matchAll(/<loc>([^<]+)/g)].map(([, url]) => url.replaceAll("&amp;", "&"));
const { origin, host } = new URL(urlList[0]);
const key = fs.readdirSync("_site").find((file) => /^[0-9a-f]{32}\.txt$/.test(file)).slice(0, -4);
const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `${origin}/${key}.txt`, urlList }),
});
console.log(`IndexNow: ${urlList.length} URLs, HTTP ${response.status}`);
if (!response.ok) process.exit(1);
