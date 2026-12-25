// build.js puts IDEAS (everything a guest can save) and PLACES (map previews) above this line.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const BASE = document.body.dataset.base;
document.documentElement.classList.add('js');

/* ---------- saved ideas: public ids only, for this tab ---------- */
const read = () => { try { return JSON.parse(sessionStorage.ideas || '[]').filter(i => Object.hasOwn(IDEAS, i)); } catch { return []; } };
const write = l => { try { sessionStorage.ideas = JSON.stringify(l); } catch {} paint(l); };
const isPlace = i => IDEAS[i][0] === 'place';
const clashWith = id => isPlace(id) && read().find(i => isPlace(i) && i !== id);
const put = id => write([...read().filter(i => i !== id && !(isPlace(id) && isPlace(i))), id]);
const drop = id => write(read().filter(i => i !== id));
function paint(l = read()) {
  $$('[data-plan]').forEach(a => a.textContent = l.length ? `${innerWidth < 480 ? "Inquiry" : "Review inquiry"} (${l.length})` : 'Plan a charter');
  $$('[data-add]').forEach(b => { const on = l.includes(b.dataset.add); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Saved' : 'Save this idea'; });
  const box = $('.chosen');
  if (box) box.replaceChildren(...l.map(i => { const s = document.createElement('span'), b = document.createElement('button'); b.type = 'button'; b.textContent = 'Remove'; b.setAttribute('aria-label', `Remove ${IDEAS[i][1]}`); b.onclick = () => { drop(i); $('#pick').focus(); }; s.append(IDEAS[i][1], b); return s; }));
}
let hush;
function say(text, ...acts) {
  const t = $('.toast'); clearTimeout(hush);
  t.replaceChildren(text, ...acts.map(([label, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { t.hidden = true; fn(); }; return b; }));
  t.hidden = false; hush = setTimeout(() => t.hidden = true, 12000);
}
$$('[data-add]').forEach(b => b.onclick = () => {
  const id = b.dataset.add, before = read(), old = clashWith(id), undo = ['Undo', () => write(before)];
  if (before.includes(id)) { drop(id); return say(`${IDEAS[id][1]} removed.`, undo); }
  if (old) return say(`You already saved ${IDEAS[old][1]}.`, ['Keep it', () => {}], ['Replace it', () => { put(id); say(`${IDEAS[id][1]} saved.`, undo); }]);
  put(id); say(`${IDEAS[id][1]} saved to your inquiry.`, undo);
});

/* ---------- header ---------- */
const top_ = $('.top');
if (document.body.classList.contains('over')) { const f = () => top_.classList.toggle('solid', scrollY > 40 || !!$('.has-mega.open')); addEventListener('scroll', f, { passive: true }); f(); top_.addEventListener('mega', f); }
const megas = $$('.has-mega'), openMega = m => { megas.forEach(x => { x.classList.toggle('open', x === m); $('button', x).setAttribute('aria-expanded', x === m); }); top_.dispatchEvent(new Event('mega')); };
let wait;
megas.forEach(m => {
  const pic = $('.mega-pic img', m), first = pic.src;
  m.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(wait); wait = setTimeout(() => openMega(m), $('.has-mega.open') ? 0 : 90); } });
  m.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(wait); wait = setTimeout(() => { openMega(); pic.src = first; }, 180); } });
  $('button', m).onclick = () => { clearTimeout(wait); openMega(m.classList.contains('open') ? null : m); };
  $$('[data-img]', m).forEach(a => ['pointerenter', 'focus'].forEach(t => a.addEventListener(t, () => { pic.src = `${BASE}img/${a.dataset.img}-s.webp`; pic.alt = ''; })));
  m.addEventListener('focusout', e => { if (!m.contains(e.relatedTarget) && m.classList.contains('open') && e.relatedTarget) openMega(); });
  $$('.mega a', m).forEach(a => a.addEventListener('click', () => openMega()));
});
addEventListener('keydown', e => { const m = $('.has-mega.open'); if (e.key === 'Escape' && m) { openMega(); $('button', m).focus(); } });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.has-mega')) openMega(); });
const drawer = $('.drawer');
$('.menu-btn').onclick = () => { drawer.showModal(); document.body.style.overflow = 'hidden'; };
$('.menu-close').onclick = () => drawer.close();
drawer.addEventListener('close', () => document.body.style.overflow = '');
drawer.addEventListener('click', e => { if (e.target.closest('a')) drawer.close(); });
matchMedia('(min-width:1081px)').addEventListener('change', e => e.matches && drawer.close());

