export default {
  layout: "single",
  author_profile: true,
  sidebar: { nav: "sidebar-blog" },
  read_time: true,
  share: true,
  related: true,
  permalink: "{% for category in categories %}{{ category | slug }}/{% endfor %}{{ page.fileSlug | trim_dashes }}/index.html",
};
