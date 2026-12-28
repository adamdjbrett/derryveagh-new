import fs from "node:fs";
import * as yaml from "js-yaml";
import Image from "@11ty/eleventy-img";
import { imageSizeFromFile } from "image-size/fromFile";
import { md, inline, text } from "./lib/markdown.js";
import { author, excerpt, graph, record, terms } from "./lib/content.js";
import { iso, longDate, parseDate, rfc822, zone } from "./lib/dates.js";
import { icon, sizeImages, toc } from "./lib/html.js";

const slug = (value) => String(value).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

export default function (config) {
  config.setLibrary("md", md);
  config.setLiquidOptions({ jekyllInclude: true, dynamicPartials: false, timezoneOffset: zone });
  config.addDataExtension("yml", (contents) => yaml.load(contents));
  config.addDateParsing(function (date) { return parseDate(date, this.page.inputPath); });
  config.addUrlTransform(({ url }) => (url.endsWith("/404.html") ? undefined : url.replace(/\.html$/, "")));
  config.addPassthroughCopy({ "src/static": "/" });
  config.addPassthroughCopy({ "node_modules/@ruffle-rs/ruffle/*.{js,wasm}": "ruffle-player" });
  config.addWatchTarget("src/_sass");
  config.ignores.add("src/static");

  const posts = (api) => api.getFilteredByGlob("src/_posts/**/*.md");
  config.addCollection("blog", posts);
  config.addCollection("pages", (api) => api.getAll().filter((p) => p.data.title && p.data.sitemap !== false && !p.inputPath.includes("/_posts/")).sort((a, b) => (a.url < b.url ? -1 : 1)));
  config.addCollection("redirects", (api) =>
    api.getAll().flatMap((p) => [p.data.redirect_from ?? []].flat().map((from) => ({ from, to: p.url }))));
  // Every indexable page, plus published PDFs and hand-made HTML files
  config.addCollection("sitemap_pages", (api) => [
    ...api.getAll().filter((p) => p.data.sitemap !== false && !p.inputPath.includes("/_posts/")).map((p) => p.url),
    ...fs.globSync("**/*.{pdf,htm,html}", { cwd: "src/static", exclude: ["yandex_*"] }).sort().map((file) => encodeURI(`/${file}`)),
  ]);
  // Every image, with its name_tn.jpg thumbnail, if it has one, attached instead of listed on its own
  config.addCollection("images", () => {
    const files = new Set(fs.globSync("images/**/*.*", { cwd: "src/static" }).sort());
    const entry = (file) => file && { path: encodeURI(`/${file}`), name: file.split("/").at(-1) };
    const thumb = (file) => file.replace(/(\.\w+)$/, "_tn$1");
    const thumbs = new Set([...files].map(thumb).filter((file) => files.has(file)));
    return [...files].filter((file) => !thumbs.has(file)).map((file) => ({ ...entry(file), thumb: entry(thumbs.has(thumb(file)) && thumb(file)) }));
  });
  for (const key of ["categories", "tags"]) {
    config.addCollection(`by_${key}`, (api) => {
      const groups = new Map();
      for (const post of posts(api)) for (const term of terms(post.data[key])) groups.set(term, [post, ...(groups.get(term) ?? [])]);
      return [...groups].map(([name, items]) => ({ name, items })).sort((a, b) => b.items.length - a.items.length);
    });
  }

  config.addFilter("markdownify", inline);
  config.addFilter("markdown", (value) => md.render(value ?? ""));
  config.addFilter("text", text);
  config.addFilter("slug", slug);
  config.addFilter("terms", (value) => terms(value).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())));
  config.addFilter("iso", iso);
  config.addFilter("long_date", longDate); // Liquid's own date filter is a day off when the clocks change
  config.addFilter("rfc822", rfc822);
  config.addFilter("absolute", (url, site) => new URL(url, site.url).href);
  config.addFilter("absolute_urls", (html, site) => html // many feed readers ignore xml:base
    .replace(/ srcset="[^"]*"/g, (set) => set.replaceAll(", /", `, ${site.url}/`))
    .replace(/="\/(?!\/)/g, `="${site.url}/`));
  config.addFilter("excerpt", excerpt);
  config.addFilter("author", author);
  config.addFilter("record", record);
  config.addFilter("graph", graph);
  config.addFilter("minutes", (html) => Math.floor(text(html.replaceAll("<", " <")).split(/\s+/).length / 200));
  config.addFilter("trim_dashes", (value) => value.replace(/-+/g, "-").replace(/^-|[-.]+$/g, ""));
  config.addFilter("toc", toc);
  config.addFilter("atom_id", (url) => url.replace(/\/$/, "")); // Jekyll's entry ids had no trailing slash
  config.addFilter("without", (items, url) => items.filter((item) => item.url !== url));
  config.addFilter("json", (value) => JSON.stringify(value ?? "").replaceAll("<", "\\u003c"));

  config.addShortcode("icon", icon);
  config.addAsyncShortcode("picture", async (src, alt, sizes, eager) => {
    const images = await Image(`src/static${src}`, { formats: ["avif", "webp"], widths: [400, 640, 960, 1280, 1920], outputDir: "_site/img/", urlPath: "/img/" });
    return Image.generateHTML(images, { alt: alt ?? "", sizes, decoding: "async", ...(eager ? { loading: "eager", fetchpriority: "high" } : { loading: "lazy" }) });
  });

  // The old thumbnails are small; offer a 400px copy of the full image to sharp screens when it has the same shape.
  // Letterboxed thumbnails (site.thumb_letterbox) keep their box and black bars.
  config.addAsyncShortcode("thumb", async (src, thumb, alt, letterbox) => {
    const file = `src/static${decodeURI(src ?? "")}`;
    const large = src?.startsWith("/") && /\.(webp|jpe?g|png)$/i.test(src) && fs.existsSync(file)
      && (await Image(file, { formats: ["webp"], widths: [400], outputDir: "_site/img/", urlPath: "/img/" })).webp[0];
    const small = large && (await imageSizeFromFile(`src/static${decodeURI(thumb)}`));
    const same = small && Math.abs((small.width * large.height) / (small.height * large.width) - 1) < 0.03;
    const srcset = (same || (small && letterbox)) && large.width > small.width ? ` srcset="${encodeURI(thumb)} ${small.width}w, ${large.url} ${large.width}w" sizes="(max-width: 37.5em) 150px, 200px"${same ? "" : ` style="aspect-ratio: ${small.width} / ${small.height}; object-fit: contain; background: #000"`}` : "";
    return `<img src="${thumb}"${srcset} alt="${md.utils.escapeHtml(alt ?? "")}">`;
  });

  // Archive preview: 150px wide, the usual thumbnail size, from a 300px copy so it stays sharp on phones.
  // A thumbnail that already exists is used as it is.
  config.addAsyncShortcode("preview", async (src, thumb) => {
    const file = `src/static${decodeURI(thumb ?? src)}`;
    const small = !thumb && /\.(webp|jpe?g|png)$/i.test(file)
      ? (await Image(file, { formats: ["webp"], widths: [300], sharpWebpOptions: { quality: 60 }, outputDir: "_site/img/", urlPath: "/img/" })).webp[0]
      : { ...(await imageSizeFromFile(file).catch(() => null)), url: thumb ?? src };
    if (!small.width) return ""; // not an image
    const width = Math.min(150, thumb ? small.width : Math.floor(small.width / 1.5));
    return `<img src="${small.url}" width="${width}" height="${Math.round((width * small.height) / small.width)}" alt="" loading="lazy" decoding="async">`;
  });

  config.addTransform("images", function (html) {
    return this.page.outputPath?.endsWith(".html") ? sizeImages(html, "src/static") : html;
  });

  config.setServerOptions({ showAllHosts: false });
  return {
    dir: { input: "src", includes: "_includes", layouts: "_layouts", data: "../_data", output: "_site" },
    templateFormats: ["md", "liquid"],
  };
}
