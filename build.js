// node build.js -> dist/. Set BASE=/sub/path/ when the site is not served from a domain root.
const fs = require('fs'), path = require('path');
const { pages, coastFile, ids, places, base } = require('./src/pages.js');
const out = path.join(__dirname, 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(__dirname, 'public'), out, { recursive: true });
fs.writeFileSync(out + '/img/coast.svg', coastFile);
const js = fs.readFileSync(out + '/site.js', 'utf8');
fs.writeFileSync(out + '/site.js', `const IDEAS=${JSON.stringify(ids)},PLACES=${JSON.stringify(places)};\n` + js);
for (const { path: p, html } of pages) {
  const file = path.join(out, p === '404' ? '404.html' : path.join(p, 'index.html'));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
// Old Wix addresses that merge into a page. On WordPress these become permanent redirects.
const moved = { 'destinations-overview': 'destinations', 'events-and-experiences': 'experiences', seafair: 'events-and-experiences/seafair', 'events-and-experiences/weddings-engagements': 'weddingsengagements', 'events-and-experiences/seattle-puget-sound': 'seattlepugetsound', 'copy-of-seattle-puget-sound': 'events-and-experiences/san-juans-to-alaska' };
for (const [from, to] of Object.entries(moved)) {
  fs.mkdirSync(path.join(out, from), { recursive: true });
  fs.writeFileSync(path.join(out, from, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Moved</title><meta name="robots" content="noindex"><link rel="canonical" href="${base}${to}/"><meta http-equiv="refresh" content="0;url=${base}${to}/"><a href="${base}${to}/">This page has moved</a>`);
}
console.log(pages.length, 'pages,', Object.keys(moved).length, 'redirects');
