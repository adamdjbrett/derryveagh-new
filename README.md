# Archival Version of [derryveagh.com](https://derryveagh.com)

[![Deploy to xmit](https://github.com/adamdjbrett/derryveagh-new/actions/workflows/xmit-deploy.yml/badge.svg)](https://github.com/adamdjbrett/derryveagh-new/actions/workflows/xmit-deploy.yml)

## Build this site

Needs Node 24.

```sh
npm ci
npm run dev     # http://localhost:8080
npm run build   # _site, with the Pagefind index
npm test        # every published URL still exists, no broken links, no stray backslashes
```

- `_data/`: site settings, navigation, authors, and the facts shared by the four Then and Now sites (`project.yml`)
- `src/_posts`, `src/_pages`: the writing. Dates are New York time.
- `src/static`: copied to the site root as is (images, media, Flash, `xmit.toml`)
- `src/feeds`: feeds, sitemap, `humans.txt`, `credits.txt`, `robots.txt`, metadata files
- `src/_sass`: Minimal Mistakes, compiled and inlined in each page
- `scripts/urls.txt`: every URL that must keep working. Add to it, never remove.

To retire a URL, add `redirect_from: /old-url/` to the page that replaces it. Embed Flash with
`{% include flash src="/swf/home.swf" width="550" height="400" %}`; Ruffle loads when a reader presses play.

The deploy workflow needs the `XMIT_KEY` secret. With `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ZONE_ID` it also purges the Cloudflare cache.

hosted on [xmit.co](https://xmit.co)
archive of derryveagh.com

# To Do
  - fix colors
  - gallery cover images
  - redirects
  - footer (all four sites)

### Options
I can do a sidebar but on mobile it really pushes the content down where it isn’t visible

### Done
- add videos
  - home.swf done
  - home3.swf done
  - allfilm.swf broken
  - slideshow.swf broken
- image archive index
    - add config.yml
    - use image-archive template
## Colors
  - Background: Dark Brown \#130F0C
  - Alt: sidebar Brown \#292212
  - Title: Green \#004F2F
  - Accent: Orange \#004F2F
  - Alt: Brown \#B9B195

  - Font color: \#af916
  - Link color: \#676C4D

## missing
  - Thatching Matters
