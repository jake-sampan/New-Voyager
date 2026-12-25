// node check.js: fails if a built page has a broken link, a missing file or #id, a photo without alt or size, or a non-WebP photo.
const fs = require('fs'), path = require('path'), D = path.join(__dirname, 'dist');
const BASE = process.env.BASE || '/', bad = [], used = new Set(), html = {};
for (const f of fs.readdirSync(D, { recursive: true })) if (f.endsWith('.html')) html[f.replaceAll('\\', '/')] = fs.readFileSync(path.join(D, f), 'utf8');
for (const [f, h] of Object.entries(html)) {
  const say = m => bad.push(`${f}: ${m}`);
  const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  ids.filter((x, i) => ids.indexOf(x) !== i).forEach(x => say(`duplicate id ${x}`));
  for (const [t] of h.matchAll(/<img\b[^>]*>/g)) { if (!/\salt="/.test(t)) say(`no alt: ${t}`); if (!/\swidth="\d/.test(t)) say(`no size: ${t}`); }
  const refs = [...h.matchAll(/\s(?:href|src|poster|data-src|data-src-s|data-clip|content)="([^"]*)"/g)].map(m => m[1]).concat([...h.matchAll(/srcset="([^"]+)"/g)].flatMap(m => m[1].split(',').map(s => s.trim().split(' ')[0])));
  [...h.matchAll(/data-(?:img|zoom)="([^"]+)"/g)].forEach(m => refs.push(`${BASE}img/${m[1]}-s.webp`, `${BASE}img/${m[1]}.webp`));
  for (const r of refs) {
    if (/\.(jpe?g|png|gif|avif)$/.test(r)) say(`not WebP: ${r}`);
    if (r.startsWith('#') ? r.length > 1 && !ids.includes(r.slice(1)) : false) say(`no target ${r}`);
    if (!r.startsWith('/')) continue;
    const [p, hash] = r.split('#'), file = path.posix.join('', p.split('?')[0].slice(BASE.length)), full = /\.\w+$/.test(file) ? file : path.posix.join(file, 'index.html');
    if (!fs.existsSync(path.join(D, full))) { say(`missing ${r}`); continue; }
    if (full.startsWith('img/')) used.add(full.slice(4));
    if (hash && !fs.readFileSync(path.join(D, full), 'utf8').includes(`id="${hash}"`)) say(`no target ${r}`);
  }
}
const js = fs.readFileSync(path.join(D, 'site.js'), 'utf8'); [...js.matchAll(/"?img"?:"([\w-]+)"/g)].forEach(m => used.add(m[1] + '-s.webp'));
if (process.argv[2] === '--unused') console.log(fs.readdirSync(path.join(D, 'img')).filter(f => !used.has(f)).join('\n'));
console.log(bad.length ? [...new Set(bad)].join('\n') : `ok: ${Object.keys(html).length} pages, ${used.size} image files`);
process.exit(bad.length ? 1 : 0);
