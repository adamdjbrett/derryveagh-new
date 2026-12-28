// Fails when a URL the site has ever published, or any internal link, is missing from _site.
import fs from "node:fs";
import path from "node:path";

const root = "_site";
const files = new Set(fs.globSync("**/*", { cwd: root }).map((file) => `/${file}`.normalize("NFC")));
const missing = fs.readFileSync("scripts/urls.txt", "utf8").trim().split("\n").filter((url) => !files.has(url.normalize("NFC")));
const known = new Set(fs.readFileSync("scripts/known-broken.txt", "utf8").trim().split("\n"));
const exists = (url) => ["", ".html", "index.html", "/index.html"].some((end) => files.has(url + end) && !fs.statSync(root + url + end).isDirectory());
const decode = (value) => value.replaceAll("&amp;", "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const origin = fs.readFileSync(`${root}/robots.txt`, "utf8").match(/Sitemap: (https:\/\/[^/]+)/)[1];

const broken = new Set();
const ids = new Map();
const pages = [...files].filter((file) => file.endsWith(".html")).map((file) => [file, fs.readFileSync(root + file, "utf8")]);
for (const [file, html] of pages) ids.set(file, new Set([...html.matchAll(/\s(?:id|name)="([^"]*)"/g)].map(([, id]) => decode(id))));
for (const [file, html] of pages) {
  const words = html.replace(/<(script|style)\b.*?<\/\1>/gs, "").replace(/<[^>]+>/g, " ");
  if (/\\(?=\s|$)/.test(words)) broken.add(`stray backslash in ${file}`);
  const refs = [...html.matchAll(/\s(?:href|src|poster|data-flash)="([^"]*)"/g)].map(([, ref]) => decode(ref));
  for (const [, set] of html.matchAll(/\ssrcset="([^"]*)"/g)) refs.push(...set.split(",").map((part) => part.trim().split(" ")[0]));
  const page = new URL(file.replace(/index\.html$/, ""), origin);
  for (const ref of refs) {
    if (!URL.canParse(ref, page)) { broken.add(`${ref} (invalid)`); continue; }
    const url = new URL(ref, page);
    if (url.origin !== origin) continue;
    let target = url.pathname;
    try { target = decodeURIComponent(target); } catch {}
    target = target.normalize("NFC");
    if (!exists(target)) broken.add(target);
    else if (url.hash && url.hash !== "#top") {
      const doc = ids.get(target) ?? ids.get(`${target}index.html`) ?? ids.get(`${target}/index.html`);
      if (doc && !doc.has(decodeURIComponent(url.hash.slice(1)))) broken.add(target + decodeURIComponent(url.hash));
    }
  }
}
const unexpected = [...broken].filter((url) => !known.has(url)).sort();
for (const url of missing) console.error(`missing URL: ${url}`);
for (const url of unexpected) console.error(`broken link: ${url}`);
console.log(`${files.size} files, ${pages.length} pages: ${missing.length} missing URLs, ${unexpected.length} broken links`);
process.exit(missing.length || unexpected.length ? 1 : 0);
