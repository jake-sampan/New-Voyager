const C = require('./content.js'), sizes = require('../tools/sizes.json'), coast = require('fs').readFileSync(__dirname + '/../tools/coast.txt', 'utf8');
const base = process.env.BASE || '/';
const u = p => base + (p ? p.replace(/(#|$)/, m => p.startsWith('#') ? m : '/' + m) : '');
const esc = s => s.replace(/&(?!\w+;)/g, '&amp;').replace(/"/g, '&quot;');
const story = id => C.stories.find(s => s.id === id), place = id => [...C.places, C.alaska].find(p => p.id === id);
const rooms = C.decks.flatMap(([deck, list]) => list.map(r => ({ ...r, deck }))), room = id => rooms.find(r => r.id === id);
const go = id => u(place(id)?.path || story(id)?.path || 'events');

function img(name, { sizes: sz = '100vw', cls = '', eager = false } = {}) {
  if (!C.alt[name] || !sizes[name]) throw Error('photo needs alt text or a size: ' + name);
  const [w, h] = sizes[name], s = Math.round(w * Math.min(1, 800 / Math.max(w, h)));
  return `<img src="${base}img/${name}.webp" srcset="${base}img/${name}-s.webp ${s}w, ${base}img/${name}.webp ${w}w" sizes="${sz}" width="${w}" height="${h}" alt="${esc(C.alt[name])}"${cls && ` class="${cls}"`}${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
}
const cap = id => `<figcaption><a href="${u('onboardexperience#' + id)}">${room(id).name}</a></figcaption>`;
const add = (id, label = 'Save this idea') => `<button class="btn quiet" type="button" data-add="${id}">${label}</button>`;
const askLink = (id, label) => `<a class="btn" href="${u('plan')}?ask=${id}">${label}</a>`;

/* ---------- map ---------- */
const rad = Math.PI / 180, merc = a => Math.log(Math.tan(Math.PI / 4 + a * rad / 2)) / rad;
const X = l => (l + 138) * 100, Y = a => (merc(59.8) - merc(a)) * 100;
const coastFile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1740 2290"><path id="c" d="${coast}"/></svg>`;
function map([w, n, e, s], pins, cls) {
  const x = X(w), y = Y(n), W = X(e) - x, H = Y(s) - y, pct = (v, o, d) => ((v - o) / d * 100).toFixed(2) + '%';
  return `<div class="map ${cls}" style="aspect-ratio:${W.toFixed(0)}/${H.toFixed(0)}"><svg viewBox="${[x, y, W, H].map(v => v.toFixed(1)).join(' ')}" aria-hidden="true"><use href="${base}img/coast.svg#c"/></svg>${pins.map(p => `<a class="pin ${p.side || 'r'}" style="left:${pct(X(p.at[1]), x, W)};top:${pct(Y(p.at[0]), y, H)}" href="${p.href}"${p.id ? ` data-pin="${p.id}"` : ''}><i>${p.n || ''}</i><span>${p.label}</span></a>`).join('')}</div>`;
}

/* ---------- shell ---------- */
const mega = {
  Yacht: ['onboardexperience', 'The Yacht', 'See the whole yacht', 'aerial-bc', C.decks.map(([d, l]) => [d, l.map(r => ['onboardexperience#' + r.id, r.name, '', r.imgs[0]])])],
  Destinations: ['destinations', 'Destinations', 'All destinations on the map', 'sucia', [
    ['Washington', ['seattle', 'sanjuans']], ['British Columbia', ['bc', 'desolation']], ['Further north', ['alaska']]].map(([h, ids]) => [h, ids.map(i => { const p = place(i); return [p.path, i === 'desolation' ? 'Desolation Sound' : p.title, p.short, p.img]; })])],
  Experiences: ['experiences', 'Experiences', 'All experiences', 'sunset-yacht', [
    ['On the water', ['sunset', 'laketour']], ['Food and rest', ['brunch', 'dinner', 'spa']], ['Celebrations', ['weddings', 'dock']]].map(([h, ids]) => [h, ids.map(i => { const s = story(i); return [s.path, s.title, s.short, s.img]; })])],
};
const plain = [['events', 'Events'], ['about', 'About'], ['faq', 'Pricing & FAQs']];
const nav = here => Object.entries(mega).map(([k, [p, name, all, pic, cols]]) => `<li class="has-mega"><a href="${u(p)}"${here === p ? ' aria-current="page"' : ''}>${name}</a><button type="button" aria-expanded="false" aria-controls="mega-${k}" aria-label="Show ${name} menu"></button>
<div class="mega" id="mega-${k}"><div class="wrap mega-in"><div class="mega-cols">${cols.map(([h, l]) => `<div><p class="label">${h}</p><ul>${l.map(([lp, t, d, i]) => `<li><a href="${u(lp)}" data-img="${i}">${esc(t)}${d && `<small>${esc(d)}</small>`}</a></li>`).join('')}</ul></div>`).join('')}</div>
<figure class="mega-pic">${img(pic, { sizes: '340px' }).replace(/ srcset="[^"]*"/, '').replace('.webp', '-s.webp')}</figure><a class="mega-all" href="${u(p)}">${all}</a></div></div></li>`).join('') + plain.map(([p, t]) => `<li><a href="${u(p)}"${here === p ? ' aria-current="page"' : ''}>${esc(t)}</a></li>`).join('');

const logo = `<a class="logo" href="${u('')}" aria-label="Voyager home"><img src="${base}img/mark.webp" alt="" width="23" height="34"><span>Voyager</span></a>`;
const planLink = `<a class="btn plan" href="${u('plan')}" data-plan>Plan a charter</a>`;

function shell({ path, title, desc, body, over = false, noindex = false, cls = '' }) {
  const { phone, tel, email } = C.site;
  return `<!doctype html>
<html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex"><!-- staging: remove at launch${noindex ? ', except on this page' : ''} -->
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<link rel="icon" href="${base}img/mark.webp"><link rel="preload" href="${base}fonts/marcellus.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}site.css"><script src="${base}site.js" defer></script></head>
<body class="${over ? 'over ' : ''}${cls}" data-base="${base}">
<a class="skip" href="#main">Skip to content</a>
<header class="top"><nav class="wrap bar" aria-label="Main">${logo}<ul class="links">${nav(path)}</ul>${planLink}<button class="menu-btn" type="button" aria-haspopup="dialog">Menu</button></nav></header>
<dialog class="drawer" aria-label="Menu"><div class="bar">${logo}<button class="menu-close" type="button">Close</button></div>
${Object.values(mega).map(([p, name, all, , cols]) => `<details${here(path, p, cols)}><summary>${name}</summary><ul><li><a href="${u(p)}">${all}</a></li>${cols.flatMap(c => c[1]).map(l => `<li><a href="${u(l[0])}"${l[0] === path ? ' aria-current="page"' : ''}>${esc(l[1])}</a></li>`).join('')}</ul></details>`).join('')}
${[...plain, ['contact', 'Contact']].map(([p, t]) => `<a class="row" href="${u(p)}"${p === path ? ' aria-current="page"' : ''}>${esc(t)}</a>`).join('')}
<div class="drawer-end">${planLink}<a href="tel:${tel}">${phone}</a></div></dialog>
<main id="main">${body}</main>
<div class="toast" role="status" hidden></div>
<footer class="foot"><div class="wrap"><div class="foot-top"><div>${logo}<p>Private yacht charters from Seattle, through the San Juans and British Columbia to Southeast Alaska.</p></div>
<ul><li><a href="${u('onboardexperience')}">The Yacht</a></li><li><a href="${u('destinations')}">Destinations</a></li><li><a href="${u('experiences')}">Experiences</a></li><li><a href="${u('events')}">Events</a></li></ul>
<ul><li><a href="${u('about')}">About & crew</a></li><li><a href="${u('faq')}">Pricing & FAQs</a></li><li><a href="${u('plan')}">Plan a charter</a></li><li><a href="${u('contact')}">Contact</a></li></ul>
<address><a href="tel:${tel}">${phone}</a><a href="mailto:${email}">${email}</a><span>Lake Union, Seattle</span></address></div>
<div class="foot-end"><span>© ${new Date().getFullYear()} Voyager Expeditions LLC</span><a href="${u('privacy')}">Privacy</a></div></div></footer>
</body></html>`;
}
const here = (path, p, cols) => p === path || cols.some(c => c[1].some(l => l[0] === path)) ? ' open' : '';

/* ---------- shared blocks ---------- */
const head = (title, intro, extra = '', crumb = '') => `<section class="wrap head">${crumb}<h1>${esc(title)}</h1><div class="head-side"><p class="lead">${esc(intro)}</p>${extra}</div></section>`;
const crumb = (p, t) => `<a class="back" href="${u(p)}">${t}</a>`;
const facts = f => `<dl class="facts">${Object.entries(f).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const card = (s, sz = '(max-width:700px) 92vw, 44vw') => `<a class="card" href="${u(s.path)}">${img(s.img, { sizes: sz })}<h3>${esc(s.title)}</h3><p>${esc(s.short)}</p></a>`;
const talk = (h = 'Start with a conversation', p = 'Tell us roughly what you have in mind. John will get back to you personally about dates, the route and a quote.') => `<section class="wrap talk"><h2>${h}</h2><div><p>${p}</p><p class="acts">${planLink}<a href="tel:${C.site.tel}">Call ${C.site.phone}</a></p></div></section>`;
const gallery = list => list.length ? `<section class="wrap gallery n${list.length}" aria-label="Photographs">${list.map(n => `<button type="button" data-zoom="${n}" aria-label="Enlarge: ${esc(C.alt[n])}">${img(n, { sizes: '(max-width:700px) 60vw, 33vw' })}</button>`).join('')}</section>` : '';

const pages = [];
const page = o => pages.push({ ...o, html: shell(o) });

/* ---------- home ---------- */
page({ path: '', over: true, cls: 'home', title: 'Voyager | Private yacht charters in Seattle and the Pacific Northwest', desc: 'Charter Voyager, a crewed Ocean Alexander 90R, from Seattle to the San Juan Islands, British Columbia, Desolation Sound and Southeast Alaska.',
  body: `<section class="hero"><video muted loop playsinline preload="none" poster="${base}video/hero.webp" data-src="${base}video/hero.mp4" data-src-s="${base}video/hero-720.mp4" aria-hidden="true"></video>
<div class="wrap hero-in"><div><p class="kicker"><span>Rated 4.9/5</span> 2026 LuxLife Award Winner</p><h1>Private yacht charters in the Pacific Northwest</h1></div><div class="hero-end"><p>Seattle, the San Juans, Victoria, Desolation Sound and Alaska, aboard one very comfortable yacht with a crew who know the way.</p><p class="acts"><a class="btn light" href="${u('plan')}" data-plan>Plan a charter</a><a href="${u('destinations')}">See where we go</a><button class="pause" type="button" hidden>Pause video</button></p></div></div></section>

<section class="wrap welcome"><figure>${img('salon', { sizes: '(max-width:800px) 92vw, 58vw' })}${cap('salon')}</figure><div><h2>Your own yacht, and people to look after you</h2><p>Voyager is chartered to one group at a time. The captain, chef and crew plan the days around you, from what time breakfast appears to which cove you wake up in.</p><p>Bring up to twelve guests for a day or an evening. For longer trips, six can sleep aboard in three staterooms.</p><p><a href="${u('onboardexperience')}">Look around the yacht</a></p></div></section>

<section class="regions"><div class="wrap regions-in"><div class="regions-list"><h2>Where would you like to go?</h2><ul>${[...C.places, C.alaska].map((p, i) => `<li><a href="${u(p.path)}" data-region="${i}"><b>${esc(p.id === 'desolation' ? 'Desolation Sound' : p.title)}</b><span>${esc(p.short)}</span></a></li>`).join('')}</ul><p><a href="${u('destinations')}">Compare them on the map</a></p></div>
<div class="regions-pic" aria-hidden="true">${[...C.places, C.alaska].map((p, i) => img(p.lead && p.id !== 'desolation' && p.id !== 'seattle' ? p.lead : p.img, { sizes: '(max-width:900px) 100vw, 55vw', cls: i ? '' : 'on' }).replace(/alt="[^"]*"/, 'alt=""')).join('')}</div></div></section>

<section class="wrap ideas"><div class="ideas-lead">${(s => `<a class="card big" href="${u(s.path)}">${img(s.img, { sizes: '(max-width:900px) 92vw, 48vw' })}<h3>${s.title}</h3><p>${s.short}</p></a>`)(story('dinner'))}</div>
<div class="ideas-list"><h2>An evening, a morning or a celebration</h2><ul>${['sunset', 'brunch', 'spa', 'dock', 'weddings', 'laketour'].map(i => { const s = story(i); return `<li><a href="${u(s.path)}">${img(s.img, { sizes: '96px' }).replace(/alt="[^"]*"/, 'alt=""')}<span><b>${esc(s.title)}</b>${esc(s.short)}</span></a></li>`; }).join('')}</ul></div></section>

<section class="wrap season"><h2>Through the year</h2><ol>${C.calendar.map(e => `<li><a href="${story(e.id) ? u(story(e.id).path) : u('events') + '#' + e.id}"><span>${e.when}</span><b>${esc(e.title)}</b><span>${esc(e.where)}</span></a></li>`).join('')}</ol></section>

<section class="crew-band"><figure>${img('crew', { sizes: '(max-width:900px) 100vw, 50vw' })}</figure><div><blockquote><p>The owners of the boat are incredible hosts, John the knowledgeable captain and Bethany the incredible chef. It was a perfect day for our family.</p><footer>John P, Newport Beach, California</footer></blockquote><p><a href="${u('about')}">Meet the people behind Voyager</a></p></div></section>

<section class="insta"><div class="wrap insta-head"><h2>Follow along on Instagram</h2><p><a href="${C.instagram.url}" target="_blank" rel="noopener">@voyagersuperyacht</a> <button class="pause insta-pause" type="button" hidden>Pause</button></p></div><div class="insta-row"><ul>${C.instagram.posts.map(([n, p, clip]) => `<li><a href="${C.instagram.url}${p}"${clip ? ` data-clip="${base}video/${n}.mp4"` : ''} target="_blank" rel="noopener">${img(n, { sizes: '(max-width:980px) 168px, 20vw' })}</a></li>`).join('')}</ul></div></section>
${talk()}` });

/* ---------- yacht ---------- */
page({ path: 'onboardexperience', title: 'The Yacht | Voyager', desc: 'Look around Voyager, an Ocean Alexander 90R: Sky Lounge, salon, galley, three staterooms, Beach Club and more.',
  body: `${head('The yacht', 'Voyager is hull number one of Ocean Alexander’s Revolution series. She has big windows, three staterooms and somewhere comfortable to sit wherever you end up.')}
<figure class="wrap wide">${img('profile-inlet', { eager: true })}</figure>
<section class="wrap tour" aria-label="Rooms and decks"><div class="tour-nav"><h2>Look around</h2>${C.decks.map(([d, l]) => `<p class="label">${d}</p><ul>${l.map(r => `<li><a href="#${r.id}" data-room="${r.id}">${r.name}</a></li>`).join('')}</ul>`).join('')}</div>
<div class="tour-rooms">${rooms.map(r => `<article class="room" id="${r.id}" tabindex="-1"><div class="shots">${r.imgs.map((n, i) => `<button type="button" data-zoom="${n}" aria-label="Enlarge: ${esc(C.alt[n])}">${img(n, { sizes: i ? '180px' : '(max-width:900px) 92vw, 64vw' })}</button>`).join('')}</div><div class="room-text"><div><p class="label">${r.deck}</p><h3>${r.name}</h3></div><div><p>${r.text}</p><p class="has">${r.has.join(', ')}</p><p><a href="${go(r.idea)}">Goes well with ${esc(story(r.idea).title)}</a></p></div></div></article>`).join('')}<p class="tour-step" hidden><button type="button" class="btn quiet" data-step="-1">Previous room</button><button type="button" class="btn quiet" data-step="1">Next room</button></p></div></section>
<section class="wrap spec"><h2>The practical details</h2><div><dl class="facts tall"><div><dt>Day and evening</dt><dd>Up to 12 guests</dd></div><div><dt>Overnight</dt><dd>Up to 6 guests in 3 staterooms</dd></div><div><dt>Dining</dt><dd>8 in the salon, 8 on the main deck</dd></div><div><dt>Crew</dt><dd>Usually 3 or 4</dd></div><div><dt>Builder</dt><dd>Ocean Alexander, 90R Revolution</dd></div></dl></div>
<div><h3>Aboard for you to use</h3><ul class="ticks">${C.toys.map(t => `<li>${t}</li>`).join('')}</ul></div><div><h3>Arranged on request</h3><ul class="ticks"><li>Guest chef or extra crew</li><li>Spa therapists</li><li>Live music and decor</li><li>Seaplane and helicopter trips</li><li>A professional videographer</li></ul></div></section>
<p class="wrap credit">Some photographs courtesy of Ocean Alexander.</p>${talk('Come and see her', 'Ask about a day, an evening or a longer trip. If you have a room or a moment in mind, tell us and we will plan around it.')}` });

/* ---------- destinations ---------- */
page({ path: 'destinations', title: 'Destinations | Voyager yacht charters', desc: 'Compare Voyager’s cruising regions on a map: Seattle, the San Juan and Gulf Islands, British Columbia, Desolation Sound and Alaska.',
  body: `<section class="atlas"><div class="atlas-list"><h1>Destinations</h1><p class="lead">Everything here is reached from our home dock on Lake Union. The further north you go, the longer you will want.</p>
<div class="swap" role="group" aria-label="Show"><button type="button" aria-pressed="true" data-show="list">List</button><button type="button" aria-pressed="false" data-show="map">Map</button></div>
<ul class="places">${[...C.places, C.alaska].map(p => `<li data-place="${p.id}"><button type="button" class="find" data-find="${p.id}" aria-pressed="false">Show on map</button><a href="${u(p.path)}">${img(p.img, { sizes: '(max-width:900px) 92vw, 300px' })}<div><p class="label">${p.region}</p><h2>${esc(p.title)}</h2><p>${esc(p.short)}</p><p class="trip">${p.trip}</p></div></a></li>`).join('')}</ul></div>
<div class="atlas-map" id="map">${map([-137.6, 59.6, -121.2, 46.9], [...C.places, C.alaska].map(p => ({ id: p.id, at: p.at, side: p.side, href: u(p.path), label: esc(p.id === 'desolation' ? 'Desolation Sound' : p.id === 'alaska' ? 'Southeast Alaska' : p.title) })), 'big')}<div class="peek" aria-live="polite" hidden></div></div></section>
${talk('Not sure which?', 'Tell us how many days you have and what you enjoy. We will suggest a route.')}` });

for (const p of C.places) {
  const near = C.places.filter(x => x.id !== p.id).slice(0, 2), pins = p.stops.map((s, i) => [s, i + 1]).filter(([s]) => s[1]);
  const slug = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]+/g, '-');
  page({ path: p.path, title: `${p.title} yacht charters | Voyager`, desc: `${p.short} Explore the stops and plan a private charter aboard Voyager.`,
    body: `${head(p.title, p.intro, `<p class="acts">${askLink(p.id, p.ask)}${add(p.id)}</p>`, crumb('destinations', 'Destinations'))}
<figure class="wrap wide">${img(p.lead, { eager: true })}<figcaption>${C.alt[p.lead]}</figcaption></figure>
<div class="wrap guide"><nav class="guide-nav" aria-label="Places in this guide">${map(p.view, pins.map(([s, n]) => ({ at: s[1], n, label: esc(s[0]), href: '#' + slug(s[0]) })), 'small')}<ol>${p.stops.map(s => { const pin = pins.find(x => x[0] === s); return `<li><a href="#${slug(s[0])}">${pin ? pin[1] + ". " : ""}${esc(s[0])}</a></li>`; }).join('')}</ol></nav>
<div class="stops">${p.stops.map((s, i) => `<section class="stop${s[2] && s[2] !== p.lead ? '' : ' plain'}" id="${slug(s[0])}">${s[2] && s[2] !== p.lead ? img(s[2], { sizes: '(max-width:900px) 92vw, 40vw' }) : ''}<div><h2>${esc(s[0])}</h2><p>${esc(s[3])}</p></div></section>`).join('')}</div></div>
<section class="wrap pairs"><h2>Good with this trip</h2><div class="cards3">${p.pair.map(i => story(i) ? card(story(i)) : `<a class="card" href="${u('events')}#${i}">${img(C.calendar.find(e => e.id === i).img, { sizes: '(max-width:700px) 92vw, 30vw' })}<h3>${C.calendar.find(e => e.id === i).title}</h3><p>${C.calendar.find(e => e.id === i).text}</p></a>`).join('')}<a class="card" href="${u('onboardexperience#' + p.room)}">${img(room(p.room).imgs[0], { sizes: '(max-width:700px) 92vw, 30vw' })}<h3>${room(p.room).name}</h3><p>${room(p.room).text}</p></a></div></section>
<p class="wrap next">Nearby: ${near.map(n => `<a href="${u(n.path)}">${esc(n.title)}</a>`).join(' and ')}</p>
${talk('Dates and routes', 'Weather, tides and the season shape every route here. Tell us when you hope to travel and John will talk you through what works.')}` });
}

/* ---------- experiences and events ---------- */
const xs = C.stories.filter(s => s.kind === 'x');
page({ path: 'experiences', title: 'Experiences | Voyager yacht charters', desc: 'Sunset cruises, brunch, private dinners, spa days, weddings and parties aboard Voyager in Seattle and beyond.',
  body: `${head('Experiences', 'These are the days people ask for most. Take one as it is, combine two, or describe something we have not thought of.')}
<section class="wrap mosaic">${xs.map((s, i) => `<a class="card" href="${u(s.path)}">${img(s.img, { sizes: '(max-width:700px) 92vw, 50vw', eager: !i })}<h2>${esc(s.title)}</h2><p>${esc(s.short)}</p><p class="trip">${s.facts.Length}. ${s.facts.Guests}.</p></a>`).join('')}<a class="own" href="${u('plan')}"><h2>Something else entirely</h2><p>Whale watching, a company offsite, a family reunion, a film shoot. Tell us the idea in your own words.</p><span>Describe your idea</span></a></section>
<section class="wrap pairs"><h2>Going further</h2><div class="cards2">${card(story('alaska'))}<a class="card" href="${u('events')}">${img('opening-day', { sizes: '(max-width:700px) 92vw, 44vw' })}<h3>Seasonal events</h3><p>Opening Day, Seafair, fireworks and the holiday parade.</p></a></div></section>${talk()}` });

page({ path: 'events', title: 'Events on the water | Voyager', desc: 'Seafair, Independence Day, Opening Day, the Celebration of Light and holiday parades, seen from Voyager.',
  body: `${head('Events through the year', 'Some days are simply better from the water. Dates for the coming season are confirmed one at a time, so ask early and we will keep you posted.')}
<ol class="wrap agenda">${C.calendar.map(e => { const s = story(e.id); return `<li id="${e.id}">${img(e.img, { sizes: '(max-width:700px) 92vw, 34vw' })}<div><p class="label">${e.when}</p><h2>${s ? `<a href="${u(s.path)}">${esc(e.title)}</a>` : esc(e.title)}</h2><p class="trip">${esc(e.where)}</p></div><div><p>${esc(e.text)}</p><p class="acts">${s ? `<a href="${u(s.path)}">Read about ${esc(e.title)}</a>` : `<a href="${u('plan')}?ask=${e.id}">Ask about ${esc(e.title)}</a>`}</p></div></li>`; }).join('')}</ol>
${talk('Have a date in mind?', 'Birthdays, big games and visiting friends count as events too. Send us the date and we will tell you what is possible.')}` });

for (const s of C.stories) {
  const parent = { x: ['experiences', 'Experiences'], e: ['events', 'Events'], r: ['destinations', 'Destinations'] }[s.kind], others = C.stories.filter(o => o.kind === (s.kind === 'r' ? 'x' : s.kind) && o.id !== s.id), i = C.stories.indexOf(s);
  const rel = s.kind === 'e' ? [...others, story('sunset')] : [others[i % others.length], others[(i + 1) % others.length]];
  page({ path: s.path, title: `${s.title} | Voyager yacht charters`, desc: `${s.short} ${s.facts.Where}.`,
    body: `<section class="wrap opener"><div>${crumb(...parent)}<h1>${esc(s.title)}</h1><p class="lead">${esc(s.intro)}</p>${s.status ? `<p class="status">${s.status}</p>` : ''}${facts(s.facts)}<p class="acts">${askLink(s.id, s.ask)}${add(s.id)}</p></div><figure>${img(s.img, { eager: true, sizes: '(max-width:900px) 100vw, 50vw' })}</figure></section>
<section class="wrap telling${s.body.length > 3 ? ' many' : ''}">${s.body.map(([h, t, n]) => `<article>${img(n, { sizes: '(max-width:900px) 92vw, 45vw' })}<h2>${esc(h)}</h2><p>${esc(t)}</p></article>`).join('')}</section>
${s.id === 'weddings' ? '<p class="wrap credit">Some photographs courtesy of Balerina Films.</p>' : ''}
<section class="wrap suits"><h2>Who it suits</h2><ul>${s.good.map(g => `<li>${g}</li>`).join('')}</ul><div><p>You will probably spend most of it in the <a href="${u('onboardexperience#' + s.room)}">${room(s.room).name}</a>.${s.place ? ` The setting is usually <a href="${u(place(s.place).path)}">${esc(place(s.place).title)}</a>, though we can take it elsewhere.` : ' Read more about <a href="' + u('sanjuanislands') + '">the islands</a> and <a href="' + u('desolationsound') + '">Desolation Sound</a> along the route.'}</p></div></section>
${gallery(s.more)}<section class="wrap pairs"><h2>You might also like</h2><div class="cards2">${rel.map(r => card(r)).join('')}</div></section>${talk()}` });
}

/* ---------- about ---------- */
page({ path: 'about', title: 'About Voyager and her crew', desc: 'Meet the captain and crew of Voyager, read about the yacht and how we look after the waters we cruise.',
  body: `${head('The people aboard', 'Guests remember the whales and the sunsets. They tend to write to us about the crew.')}
<figure class="wrap wide">${img('crew', { eager: true })}</figure>
<section class="wrap essay"><h2>Your captain and crew</h2><div><p>Every trip begins with the captain, a U.S. Coast Guard licensed 200-ton Master who has taken Voyager from Puget Sound to Glacier Bay and through the fjords of Southeast Alaska.</p><p>Around the captain is a crew of three or four who cook, make the beds, launch the kayaks and remember how you take your coffee. Most of the photographs on this site are from our own trips and our guests’.</p></div></section>
<section class="wrap duo"><figure>${img('bow-morning', { sizes: '(max-width:800px) 92vw, 45vw' })}<figcaption><a href="${u('desolationsound')}">Desolation Sound</a></figcaption></figure><div><h2>We know these waters</h2><p>The crew cruise Seattle, the San Juans, Vancouver, Victoria, Desolation Sound and the Inside Passage season after season. That is how you learn which cove is sheltered in a south wind, and when to be through the rapids.</p><p><a href="${u('destinations')}">See where we go</a></p></div></section>
<section class="wrap duo flip"><figure>${img('salon-wide', { sizes: '(max-width:800px) 92vw, 45vw' })}${cap('salon')}</figure><div><h2>The yacht</h2><p>Voyager was the first of Ocean Alexander’s Revolution series and made her debut at the Fort Lauderdale International Boat Show. Power & Motoryacht called the 90R “a knockout combination of eye-catching looks, social spaces, luxury accommodations, and performance.”</p><p>Yachting magazine gave her eight pages in July 2022.</p><p><a href="${u('onboardexperience')}">Look around the yacht</a></p></div></section>
<section class="care"><div class="wrap essay"><h2>Looking after the coast</h2><div><p>We have cut out almost all single-use plastic, we compost and recycle aboard, and we cruise at fuel-efficient speeds. A large lithium battery system lets us switch off the generators for more than twelve hours a day. That is better for the whales and much quieter for you.</p><p>We buy carbon offsets for each trip through Cool Effect, support Wild Orca’s work with the Southern Resident killer whales, and have planted nearly 20,000 trees with The Nature Conservancy.</p><p>Each year we also donate trips and host events for local charities, including Woodland Park Zoo and Washington Autism Alliance.</p></div></div></section>
<section class="wrap essay"><h2>Recognition</h2><div><p>LUXlife and LTG have both recognized Voyager for three years running, including LUXlife’s Best Yacht Charter in America.</p><p>We are the exclusive yacht partner of the Four Seasons Hotel Seattle.</p></div></section>
${talk('Talk to John', 'John answers inquiries personally and would rather hear your idea than sell you a package.')}` });

/* ---------- pricing ---------- */
page({ path: 'faq', title: 'Charter pricing and FAQs | Voyager', desc: 'Voyager’s charter rates by length and season, what the fee includes, what it does not, and answers to common questions.',
  body: `${head('Pricing and questions', 'The fee depends on how long you are aboard and the time of year. Rates are for the whole yacht, not per person.', '<nav class="jump" aria-label="On this page"><a href="#rates">Rates</a><a href="#included">What is included</a><a href="#questions">Questions</a></nav>')}
<section class="wrap rates" id="rates"><table><caption>Starting rates in US dollars</caption><thead><tr><th scope="col">Charter</th><th scope="col">Low season<small>October to April</small></th><th scope="col">High season<small>May to September</small></th></tr></thead><tbody>${C.rates.map(([n, l, a, b]) => `<tr><th scope="row">${n}<small>${l}</small></th><td data-l="Low season">${a || '<span class="none">High season only</span>'}</td><td data-l="High season">${b}</td></tr>`).join('')}</tbody></table><p class="credit">Your quote may differ with the route, dates and requests. John confirms every price personally.</p></section>
<section class="wrap cover" id="included"><div><h2>The charter fee covers</h2><ul class="ticks"><li>The yacht</li><li>Captain and base crew</li><li>Itinerary planning</li><li>Internet and water toys</li></ul></div><div><h2>Budget separately for</h2><ul class="ticks"><li><b>Provisioning, about 30% of the fee.</b> This is an advance toward actual costs: fuel, harbor fees, food and drink, transfers, excursions, extra crew, decor and cleaning.</li><li><b>Crew gratuity, typically 15 to 20%.</b></li><li><b>Special requests.</b> A guest chef, live music or a videographer, for example.</li></ul></div></section>
<section class="wrap questions" id="questions">${C.faqs.map(([g, l]) => `<div><h2>${g}</h2><div>${l.map(([id, q, a]) => `<details id="${id}"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>`).join('')}</section>
${talk('Get a personal quote', 'Tell us the season, the size of your group and what you would like to do.')}` });

/* ---------- plan and contact ---------- */
const field = (id, label, type = 'text', more = '', hint = '') => `<div class="field"><label for="${id}">${label}</label>${type === 'area' ? `<textarea id="${id}" name="${id}" rows="5" ${more}></textarea>` : `<input id="${id}" name="${id}" type="${type}" ${more}>`}${hint && `<small id="${id}-hint">${hint}</small>`}<p class="err" id="${id}-err" hidden></p></div>`;
const opts = (name, type, list) => list.map(([v, t], i) => `<label class="opt"><input type="${type}" name="${name}" value="${v}"${type === 'radio' && !i ? ' checked' : ''}><span>${t}</span></label>`).join('');
const outcome = `<div class="problem" role="alert" tabindex="-1" hidden></div>`;
const trap = `<p class="trap" aria-hidden="true"><label>Leave this empty <input name="website" tabindex="-1" autocomplete="off"></label></p><input type="hidden" name="source">`;
page({ path: 'plan', title: 'Plan a charter | Voyager', desc: 'Send John your idea for a private charter aboard Voyager. A rough plan is enough.',
  body: `<div class="wrap planner"><section class="planner-side"><h1>Plan a charter</h1><p class="lead">A rough idea is enough. John reads every request and replies personally about timing, availability and a quote.</p><p>Prefer to talk? <a href="tel:${C.site.tel}">${C.site.phone}</a><br><a href="mailto:${C.site.email}">${C.site.email}</a></p><p class="credit">Sending this does not hold a date. If you leave the page, we keep your saved ideas until you close this tab, but not your contact details.</p></section>
<form class="inquiry" data-form="charter" action="mailto:${C.site.email}" method="post" enctype="text/plain" novalidate>${outcome}
<fieldset><legend>What are you interested in?</legend><div class="chosen" aria-live="polite"></div><div class="clash" role="group" aria-label="Choose a destination" hidden></div>
<div class="field"><label for="pick">Add a place, experience or event</label><select id="pick" name="interest"><option value="">Choose one, or skip this</option>${[['Places', 'place'], ['Experiences and events', 'idea']].map(([g, k]) => `<optgroup label="${g}">${Object.entries(C.ideas).filter(([, v]) => v[0] === k).map(([id, v]) => `<option value="${id}">${esc(v[1])}</option>`).join('')}</optgroup>`).join('')}</select></div>
${field('idea', 'Or describe it in your own words', 'area', '', 'Asking for suggestions is fine too.')}</fieldset>
<fieldset><legend>When?</legend><div class="opts">${opts('timing', 'radio', [['Flexible', 'I am flexible'], ['Rough window', 'I have a rough window'], ['Preferred date', 'I have a date in mind']])}</div>
<div data-when="Rough window" hidden>${field('window', 'Roughly when?', 'text', 'placeholder="For example, early September"')}</div><div data-when="Preferred date" hidden>${field('date', 'Preferred date', 'date', '', 'We will check availability and let you know.')}</div>
<div class="field"><label for="length">How long?</label><select id="length" name="length"><option>Not sure yet</option><option>Half day</option><option>Full day</option><option>One night or a weekend</option><option>About a week</option><option>Longer</option></select></div></fieldset>
<fieldset><legend>Who is coming?</legend><div class="two">${field('guests', 'Number of guests, roughly', 'number', 'min="1" max="200" inputmode="numeric"')}<div class="field"><label for="overnight">Sleeping aboard?</label><select id="overnight" name="overnight"><option>Not sure yet</option><option>No, day or evening only</option><option>Yes, overnight</option></select></div></div></fieldset>
<fieldset><legend>Anything we should arrange?</legend><p class="hint">These are requests. We will confirm what is possible and what it costs.</p><div class="opts">${opts('arrange', 'checkbox', [['Transport', 'Transport'], ['Guest chef', 'Guest chef'], ['Dietary needs', 'Dietary needs'], ['Music', 'Music'], ['Flowers and decor', 'Flowers and decor'], ['Spa therapists', 'Spa therapists']])}</div></fieldset>
<fieldset><legend>How do we reach you?</legend><div class="two">${field('name', 'Name', 'text', 'required autocomplete="name"')}${field('email', 'Email address', 'email', 'required autocomplete="email"')}${field('phone', 'Phone (optional)', 'tel', 'autocomplete="tel"')}<div class="field"><label for="reply">Best way to reply</label><select id="reply" name="reply"><option>Email</option><option>Phone</option><option>Text message</option></select></div></div></fieldset>
${trap}<p class="acts"><button class="btn" type="submit">Send to John</button><button class="link" type="button" data-reset>Clear saved ideas</button></p></form></div>` });

page({ path: 'contact', title: 'Contact Voyager', desc: 'Call, email or send a message to Voyager Superyacht in Seattle.',
  body: `<div class="wrap planner"><section class="planner-side"><h1>Contact</h1><p class="lead">For a quick question, call or email. If you are ready to talk about a trip, <a href="${u('plan')}">plan a charter</a> instead.</p><dl class="facts tall"><div><dt>Phone</dt><dd><a href="tel:${C.site.tel}">${C.site.phone}</a></dd></div><div><dt>Email</dt><dd><a href="mailto:${C.site.email}">${C.site.email}</a></dd></div><div><dt>Home dock</dt><dd>Lake Union, Seattle</dd></div></dl></section>
<form class="inquiry" data-form="contact" action="mailto:${C.site.email}" method="post" enctype="text/plain" novalidate>${outcome}<fieldset><legend>Send a message</legend>${field('name', 'Name', 'text', 'required autocomplete="name"')}${field('email', 'Email address', 'email', 'required autocomplete="email"')}${field('message', 'Message', 'area', 'required')}</fieldset>${trap}<p class="acts"><button class="btn" type="submit">Send message</button></p></form></div>` });

page({ path: 'privacy', title: 'Privacy | Voyager', desc: 'How Voyager handles the details you send through this website.',
  body: `${head('Privacy', 'What we ask for, why, and what stays in your browser.')}<section class="wrap essay"><h2>Inquiries</h2><div><p>When you send an inquiry we receive the details you typed in, and use them to reply to you and plan your charter. We do not add you to a mailing list.</p><p>Please do not send payment details, passport numbers or medical information through the website. We will ask for anything we need at the right time.</p></div></section><section class="wrap essay"><h2>In your browser</h2><div><p>If you save an idea, its name is kept in your browser until you close the tab. Your name, contact details and message are never stored there.</p></div></section><section class="wrap essay"><h2>Your choices</h2><div><p>To see, correct or delete what you have sent us, email <a href="mailto:${C.site.email}">${C.site.email}</a>.</p></div></section>` });

page({ path: '404', noindex: true, title: 'Page not found | Voyager', desc: 'This page has moved or never existed.',
  body: `<section class="wrap lost"><div><h1>This page has drifted off</h1><p class="lead">The address may have changed when we moved to the new site. One of these should get you back on course.</p><ul><li><a href="${u('destinations')}">Destinations</a></li><li><a href="${u('onboardexperience')}">The yacht</a></li><li><a href="${u('experiences')}">Experiences</a></li><li><a href="${u('plan')}">Plan a charter</a></li></ul></div><figure>${img('clayoquot', { eager: true, sizes: '(max-width:900px) 92vw, 50vw' })}</figure></section>` });

module.exports = { pages, coastFile, ids: C.ideas, places: Object.fromEntries([...C.places, C.alaska].map(p => [p.id, { title: p.title, short: p.short, img: p.img, url: u(p.path) }])), base };
