/* Gallery and explainer. */
{
const N = Nagare, { W, H } = N, $ = id => document.getElementById(id);
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('nagare.' + k)); return v ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nagare.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
N.store = store;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPECIAL = ['ai', 'sumi', 'matcha'], TIMES = { dawn: 6.5, noon: 12, dusk: 18, night: 22 };
const st = { scene: 'taki', hour: 9.5, special: null, season: 'autumn', speed: 1, blend: true, play: !calm, xray: false, day: false, slot: -1, lens: null };
const LENS = { taki: [212, 112], umi: [262, 176], yokocho: [285, 184], yuki: [196, 188] }, LW = 24, LH = 14;
let scene, base, themeId, cycles, clock = 40, hover = -1;
const pal = new Float32Array(768), lut = new Uint32Array(256);
const view = $('view').getContext('2d'), img = view.createImageData(W, H);
const paint = N.paint = (ctx, im, px, p) => { N.blit(px, p, im, lut); ctx.putImageData(im, 0, 0); };
const rgb = (p, i) => `rgb(${p[i * 3] | 0},${p[i * 3 + 1] | 0},${p[i * 3 + 2] | 0})`;
N.rgb = rgb;

function palette(s, hour, special, season) { return special ? { base: N.basePalette(special, season, s.overlays), theme: special } : N.paletteAt(hour, season, s.overlays); }
function relight() {
  const r = palette(scene, st.hour, st.special, st.season); base = r.base;
  if (r.theme !== themeId) { themeId = r.theme; const u = N.THEMES[themeId].ui, e = document.documentElement.style; ['--bg', '--ink', '--acc'].forEach((k, i) => e.setProperty(k, u[i])); e.colorScheme = N.hex(u[0])[0] > 128 ? 'light' : 'dark'; }
  for (const b of $('themes').children) b.setAttribute('aria-pressed', b.dataset.k === (st.special || themeId));
  for (const b of $('seasons').children) b.setAttribute('aria-pressed', b.dataset.k === st.season);
  const h = Math.floor(st.hour) % 24, m = Math.floor(st.hour % 1 * 60);
  $('hour').value = st.hour; $('hourout').textContent = st.special ? 'not used by this palette' : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  $('speedout').textContent = st.speed + 'x'; $('speed').value = st.speed;
}
function show(id, keep) {
  scene = N.scene(id); st.scene = id; cycles = N.sceneCycles(scene); st.slot = -1;
  if (!keep) { st.season = scene.season; if (!st.special) st.hour = scene.hour; }
  st.lens = st.lens && keep ? st.lens : LENS[id];
  $('sname').innerHTML = `<span lang="ja">${scene.ja}</span> ${scene.en}`; $('snote').textContent = scene.note;
  for (const b of $('scenes').children) b.setAttribute('aria-pressed', b.dataset.k === id);
  $('ranges').innerHTML = cycles.map(c => `<div><span>${c.name[0].toUpperCase() + c.name.slice(1)}</span><canvas width="${c.n}" height="1" data-lo="${c.lo}" data-n="${c.n}"></canvas><span>${c.rate.toFixed(1)} steps/s</span></div>`).join('');
  relight(); save(); wake();
}
const save = () => store.set('view', { scene: st.scene, hour: st.hour, special: st.special, season: st.season, speed: st.speed, blend: st.blend });

/* Static set-up */
$('scenes').innerHTML = N.ORDER.map(k => `<button data-k="${k}"><canvas width="${W}" height="${H}"></canvas><span></span></button>`).join('');
$('themes').innerHTML = Object.entries(N.THEMES).map(([k, t]) => { const p = N.basePalette(k, 'autumn'); return `<button data-k="${k}"><i>${[4, 14, 95, 170].map(i => `<b style="background:${rgb(p, i)}"></b>`).join('')}</i><span lang="ja">${t.ja}</span> ${t.en}</button>`; }).join('');
$('seasons').innerHTML = Object.entries(N.SEASONS).map(([k, s]) => `<button data-k="${k}"><span lang="ja">${s.ja}</span> ${s.en}</button>`).join('');
const thumbs = [...$('scenes').children].map(b => { const s = N.scene(b.dataset.k), c = b.firstChild.getContext('2d'); b.lastChild.innerHTML = `<span lang="ja" style="display:inline">${s.ja}</span> ${s.en}`; return { s, c, im: c.createImageData(W, H), base: N.paletteAt(s.hour, s.season, s.overlays).base, cy: N.sceneCycles(s) }; });
const tp = new Float32Array(768);
function drawThumbs() { for (const t of thumbs) { N.cycle(t.base, t.cy, clock, true, tp); paint(t.c, t.im, t.s.px, tp); } }

