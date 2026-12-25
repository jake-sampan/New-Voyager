# New Voyager

Front end for the new Voyager superyacht charter site. Built for design approval first, then for the WordPress and Elementor build.

## Run it

Needs Node 20 or newer. There is nothing to install.

```
node build.js
node check.js
python -m http.server 8140 --directory dist
```

`build.js` writes the site to `dist/`. `check.js` fails on broken links, missing files, photos without alt text or size, and photos that are not WebP.
If the site will not sit at the root of a domain, set `BASE`, for example `BASE=/preview/`, for both commands.

Every push to `main` builds, checks and publishes the preview at https://jake-sampan.github.io/New-Voyager/.

## Where things are

- `src/content.js`: all copy, places, rates and questions
- `src/pages.js`: page templates
- `public/site.css`, `public/site.js`: styles and behavior
- `public/img`: photos, WebP only. `name.webp` is the large size and `name-s.webp` the small one
- `tools/`: scripts that fetched the photos and made the coastline map
- `docs/to-confirm.md`: facts to confirm and old addresses to redirect

## Before launch

- Set `ENDPOINT` in `public/site.js`. Until then the forms send nothing and say so.
- Every page has `noindex` while this is a preview.

Coastline: Natural Earth, public domain. Fonts: Marcellus and Inter, SIL Open Font License.
