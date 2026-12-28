import MarkdownIt from "markdown-it";
import attrs from "markdown-it-attrs";

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

// Same heading ids as kramdown's GFM parser, so old #fragments keep working.
function headingIds(md) {
  md.core.ruler.push("heading_ids", ({ tokens }) => {
    const seen = {};
    tokens.forEach((token, i) => {
      if (token.type !== "heading_open" || token.attrGet("id")) return;
      const id = tokens[i + 1].children.map((child) => child.content).join("").trimStart().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- \t]/gu, "").replace(/[ \t]/g, "-");
      const count = (seen[id] = (seen[id] ?? -1) + 1);
      token.attrSet("id", count ? `${id}-${count}` : id);
    });
  });
}

// Kramdown's line breaks (two trailing backslashes) and its dashes and ellipses.
function kramdownText(md) {
  md.core.ruler.before("block", "line_breaks", (state) => { state.src = state.src.replace(/[ \t]*\\\\[ \t]*(?=\n<!--|\n[ \t]*\n|\s*$(?![\s\S]))/g, "").replace(/\\\\[ \t]*$/gm, "\\"); });
  md.core.ruler.at("replacements", ({ tokens }) => {
    for (const { children } of tokens) for (const token of children ?? []) {
      if (token.type === "text") token.content = token.content.replaceAll("---", "—").replaceAll("--", "–").replaceAll("...", "…");
    }
  });
}

export const md = new MarkdownIt({ html: true, typographer: true })
  .use(attrs, { leftDelimiter: "{:", rightDelimiter: "}" })
  .use(kramdownText)
  .use(headingIds);

export const inline = (value) => md.renderInline(String(value ?? ""));

export const text = (html) => decode(String(html ?? "").replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<\/?(?:a|b|cite|em|i|span|strong|sub|sup|u)\b[^>]*>/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
