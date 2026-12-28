---
layout: archive
title: "Sitemap"
permalink: /sitemap/
author_profile: false
---

A list of all the posts and pages found on the site. For you robots out there is an [XML version](/sitemap.xml) available for digesting as well.

<h2>Pages</h2>
{% for post in collections.pages %}{% include archive-single.liquid %}{% endfor %}

<h2>Posts</h2>
{% for post in collections.blog reversed %}{% include archive-single.liquid %}{% endfor %}
