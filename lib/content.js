import { day, parseDate } from "./dates.js";
import { inline, text } from "./markdown.js";

export const terms = (value) => (Array.isArray(value) ? value : String(value ?? "").split(" ")).filter(Boolean).map(String);

// Front matter wins. With excerpt_separator set: everything before <!--more-->, or the whole post. Otherwise the first paragraph.
export function excerpt(entry) {
  if (entry.data.excerpt) return entry.data.excerpt;
  if (!entry.inputPath.includes("/_posts/")) return "";
  const html = entry.templateContent ?? "";
  return entry.data.excerpt_separator ? html.split("<!--more-->")[0] : html.split("</p>")[0];
}

export function author({ author, authors: list, author_uncredited }, site, authors) {
  if (author_uncredited) return null;
  const key = author || list?.[0];
  const person = authors?.[key] ?? (key || site.author);
  const name = person.name ?? person;
  const own = name === site.author.name;
  return { name, own, url: own ? (site.author.uri ?? site.author.url) : (person.url ?? person.uri), type: person.type ?? "Person", email: own ? site.author.email : person.email };
}

export function record(entry, site, authors) {
  const { data } = entry;
  const post = entry.inputPath.includes("/_posts/");
  const image = data.header?.overlay_image ?? data.header?.image ?? data.header?.teaser ?? site.og_image ?? site.teaser ?? site.logo;
  const summary = text(data.description ? inline(data.description) : excerpt(entry));
  return {
    post,
    title: text(inline(data.title ?? site.title)),
    url: new URL(entry.url, site.url).href,
    author: author(data, site, authors),
    description: summary,
    keywords: post && terms(data.tags).length ? terms(data.tags) : undefined,
    published: post ? day(entry.date) : undefined,
    modified: day(parseDate(data.last_modified_at ?? data.last_modified)?.toJSDate()),
    image: image && new URL(image, site.url).href,
  };
}

export function graph(entry, site, project) {
  const home = `${site.url}/`;
  const ref = (node) => ({ "@id": node["@id"] });
  const { organization, creator, umbrella, sites } = project;
  const self = `${home}#project`;
  const isUmbrella = self === umbrella["@id"];
  const nodes = [
    { "@id": `${home}#website`, "@type": "WebSite", name: site.title, url: home, inLanguage: site.locale, description: site.description,
      creator: ref(creator), publisher: ref(organization), sponsor: ref(organization), about: { "@id": self }, genre: "Digital humanities", isAccessibleForFree: true },
    { "@id": self, "@type": "ResearchProject", name: isUmbrella ? umbrella.name : sites.find((s) => s.url === home).name, url: home, description: site.description, keywords: site.keywords,
      founder: ref(creator), sponsor: ref(organization), subjectOf: { "@id": `${home}#website` },
      parentOrganization: isUmbrella ? undefined : ref(umbrella),
      subOrganization: isUmbrella ? sites.map((s) => ({ "@id": `${s.url}#project`, "@type": "ResearchProject", ...s })) : undefined },
    ...(isUmbrella ? [] : [umbrella]),
    organization,
    creator,
  ];
  if (entry) nodes.push({
    "@id": `${entry.url}#metadata`, "@type": entry.post ? "BlogPosting" : "WebPage", name: entry.title, url: entry.url, identifier: entry.url,
    inLanguage: site.locale, isPartOf: { "@id": `${home}#website` }, publisher: ref(organization),
    author: entry.author ? (entry.author.own ? ref(creator) : { "@type": entry.author.type, name: entry.author.name, url: entry.author.url }) : undefined,
    headline: entry.post ? entry.title : undefined, description: entry.description || undefined,
    keywords: entry.keywords, datePublished: entry.published, dateModified: entry.modified, image: entry.image,
  });
  return { "@context": "https://schema.org", "@graph": nodes };
}
