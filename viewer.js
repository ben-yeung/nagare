/* Gallery and explainer. */
{
const N = Nagare, { W, H } = N, $ = id => document.getElementById(id);
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('nagare.' + k)); return v ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nagare.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
N.store = store;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPECIAL = ['ai', 'sumi', 'matcha', 'mono'], TIMES = { dawn: 6.5, noon: 12, dusk: 18, night: 22 };
/* Each scene opens in its own light until someone picks one. A picked palette or
   time (light) and a picked season then stay on for every scene */
const st = { light: false, year: false, scene: 'taki', hour: 9.5, special: null, season: 'autumn', speed: 1, blend: true, play: !calm, xray: false, day: false, slot: -1, lens: null };
const LENS = { taki: [212, 112], umi: [262, 176], yokocho: [285, 184], yuki: [196, 188], konbini: [342, 140], lawson: [318, 92], akiba: [200, 148], nara: [176, 182], niwa: [214, 148] }, LW = 24, LH = 14;
let stale = true, scene, base, themeId, cycles, clock = 40, hover = -1, point = -1;
const pal = new Float32Array(768), lut = new Uint32Array(256);
const view = $('view').getContext('2d'), img = view.createImageData(W, H);
const paint = N.paint = (ctx, im, px, p) => { N.blit(px, p, im, lut); ctx.putImageData(im, 0, 0); };
const rgb = (p, i) => `rgb(${p[i * 3] | 0},${p[i * 3 + 1] | 0},${p[i * 3 + 2] | 0})`;
N.rgb = rgb;
/* Light one colour white wherever it is used, and hush the rest a little so white shows on snow */
const litPal = new Float32Array(768);
N.light = (p, m, dim) => { for (let i = 0; i < 768; i++) litPal[i] = p[i] * dim; litPal.fill(255, m * 3, m * 3 + 3); return litPal; };

function palette(s, hour, special, season) { return special ? { base: N.basePalette(special, season, s.overlays), theme: special, from: special, to: special, t: 0 } : N.paletteAt(hour, season, s.overlays); }

/* Page colours follow the same blend as the picture. The background glides
   between themes. Text can't, since dark-on-light to light-on-dark would pass
   through unreadable, so it keeps enough contrast and crosses over quickly. */