/* ---------- home ---------- */
const film = $('.hero video');
if (film && !matchMedia('(prefers-reduced-motion:reduce)').matches && !navigator.connection?.saveData) {
  const b = $('.pause'); film.src = innerWidth < 800 ? film.dataset.srcS : film.dataset.src;
  const set = () => b.textContent = film.paused ? 'Play video' : 'Pause video';
  film.onplay = film.onpause = set; b.hidden = false; b.onclick = () => film.paused ? film.play() : film.pause();
  film.play().catch(set);
}
const row = $('.insta-row');
if (row && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const ul = $('ul', row), b = $('.insta-pause'), seen = new Set(); let off = false;
  // second set makes the loop seamless; an even multiple of four cards keeps the tilts matching
  [...ul.children].forEach(li => { const c = li.cloneNode(true); c.inert = true; ul.append(c); });
  const sync = v => seen.has(v) && !off ? v.play().catch(() => {}) : v.pause();
  const eye = new IntersectionObserver(es => es.forEach(e => { seen[e.isIntersecting ? 'add' : 'delete'](e.target); sync(e.target); }), { threshold: .25 });
  const films = navigator.connection?.saveData ? [] : $$('[data-clip]', row).map(a => { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.src = a.dataset.clip; v.ariaHidden = 'true'; v.onplaying = () => v.classList.add('on'); a.append(v); eye.observe(v); return v; });
  // lazy photos would pop in blank at the edge, so fetch them all as the row comes near
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); $$('img', row).forEach(i => i.loading = 'eager'); } }, { rootMargin: '600px' }).observe(row);
  row.addEventListener('focusout', () => row.scrollLeft = 0);
  row.classList.add('run'); b.hidden = false;
  b.onclick = () => { off = !off; b.textContent = off ? 'Play' : 'Pause'; row.classList.toggle('off', off); films.forEach(sync); };
}
const views = $$('.regions-pic img');
$$('[data-region]').forEach(a => ['pointerenter', 'focus'].forEach(t => a.addEventListener(t, () => { views.forEach((v, i) => v.classList.toggle('on', i == a.dataset.region)); $$('[data-region]').forEach(x => x.classList.toggle('on', x === a)); })));