/* Slot view: still slots grey, moving ranges in flat test colours */
const HUES = [[255, 92, 92], [70, 160, 255], [70, 214, 150], [255, 196, 60], [210, 120, 255], [255, 140, 200], [120, 230, 240], [180, 220, 70], [255, 150, 80], [150, 150, 255], [240, 240, 120]];
function xray(p) { for (let i = 0; i < 256; i++) { const g = 22 + (p[i * 3] + p[i * 3 + 1] + p[i * 3 + 2]) * .1; p[i * 3] = p[i * 3 + 1] = p[i * 3 + 2] = g; }
  cycles.forEach((c, j) => { const h = HUES[j % HUES.length]; for (let i = 0; i < c.n; i++) { const q = ((i - Math.floor(clock * c.rate)) % c.n + c.n) % c.n, f = .25 + .75 * (1 - q / c.n); for (let k = 0; k < 3; k++) p[(c.lo + i) * 3 + k] = h[k] * f; } }); }

const strip = $('strip').getContext('2d'), CELL = 16;
function drawStrip() { for (let i = 0; i < 256; i++) { strip.fillStyle = rgb(pal, i); strip.fillRect(i % 64 * CELL, (i >> 6) * CELL, CELL, CELL); }
  const m = hover >= 0 ? hover : st.slot; if (m >= 0) { const x = m % 64 * CELL, y = (m >> 6) * CELL; strip.strokeStyle = '#fff'; strip.lineWidth = 3; strip.strokeRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3); strip.strokeStyle = '#000'; strip.lineWidth = 1; strip.strokeRect(x + 3.5, y + 3.5, CELL - 7, CELL - 7); } }
const lc = $('lens'), lx = lc.getContext('2d');
function drawLens() {
  const w = Math.round(lc.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!w) return; const s = Math.max(8, Math.round(w / LW)); if (lc.width !== s * LW) { lc.width = s * LW; lc.height = s * LH; }
  const x0 = N.cl(st.lens[0] - LW / 2, 0, W - LW) | 0, y0 = N.cl(st.lens[1] - LH / 2, 0, H - LH) | 0;
  lx.font = `${Math.round(s * .42)}px DotGothic16, monospace`; lx.textAlign = 'center'; lx.textBaseline = 'middle';
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const i = scene.px[(y0 + y) * W + x0 + x], l = pal[i * 3] * .3 + pal[i * 3 + 1] * .59 + pal[i * 3 + 2] * .11; lx.fillStyle = rgb(pal, i); lx.fillRect(x * s, y * s, s, s); if (s > 15) { lx.fillStyle = l > 120 ? '#000b' : '#fffc'; lx.fillText(i, (x + .5) * s, (y + .55) * s); } }
  return [x0, y0];
}
function drawRanges() { for (const c of $('ranges').querySelectorAll('canvas')) { const x = c.getContext('2d'); for (let i = 0; i < +c.dataset.n; i++) { x.fillStyle = rgb(pal, +c.dataset.lo + i); x.fillRect(i, 0, 1, 1); } } }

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
    const m = st.slot; if (m >= 0) { const v = pal.slice(); for (let i = 0; i < 256; i++) if (i !== m) for (let k = 0; k < 3; k++) v[i * 3 + k] *= .22; else for (let k = 0; k < 3; k++) v[i * 3 + k] = 255; paint(view, img, scene.px, v); } else paint(view, img, scene.px, pal);
    drawStrip(); if (seen.has('how')) { drawLens(); drawRanges(); }
  }
  if (seen.has('scenes') && (dirty || st.play && tick % 5 === 0)) drawThumbs();
  dirty = false; let more = st.play || st.day; for (const h of N.hooks) more = h(dt) || more;
  if (more && !document.hidden || dirty) requestAnimationFrame(frame); else running = false;
}
document.addEventListener('visibilitychange', wake);