const lumi = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return r * .2126 + g * .7152 + b * .0722; };
const ratio = (a, b) => { const x = lumi(a), y = lumi(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const MID = .179, dark = c => lumi(c) < MID; /* at MID, black and white read equally well */
const readable = (c, on, min) => { const end = dark(on) ? [255, 255, 255] : [0, 0, 0]; let k = 0; while (k < 1 && ratio(N.mix(c, end, k), on) < min) k += .02; return N.mix(c, end, Math.min(1, k)); };
let uiNow = null, uiGoal = null, uiCss = '';
function uiAt({ from, to, t }) {
  const A = N.THEMES[from].ui.map(N.hex), B = N.THEMES[to].ui.map(N.hex), bg = N.mix(A[0], B[0], t);
  const fits = [A, B].filter(u => dark(u[0]) === dark(bg)), ink = fits.length === 1 ? fits[0][1] : N.mix(A[1], B[1], t);
  const acc = readable(N.mix(A[2], B[2], t), bg, 3);
  return [bg, readable(ink, bg, 4.5), acc, readable(bg, acc, 4.5)];
}
function tint(dt) {
  if (!uiGoal) return false; let moving = false;
  if (!uiNow || calm) uiNow = uiGoal.map(c => [...c]);
  else uiNow.forEach((c, i) => { const k = 1 - Math.exp(-dt * (i % 2 ? 16 : 9)); for (let j = 0; j < 3; j++) { const d = uiGoal[i][j] - c[j]; if (Math.abs(d) < .4) c[j] = uiGoal[i][j]; else { c[j] += d * k; moving = true; } } });
  const css = uiNow.map(c => `rgb(${c.map(Math.round)})`), key = css.join();
  if (key !== uiCss) { uiCss = key; const e = document.documentElement.style; ['--bg', '--ink', '--acc', '--on'].forEach((k, i) => e.setProperty(k, css[i])); e.colorScheme = dark(uiNow[0]) ? 'dark' : 'light'; }
  return moving;
}
function relight() {
  const r = palette(scene, st.hour, st.special, st.season); base = r.base;
  themeId = r.theme; uiGoal = uiAt(r); if (!uiNow) tint(0);
  for (const b of $('themes').children) b.setAttribute('aria-pressed', b.dataset.k === (st.special || themeId));
  for (const b of $('seasons').children) b.setAttribute('aria-pressed', b.dataset.k === st.season);
  const h = Math.floor(st.hour) % 24, m = Math.floor(st.hour % 1 * 60);
  $('hour').value = st.hour; $('hourout').textContent = st.special ? 'not used by this palette' : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  $('own').hidden = !(st.light || st.year); stale = true;
  $('speedout').textContent = st.speed + 'x'; $('speed').value = st.speed;
}
/* Keep the chosen scene visible in the picker without moving the page */
function reveal() { const r = $('scenes'), b = r.querySelector('[aria-pressed=true]'); if (!b) return; const a = r.getBoundingClientRect(), c = b.getBoundingClientRect(); r.scrollTop += Math.min(0, c.top - a.top - 8) || Math.max(0, c.bottom - a.bottom + 8); r.scrollLeft += Math.min(0, c.left - a.left - 8) || Math.max(0, c.right - a.right + 8); }
function own() { if (!st.year) st.season = scene.season; if (!st.light) { st.hour = scene.hour; st.special = null; } }
function show(id, keep) {
  scene = N.scene(id); st.scene = id; cycles = N.sceneCycles(scene).filter(c => c.rate); st.slot = -1;
  if (!keep) own();
  st.lens = st.lens && keep ? st.lens : LENS[id];
  $('sname').innerHTML = `<span lang="ja">${scene.ja}</span> ${scene.en}`; $('snote').textContent = scene.note;
  for (const b of $('scenes').children) b.setAttribute('aria-pressed', b.dataset.k === id);
  reveal();
  $('ranges').innerHTML = cycles.map(c => `<div><span>${c.name[0].toUpperCase() + c.name.slice(1)}</span><canvas width="${c.n}" height="1" data-lo="${c.lo}" data-n="${c.n}"></canvas><span>${c.rate.toFixed(1)} steps/s</span></div>`).join('');
  relight(); save(); wake();
}
const save = () => store.set('view', { scene: st.scene, hour: st.hour, special: st.special, season: st.season, speed: st.speed, blend: st.blend, light: st.light, year: st.year });

/* Static set-up */
$('scenes').innerHTML = N.ORDER.map(k => `<button data-k="${k}"><canvas width="${W}" height="${H}"></canvas><span></span></button>`).join('');
$('themes').innerHTML = Object.entries(N.THEMES).map(([k, t]) => { const p = N.basePalette(k, 'autumn'); return `<button data-k="${k}"><i>${[4, 14, 95, 170].map(i => `<b style="background:${rgb(p, i)}"></b>`).join('')}</i><span lang="ja">${t.ja}</span> ${t.en}</button>`; }).join('');
$('seasons').innerHTML = Object.entries(N.SEASONS).map(([k, s]) => `<button data-k="${k}"><span lang="ja">${s.ja}</span> ${s.en}</button>`).join('');
const thumbs = [...$('scenes').children].map(b => { const s = N.scene(b.dataset.k), c = b.firstChild.getContext('2d'); b.lastChild.innerHTML = `<span lang="ja" style="display:inline">${s.ja}</span> ${s.en}`; return { s, c, im: c.createImageData(W, H), cy: N.sceneCycles(s) }; });
const tp = new Float32Array(768);
/* The picker shows each scene the way it will open */
function drawThumbs() { if (stale) { stale = false; for (const t of thumbs) t.base = palette(t.s, st.light ? st.hour : t.s.hour, st.light ? st.special : null, st.year ? st.season : t.s.season).base; }
  for (const t of thumbs) { N.cycle(t.base, t.cy, clock, true, tp); paint(t.c, t.im, t.s.px, tp); } }

/* Slot view: still slots grey, moving ranges in flat test colors */
const HUES = [[255, 92, 92], [70, 160, 255], [70, 214, 150], [255, 196, 60], [210, 120, 255], [255, 140, 200], [120, 230, 240], [180, 220, 70], [255, 150, 80], [150, 150, 255], [240, 240, 120]];
function xray(p) { for (let i = 0; i < 256; i++) { const g = 22 + (p[i * 3] + p[i * 3 + 1] + p[i * 3 + 2]) * .1; p[i * 3] = p[i * 3 + 1] = p[i * 3 + 2] = g; }
  cycles.forEach((c, j) => { const h = HUES[j % HUES.length]; for (let i = 0; i < c.n; i++) { const q = ((i - Math.floor(clock * c.rate)) % c.n + c.n) % c.n, f = .25 + .75 * (1 - q / c.n); for (let k = 0; k < 3; k++) p[(c.lo + i) * 3 + k] = h[k] * f; } }); }

/* Separate square swatches. Rows are added or dropped to keep them near one
   size, and all 256 are shared evenly so every row runs the full width. The one
   in use grows over its neighbours */
const strip = $('strip').getContext('2d'), CELL = 32, GAP = 4; let ROWS = 0, SW = 0;
const rowStart = y => Math.round(y * 256 / ROWS);
const slotAt = (y, f) => { const a = rowStart(y), n = rowStart(y + 1) - a; return a + N.cl(Math.floor(f * n), 0, n - 1); };
function layStrip() { const w = $('strip').clientWidth; if (!w && ROWS) return; const r = N.cl(Math.round((w < 620 ? 14 : 21) * 256 / (w || 830)), 3, 12); if (r !== ROWS) { ROWS = r; SW = Math.round(256 / r * CELL); $('strip').width = SW; $('strip').height = r * CELL; } }
layStrip(); addEventListener('resize', () => wake());
function drawStrip() {
  layStrip(); strip.clearRect(0, 0, SW, ROWS * CELL);
  const m = hover >= 0 ? hover : point >= 0 ? point : st.slot; let mx = 0, my = 0;
  for (let y = 0; y < ROWS; y++) { const a = rowStart(y), n = rowStart(y + 1) - a, w = (SW + GAP) / n; for (let i = 0; i < n; i++) { strip.fillStyle = rgb(pal, a + i); strip.fillRect(i * w, y * CELL + GAP / 2, w - GAP, CELL - GAP); if (a + i === m) { mx = i * w + (w - GAP) / 2; my = (y + .5) * CELL; } } }
  if (m < 0) return; const z = CELL * 1.7, x = N.cl(mx - z / 2, 0, SW - z), y = N.cl(my - z / 2, 0, ROWS * CELL - z);
  for (const [k, c] of [[0, '#000'], [3, '#fff'], [8, rgb(pal, m)]]) { strip.fillStyle = c; strip.fillRect(x + k, y + k, z - k * 2, z - k * 2); }
}
const lc = $('lens'), lx = lc.getContext('2d');
function drawLens() {
  const w = Math.round(lc.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!w) return; const s = Math.max(8, Math.round(w / LW)); if (lc.width !== s * LW) { lc.width = s * LW; lc.height = s * LH; }
  const x0 = N.cl(st.lens[0] - LW / 2, 0, W - LW) | 0, y0 = N.cl(st.lens[1] - LH / 2, 0, H - LH) | 0;
  lx.font = `${Math.round(s * .42)}px DotGothic16, monospace`; lx.textAlign = 'center'; lx.textBaseline = 'middle';
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const i = scene.px[(y0 + y) * W + x0 + x], l = pal[i * 3] * .3 + pal[i * 3 + 1] * .59 + pal[i * 3 + 2] * .11; lx.fillStyle = rgb(pal, i); lx.fillRect(x * s, y * s, s, s); if (s > 15) { lx.fillStyle = l > 120 ? '#000b' : '#fffc'; lx.fillText(i, (x + .5) * s, (y + .55) * s); } }
  return [x0, y0];
}
/* Eight squares, one bright color handed along */
$('row').innerHTML = Array.from({ length: 8 }, (_, i) => `<b>${i + 1}</b>`).join('');
const DEMO = [1, .5, .2, .06, 0, 0, .06, .3];
function drawRow() { const lo = [...base.slice(168 * 3, 168 * 3 + 3)], hi = [...base.slice(164 * 3, 164 * 3 + 3)], p = clock * 2, s = Math.floor(p), f = st.blend && st.play ? p - s : 0, at = i => DEMO[((i % 8) + 8) % 8];
  [...$('row').children].forEach((b, i) => { const t = at(i - s) * (1 - f) + at(i - s - 1) * f, c = N.mix(lo, hi, t); b.style.background = `rgb(${c.map(Math.round)})`; b.style.color = c[0] * .3 + c[1] * .59 + c[2] * .11 > 120 ? '#000' : '#fff'; }); }
function drawRanges() { for (const c of $('ranges').querySelectorAll('canvas')) { const x = c.getContext('2d'); for (let i = 0; i < +c.dataset.n; i++) { x.fillStyle = rgb(pal, +c.dataset.lo + i); x.fillRect(i, 0, 1, 1); } } }

/* The name goes back to the top. Already here, so scroll instead of reloading. New-tab clicks still open the page */
$('home').addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); if (location.hash) history.pushState(null, '', location.pathname + location.search); scrollTo(0, 0); });
/* A page can't show through its own scrollbar, so with a mouse the browser's bar is hidden and this
   handle floats over the page instead. Scrolling itself stays native */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const root = document.documentElement, bar = document.createElement('div'), grip = document.createElement('i'); bar.id = 'bar-y'; bar.setAttribute('aria-hidden', 'true'); bar.append(grip); document.body.append(bar); root.classList.add('own-bar');
  let size = 0, from = null; const room = () => root.scrollHeight - innerHeight, go = (y, behavior) => scrollTo({ top: y, behavior });
  const place = () => { const r = room(); bar.hidden = r < 2; size = Math.max(40, innerHeight * innerHeight / root.scrollHeight); grip.style.height = size + 'px'; grip.style.transform = `translateY(${r > 0 ? scrollY / r * (innerHeight - size) : 0}px)`; };
  addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); new ResizeObserver(place).observe(document.body); place();
  bar.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (e.target !== grip) return go(scrollY + (e.clientY < grip.getBoundingClientRect().top ? -1 : 1) * innerHeight * .9, 'smooth'); from = e.clientY - grip.getBoundingClientRect().top; bar.setPointerCapture(e.pointerId); bar.dataset.drag = ''; });
  bar.addEventListener('pointermove', e => { if (from !== null) go((e.clientY - from) / (innerHeight - size) * room(), 'instant'); });
  for (const t of ['pointerup', 'pointercancel']) bar.addEventListener(t, () => { from = null; delete bar.dataset.drag; });
}
/* Panels hide their own scrollbar. Mark which end has more, so the CSS can fade it */
const more = e => { e.toggleAttribute('data-up', e.scrollTop > 2); e.toggleAttribute('data-down', e.scrollHeight - e.clientHeight - e.scrollTop > 2); };
for (const e of document.querySelectorAll('.rail,aside')) { const o = new ResizeObserver(() => more(e)); o.observe(e); for (const c of e.children) o.observe(c); e.addEventListener('scroll', () => more(e), { passive: true }); }
const seen = new Set(); const watch = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id); wake(); });
for (const id of ['stage', 'scenes', 'how', 'mscroll']) watch.observe($(id));
let dirty = true, last = 0, tick = 0, running = false;
function wake() { dirty = true; if (!running) { running = true; requestAnimationFrame(frame); } }
N.wake = wake; N.seen = seen; N.hooks = [];
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; tick++;
  if (st.play) clock += dt * st.speed;
  if (st.day) { st.hour = (st.hour + dt * .8) % 24; relight(); }
  const active = st.play || st.day || dirty;
  if (active && (seen.has('stage') || seen.has('how'))) {
    N.cycle(base, cycles, clock, st.blend, pal); if (st.xray) xray(pal);
    const m = point >= 0 ? point : st.slot; paint(view, img, scene.px, m >= 0 ? N.light(pal, m, .62) : pal);
    drawStrip(); if (seen.has('how')) { drawRow(); drawLens(); drawRanges(); }
  }
  if (seen.has('scenes') && (dirty || st.play && tick % 5 === 0)) drawThumbs();
  dirty = false; let more = tint(dt) || st.play || st.day; for (const h of N.hooks) more = h(dt) || more;
  if (more && !document.hidden || dirty) requestAnimationFrame(frame); else running = false;
}
document.addEventListener('visibilitychange', wake);

