---
title: 'Blog'
permalink: /blog/
---

<ul>
{%- for post in collections.blog reversed %}
<li><h2><a href="{{ post.url }}">{{ post.data.title | markdownify }}</a></h2></li>
{%- endfor %}
</ul>
