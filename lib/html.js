import fs from "node:fs";
import path from "node:path";
import Image from "@11ty/eleventy-img";
import { imageSizeFromFile } from "image-size/fromFile";

// Font Awesome 5 class names stay in use for brand colors; the files use the current names.
const renamed = { "calendar-alt": "calendar-days", "map-marker-alt": "location-dot", "file-alt": "file-lines" };
const styles = { fas: "solid", far: "regular", fab: "brands", fa: "solid" };
const icons = new Map();

export function icon(classes) {
  if (!icons.has(classes)) {
    const [style, ...rest] = classes.split(" ");
    const name = rest.at(-1).slice(3);
    const file = renamed[name] ?? name.replace(/^(.+)-square$/, "square-$1");
    const svg = fs.readFileSync(`node_modules/@fortawesome/fontawesome-free/svgs/${styles[style]}/${file}.svg`, "utf8");
    const [, box] = svg.match(/viewBox="([^"]+)"/);
    icons.set(classes, `<svg class="fa-icon ${classes}" viewBox="${box}" aria-hidden="true">${svg.match(/<path.*(?=<\/svg>)/s)[0]}</svg>`);
  }
  return icons.get(classes);
}

const sizes = new Map();
async function size(file) {
  if (!sizes.has(file)) sizes.set(file, await imageSizeFromFile(file).catch(() => null));
  return sizes.get(file);
}

// Give local images their dimensions (no layout shift), lazy-load all but the first in the content,
// and offer smaller WebP copies of large ones.
export async function sizeImages(html, root) {
  let seen = 0;
  const parts = html.split(/(<img\b[^>]*>)/);
  for (let i = 1; i < parts.length; i += 2) {
    if (parts[i - 1].includes('class="page__content')) seen = 0;
    const tag = parts[i];
    const src = tag.match(/\ssrc="(\/[^"]+)"/)?.[1];
    if (!src || /\swidth=/.test(tag)) continue;
    const dimensions = await size(path.join(root, decodeURI(src)));
    let attrs = dimensions ? ` width="${dimensions.width}" height="${dimensions.height}"` : "";
    if (dimensions?.width > 640 && /\.(jpe?g|png|webp)$/i.test(src) && !/\ssrcset=/.test(tag)) {
      const { webp } = await Image(path.join(root, decodeURI(src)), { formats: ["webp"], widths: [400, 800, 1280], outputDir: "_site/img/", urlPath: "/img/" });
      attrs += ` srcset="${webp.map((copy) => copy.srcset).join(", ")}" sizes="(max-width: 48em) 100vw, 50em"`;
    }
    if (!/\sloading=/.test(tag) && seen++) attrs += ' loading="lazy" decoding="async"';
    parts[i] = tag.replace("<img", `<img${attrs}`);
  }
  return parts.join("");
}

// Nested contents list from the headings of rendered HTML.
export function toc(html) {
  const headings = [...html.matchAll(/<h([1-6])[^>]*\sid="([^"]+)"[^>]*>(.*?)<\/h\1>/gs)];
  let out = "";
  const open = [];
  for (const [, level, id, label] of headings) {
    while (open.length && open.at(-1) > level) { out += "</li></ul>"; open.pop(); }
    if (open.at(-1) === level) out += "</li>";
    else { out += open.length ? "<ul>" : '<ul class="toc__menu">'; open.push(level); }
    out += `<li><a href="#${id}">${label.replace(/<[^>]+>/g, "")}</a>`;
  }
  return out + "</li></ul>".repeat(open.length);
}