/* View and Paint share one workspace */
function mode(k) { N.mode = k; $('studio').dataset.mode = k; for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.k === k); store.set('mode', k); wake(); }
N.setMode = mode;
const bare = N.bare = v => { v ??= !('bare' in $('studio').dataset); if (v) $('studio').dataset.bare = ''; else delete $('studio').dataset.bare; $('bare').textContent = v ? 'Show panels' : 'Hide panels'; $('bare').setAttribute('aria-pressed', v); };

/* Controls */
const click = (id, f) => $(id).addEventListener('click', f);
const group = (id, f) => click(id, e => { const b = e.target.closest('button'); if (b) f(b.dataset.k); });
const toggled = (id, k) => { $(id).setAttribute('aria-pressed', st[k]); wake(); };
const setPlay = v => { st.play = v; $('play').textContent = v ? 'Pause' : 'Play'; $('auto').setAttribute('aria-pressed', v); wake(); };
group('modes', mode); click('bare', () => bare());
addEventListener('keydown', e => { if (e.key === '\\' && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); bare(); } });
group('scenes', k => { show(k); history.replaceState(null, '', '#' + k); });
group('themes', k => { st.light = true; if (SPECIAL.includes(k)) { st.special = k; if (st.day) { st.day = false; toggled('day', 'day'); } } else { st.special = null; st.hour = TIMES[k]; } relight(); save(); wake(); });
group('seasons', k => { st.year = true; st.season = k; relight(); save(); wake(); });
click('play', () => setPlay(!st.play)); click('xray', () => { st.xray = !st.xray; toggled('xray', 'xray'); }); click('blend', () => { st.blend = !st.blend; toggled('blend', 'blend'); save(); });
click('day', () => { st.day = !st.day; st.light = true; st.special = null; relight(); save(); toggled('day', 'day'); });
click('full', () => { const p = $('stage').requestFullscreen?.(); if (p) p.catch(() => { $('slotinfo').textContent = 'Full screen is blocked here.'; }); else $('slotinfo').textContent = 'This browser has no full screen for pages.'; });
const step = d => { setPlay(false); clock = (Math.round(clock * 2) + d) / 2 + 1e-6; wake(); };
/* Autoplay is lit while the loop runs. Stepping pauses it, pressing it resumes */
click('auto', () => { if (!st.play && !st.speed) { st.speed = 1; relight(); save(); } setPlay(!st.play); });
click('back', () => step(-1)); click('fwd', () => step(1));
click('own', () => { st.light = st.year = false; if (st.day) { st.day = false; toggled('day', 'day'); } own(); relight(); save(); wake(); });
$('hour').addEventListener('input', e => { st.light = true; st.special = null; st.hour = +e.target.value; relight(); save(); wake(); });
$('speed').addEventListener('input', e => { st.speed = +e.target.value; relight(); save(); wake(); });
click('edit', () => { N.loadScene(st.scene, base); mode('paint'); });
const where = (e, c, w, h) => { const r = c.getBoundingClientRect(); return [N.cl(Math.floor((e.clientX - r.left) / r.width * w), 0, w - 1), N.cl(Math.floor((e.clientY - r.top) / r.height * h), 0, h - 1)]; };
N.where = where;
const describe = i => { const on = c => i >= c.lo && i < c.lo + 8, c = cycles.find(c => i >= c.lo && i < c.lo + c.n), k = scene.overlays.find(on)?.name || Object.keys(N.SLOT).find(k => i >= N.SLOT[k][0] && i < N.SLOT[k][0] + N.SLOT[k][1]); return `Color ${i}: ${c ? `${c.name}, moving ${c.rate.toFixed(1)} steps a second` : k ? `${k}, holds still` : 'not used here'}.`; };
$('view').addEventListener('pointermove', e => { const [x, y] = where(e, $('view'), W, H); hover = scene.px[y * W + x]; $('slotinfo').textContent = describe(hover); wake(); });
$('view').addEventListener('pointerleave', () => { hover = -1; wake(); });
$('view').addEventListener('click', e => { st.lens = where(e, $('view'), W, H); $('slotinfo').textContent = 'Magnified this spot. See it under How it works.'; wake(); });
$('strip').addEventListener('pointermove', e => { const [x, y] = where(e, $('strip'), 8192, ROWS); point = slotAt(y, x / 8192); $('slotinfo').textContent = describe(point); wake(); });
$('strip').addEventListener('pointerleave', () => { point = -1; wake(); });
$('strip').addEventListener('click', e => { const [x, y] = where(e, $('strip'), 8192, ROWS), i = slotAt(y, x / 8192); st.slot = st.slot === i ? -1 : i; $('slotinfo').textContent = st.slot < 0 ? 'Showing the whole picture.' : describe(i) + ' Click it again to let go.'; wake(); });
addEventListener('resize', wake); document.fonts?.ready.then(() => { reveal(); wake(); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === 'make') mode('paint'); else if (N.SCENES[h]) { mode('view'); if (h !== st.scene) show(h); } });

/* Boot from the link, then the last visit */
const old = store.get('view', null), h0 = location.hash.slice(1);
if (old && N.SCENES[old.scene] && N.SEASONS[old.season] && isFinite(old.hour)) Object.assign(st, { scene: old.scene, season: old.season, hour: N.cl(+old.hour, 0, 24), special: SPECIAL.includes(old.special) ? old.special : null, speed: N.cl(+old.speed, -2, 4) || 0, blend: old.blend !== false, light: old.light === true, year: old.year === true });
const linked = N.SCENES[h0] && h0 !== st.scene;
$('blend').setAttribute('aria-pressed', st.blend); setPlay(st.play);
show(linked ? h0 : st.scene, !linked);
mode(h0 === 'make' || !N.SCENES[h0] && store.get('mode', 'view') === 'paint' ? 'paint' : 'view');
}