/* ---------- destinations map: the chosen place lives in history so Back restores it ---------- */
const atlas = $('.atlas');
if (atlas) {
  const pick = (id, keep) => {
    const p = PLACES[id], peek = $('.peek');
    $$('[data-pin]').forEach(x => x.classList.toggle('on', x.dataset.pin === id));
    $$('[data-find]').forEach(x => { const on = x.dataset.find === id; x.setAttribute('aria-pressed', on); x.textContent = on ? 'Shown on map' : 'Show on map'; });
    peek.hidden = !p; if (!p) return;
    peek.innerHTML = `<img src="${BASE}img/${p.img}-s.webp" alt=""><div><h3></h3><p></p><p><a href="${p.url}">Read the guide</a></p></div>`;
    $('h3', peek).textContent = p.title; $('p', peek).textContent = p.short;
    if (!keep) history.replaceState({ ...history.state, place: id }, '');
  };
  const show = (v, keep) => { atlas.classList.toggle('showmap', v === 'map'); $$('[data-show]').forEach(b => b.setAttribute('aria-pressed', b.dataset.show === v)); if (!keep) history.replaceState({ ...history.state, view: v }, ''); };
  $$('[data-pin]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || a.classList.contains('on')) return; e.preventDefault(); pick(a.dataset.pin); }));
  $$('[data-find]').forEach(b => b.onclick = () => pick(b.dataset.find));
  $$('[data-show]').forEach(b => b.onclick = () => show(b.dataset.show));
  $$('.places a').forEach(a => a.addEventListener('click', () => pick(a.closest('li').dataset.place)));
  if (history.state?.place) pick(history.state.place, true);
  if (history.state?.view) show(history.state.view, true);
}

/* ---------- guides ---------- */
const stops = $$('.stop');
if (stops.length) {
  const marks = $$('.guide-nav a'), look = () => { const now = stops.findLast(s => s.getBoundingClientRect().top < innerHeight * .4); marks.forEach(a => { const on = !!now && a.hash === '#' + now.id; a.classList.toggle('on', on); a.closest('li') && (on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }); };
  addEventListener('scroll', look, { passive: true }); look();
}

/* ---------- rooms ---------- */
const rooms = $$('.room');
if (rooms.length) {
  const at = () => Math.max(0, rooms.findIndex(r => '#' + r.id === location.hash));
  const show = () => { rooms.forEach((r, i) => r.classList.toggle('on', i === at())); $$('img', rooms[at()]).forEach(i => i.loading = 'eager'); $$('[data-room]').forEach(a => a.dataset.room === rooms[at()].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  const to = i => { history.replaceState(history.state, '', '#' + rooms[(i + rooms.length) % rooms.length].id); show(); };
  $$('[data-room]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); to(rooms.findIndex(r => r.id === a.dataset.room)); if (innerWidth <= 900) $('.tour-rooms').scrollIntoView(); }));
  $('.tour-step').hidden = false; $$('[data-step]').forEach(b => b.onclick = () => to(at() + +b.dataset.step));
  let x; const box = $('.tour-rooms');
  box.addEventListener('touchstart', e => x = [e.touches[0].clientX, e.touches[0].clientY], { passive: true });
  box.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x[0], dy = e.changedTouches[0].clientY - x[1]; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) to(at() - Math.sign(dx)); });
  addEventListener('hashchange', show); show();
  if (location.hash && rooms[at()].id === location.hash.slice(1)) $('.tour').scrollIntoView();
}

/* ---------- photo viewer: <dialog> gives focus back to the photo that opened it ---------- */
const shots = $$('[data-zoom]');
if (shots.length) {
  const z = document.createElement('dialog'); z.className = 'zoom'; z.setAttribute('aria-label', 'Photo viewer');
  z.innerHTML = '<img alt=""><div><p></p><button type="button">Previous</button><button type="button">Next</button><button type="button">Close</button></div>'; document.body.append(z);
  let set, i; const [prev, next, shut] = $$('button', z);
  const draw = () => { const im = $('img', set[i]); $('img', z).src = `${BASE}img/${set[i].dataset.zoom}.webp`; $('img', z).alt = im.alt; $('p', z).textContent = im.alt; };
  const step = d => { i = (i + d + set.length) % set.length; draw(); };
  shots.forEach(b => b.onclick = () => { set = $$('[data-zoom]', b.parentElement); i = set.indexOf(b); prev.hidden = next.hidden = set.length < 2; draw(); z.showModal(); });
  prev.onclick = () => step(-1); next.onclick = () => step(1); shut.onclick = () => z.close();
  z.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
}

/* ---------- questions ---------- */
const reveal = () => { const d = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } };
addEventListener('hashchange', reveal); reveal();

/* ---------- inquiry ---------- */
// Where forms are posted as JSON. Empty means preview: nothing is sent, and the receipt says so.
const ENDPOINT = '';
const form = $('.inquiry');
if (form) {
  const note = $('.problem'), clash = $('.clash');
  try { form.source.value = document.referrer && new URL(document.referrer).origin === location.origin ? new URL(document.referrer).pathname : ''; } catch {}
  const consider = id => {
    const old = clashWith(id); if (!old) return put(id);
    clash.innerHTML = '<p></p><p class="acts"><button type="button" class="btn">Replace it</button><button type="button" class="btn quiet">Keep it</button></p>';
    $('p', clash).textContent = `Your inquiry already has ${IDEAS[old][1]}. Would you like ${IDEAS[id][1]} instead?`;
    const [yes, no] = $$('button', clash), done = () => { clash.hidden = true; $('#pick').focus(); };
    yes.onclick = () => { put(id); done(); }; no.onclick = done; clash.hidden = false;
  };
  if (form.dataset.form === 'charter') {
    const ask = new URLSearchParams(location.search).get('ask');
    if (ask !== null) { history.replaceState(null, '', location.pathname); if (Object.hasOwn(IDEAS, ask)) consider(ask); }
    $('#pick').onchange = e => { if (e.target.value) consider(e.target.value); e.target.value = ''; };
    const when = () => $$('[data-when]').forEach(d => d.hidden = d.dataset.when !== form.timing.value);
    form.addEventListener('change', when); when();
    const d = new Date(); $('#date').min = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    $('[data-reset]').onclick = () => { const before = read(); write([]); say('Saved ideas cleared.', ['Undo', () => write(before)]); };
  }
  const wrong = el => { const n = el.labels[0].textContent.replace(' (optional)', '').toLowerCase(); return el.validity.valueMissing ? `Please add your ${n}.` : el.type === 'email' ? 'Please check this address. It should look like name@example.com.' : el.type === 'number' ? 'Please enter a number between 1 and 200.' : el.type === 'date' ? 'Please choose a date from today onward.' : 'Please check this answer.'; };
  const check = el => { const bad = el.offsetParent && !el.validity.valid, e = document.getElementById(el.id + '-err'); if (!e) return; e.hidden = !bad; e.textContent = bad ? wrong(el) : ''; bad ? (el.setAttribute('aria-invalid', 'true'), el.setAttribute('aria-describedby', e.id)) : (el.removeAttribute('aria-invalid'), el.removeAttribute('aria-describedby')); return bad; };
  const inputs = $$('.field input,.field textarea', form);
  inputs.forEach(el => el.addEventListener('input', () => el.hasAttribute('aria-invalid') && check(el)));
  form.onsubmit = async e => {
    e.preventDefault(); note.hidden = true;
    const bad = inputs.filter(check); if (bad.length) return bad[0].focus();
    const btn = $('[type=submit]', form), label = btn.textContent, fd = new FormData(form), data = {};
    if (fd.get('website')) return;
    for (const k of new Set(fd.keys())) { const el = form.elements[k]; if (['website', 'interest'].includes(k) || (el.offsetParent === null && el.type !== 'hidden' && !(el instanceof RadioNodeList))) continue; const v = fd.getAll(k).filter(Boolean).join(', '); if (v) data[k] = v; }
    if (form.dataset.form === 'charter' && read().length) data.interest = read().map(i => IDEAS[i][1]).join(', ');
    btn.disabled = true; btn.textContent = 'Sending';
    try {
      if (ENDPOINT) { const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ form: form.dataset.form, ...data }), signal: AbortSignal.timeout(20000) }); if (!r.ok) throw r.status; }
      done(data);
    } catch {
      btn.disabled = false; btn.textContent = label;
      note.innerHTML = '<b>Your message was not sent.</b> Everything you typed is still here, so please try again. You can also call <a href="tel:+12068090980">(206) 809-0980</a>.';
      note.hidden = false; note.focus();
    }
  };
  function done(data) {
    const names = { interest: 'Interested in', idea: 'Your idea', timing: 'Timing', window: 'Roughly when', date: 'Preferred date', length: 'Length', guests: 'Guests', overnight: 'Overnight', arrange: 'Requests', name: 'Name', email: 'Email', phone: 'Phone', reply: 'Reply by', message: 'Message' };
    const r = document.createElement('section'); r.className = 'receipt'; r.tabIndex = -1;
    r.innerHTML = `<h2></h2><p>${ENDPOINT ? 'John will follow up personally about timing, availability and a quote. No date is held yet.' : '<b>This is a preview of the new site, so nothing was sent.</b> Once the site is live, John will follow up personally about timing, availability and a quote. No date is held by sending this form.'}</p><dl class="facts tall"></dl><p>Need to add something? Call <a href="tel:+12068090980">(206) 809-0980</a>.</p>`;
    $('h2', r).textContent = `Thank you, ${data.name}`;
    $('dl', r).append(...Object.entries(names).filter(([k]) => data[k] && data[k] !== 'Not sure yet').map(([k, n]) => { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = n; v.textContent = data[k]; d.append(t, v); return d; }));
    if (form.dataset.form === 'charter') write([]);
    form.replaceWith(r); r.focus(); r.scrollIntoView({ block: 'center' });
  }
}
paint(); addEventListener('pageshow', () => paint());