/* Controls */
const click = (id, f) => $(id).addEventListener('click', f);
const group = (id, f) => click(id, e => { const b = e.target.closest('button'); if (b) f(b.dataset.k); });
const toggled = (id, k) => { $(id).setAttribute('aria-pressed', st[k]); wake(); };
const setPlay = v => { st.play = v; $('play').textContent = v ? 'Pause' : 'Play'; wake(); };
group('scenes', k => { show(k); history.replaceState(null, '', '#' + k); });
group('themes', k => { if (SPECIAL.includes(k)) { st.special = k; if (st.day) { st.day = false; toggled('day', 'day'); } } else { st.special = null; st.hour = TIMES[k]; } relight(); save(); wake(); });
group('seasons', k => { st.season = k; relight(); save(); wake(); });
click('play', () => setPlay(!st.play)); click('xray', () => { st.xray = !st.xray; toggled('xray', 'xray'); }); click('blend', () => { st.blend = !st.blend; toggled('blend', 'blend'); save(); });
click('day', () => { st.day = !st.day; st.special = null; relight(); toggled('day', 'day'); });
click('full', () => { const p = $('stage').requestFullscreen?.(); if (p) p.catch(() => { $('slotinfo').textContent = 'Full screen is blocked here.'; }); else $('slotinfo').textContent = 'This browser has no full screen for pages.'; });
const step = d => { setPlay(false); const r = Math.max(...cycles.map(c => c.rate)); clock = (Math.round(clock * r) + d) / r + 1e-6; wake(); };
click('back', () => step(-1)); click('fwd', () => step(1));
$('hour').addEventListener('input', e => { st.special = null; st.hour = +e.target.value; relight(); save(); wake(); });
$('speed').addEventListener('input', e => { st.speed = +e.target.value; relight(); save(); wake(); });
click('edit', () => { N.loadScene(st.scene, base); $('make').scrollIntoView(); });
const where = (e, c, w, h) => { const r = c.getBoundingClientRect(); return [N.cl(Math.floor((e.clientX - r.left) / r.width * w), 0, w - 1), N.cl(Math.floor((e.clientY - r.top) / r.height * h), 0, h - 1)]; };
N.where = where;
const describe = i => { const c = cycles.find(c => i >= c.lo && i < c.lo + c.n), k = Object.keys(N.SLOT).find(k => i >= N.SLOT[k][0] && i < N.SLOT[k][0] + N.SLOT[k][1]); return `Slot ${i}: ${c ? `${c.name}, cycling at ${c.rate.toFixed(1)} steps a second` : k ? `${k}, still` : 'unused here'}.`; };
$('view').addEventListener('pointermove', e => { const [x, y] = where(e, $('view'), W, H); hover = scene.px[y * W + x]; $('slotinfo').textContent = describe(hover); wake(); });
$('view').addEventListener('pointerleave', () => { hover = -1; wake(); });
$('view').addEventListener('click', e => { st.lens = where(e, $('view'), W, H); $('slotinfo').textContent = 'Magnifier moved here. See it under How it works.'; wake(); });
$('strip').addEventListener('click', e => { const [x, y] = where(e, $('strip'), 64, 4), i = y * 64 + x; st.slot = st.slot === i ? -1 : i; $('slotinfo').textContent = st.slot < 0 ? 'All slots shown.' : describe(i) + ' Click it again to show everything.'; wake(); });
addEventListener('resize', wake); document.fonts?.ready.then(wake);
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (N.SCENES[h] && h !== st.scene) show(h); });

/* Boot from the link, then the last visit */
const old = store.get('view', null), h0 = location.hash.slice(1);
if (old && N.SCENES[old.scene] && N.SEASONS[old.season] && isFinite(old.hour)) Object.assign(st, { scene: old.scene, season: old.season, hour: N.cl(+old.hour, 0, 24), special: SPECIAL.includes(old.special) ? old.special : null, speed: N.cl(+old.speed, -2, 4) || 0, blend: old.blend !== false });
const linked = N.SCENES[h0] && h0 !== st.scene;
$('blend').setAttribute('aria-pressed', st.blend); $('play').textContent = st.play ? 'Pause' : 'Play';
show(linked ? h0 : st.scene, !linked);
}
