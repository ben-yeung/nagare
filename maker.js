/* Scene maker: the same format as the gallery, with brushes that write slots. */
{
const N = Nagare, { W, H, Pic, SLOT, noise, fbm, hash, cl, store } = N, $ = id => document.getElementById(id), ZZ = W * H;
/* Tool: name, help, shortcut, 12 by 12 icon */
const ICON = {
  pencil: '........##.........#..#.......#.#..#.....#...##.....#...#......#...#......#...#......#...#.......##.#........###.........##.....................',
  flow: '..............###........#...#....#.......#..#.........##.................###........#...#....#.......#..#.........##...........................',
  fall: '############.............#.##.##.#...#.##.##.#...#..#.##.#...#.##..#.#...#.##.##.#...#.##.##........#.##.#...#.##..#.#..#.#..#.#..#..##.##.##.##',
  water: '..............##....##...#..#..#..#.#....##....#..............##....##...#..#..#..#.#....##....#..............##....##...#..#..#..#.#....##....#',
  ripple: '...........................######....##......##.#...####...##..#....#..##...####...#.##......##....######.......................................',
  stamp: '#..........#############.##########...#......#....########....#......#....#......#....#......#....#......#....#......#....#......#...###....###.',
  fill: '....#..........#.#.........#..#........##..#......#.#...#....#.......##.############.#########.#..#######..#...#####...#....###.................',
  pick: '........##.........####......#.####.......####.......#.##.......#...#......#...#......#...#......#...#.......#..#.......#.##....................',
  hand: '.....#.........#.#.#.......#.#.#.#.....#.#.#.#.....#.#.#.#...#.#######...#########....########....########.....######.......####........####....',
  zoom: '...####.......#....#.....#......#....#......#....#......#....#......#.....#....##......#######.........####.........####.........##.............',
};
const icon = k => { const b = ICON[k], w = 12; let d = ''; for (let i = 0; i < 144; i++) if (b[i] === '#') d += `M${i % w} ${i / w | 0}h1v1h-1z`; return `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${d}"/></svg>`; };
const KEYS = { b: 'pencil', f: 'flow', w: 'fall', a: 'water', r: 'ripple', s: 'stamp', g: 'fill', i: 'pick', h: 'hand', z: 'zoom' };
const TOOLS = {
  pencil: ['Pencil', 'Draws in the selected color. If that color is a moving one, the line pulses.'],
  flow: ['Flow', 'Draw a path and color runs along it the way you drew. Good for streams and smoke.'],
  fall: ['Waterfall', 'Drag a box and water falls through it.'],
  water: ['Water', 'Drag a box to fill it with rippling water.'],
  ripple: ['Ripples', 'Press and drag outward. Rings spread from where you started.'],
  stamp: ['Stamp', 'click to place it, or drag away to make it bigger.'],
  fill: ['Fill', 'Click an area to fill it with the selected color.'],
  pick: ['Pick', 'Click the picture to select the color under the pointer.'],
  hand: ['Hand', 'Drag a stamp you placed to move it. Drag anywhere else to move around when zoomed in, or hold space with any other tool.'],
  zoom: ['Zoom', 'Click a spot to zoom in on it. Right-click or Shift-click to zoom back out. Hold space and drag to move around.'],
};
const STAMPS = {
  torii: ['Torii gate', (p, x, y, h) => p.torii(x, y, h)], tree: ['Blossom', (p, x, y, h) => p.tree(x, y, h, 'bloom', h * .08)], pine: ['Pine', (p, x, y, h) => p.pine(x, y, h)],
  cedar: ['Cedar', (p, x, y, h) => p.cedar(x, y, h, 'leaf', 0, .75)], pagoda: ['Pagoda', (p, x, y, h) => p.pagoda(x, y, h / 55)], lamp: ['Stone lamp', (p, x, y, h) => p.stoneLamp(x, y, h / 21)],
  lantern: ['Lantern', (p, x, y, h) => p.lantern(x, y - h / 2, Math.max(2, h * .33), Math.max(3, h / 2))], boulder: ['Boulder', (p, x, y, h) => p.boulder(x, y - h * .5, h * .8, h * .6)],
  bush: ['Shrub', (p, x, y, h) => p.blob(x, y - h * .5, h, h * .5, 'leaf', .04, .9)], fuji: ['Mount Fuji', (p, x, y, h) => p.fuji(x, Math.round(y - h), Math.round(y), h * 1.8)], cloud: ['Cloud', (p, x, y, h) => p.cloud(x, y - h / 2, h * 2.4, Math.max(2, Math.round(h * .16)), .9)], mist: ['Mist', (p, x, y, h) => p.mist(x, y - h / 2, h * 1.3, h / 2, 1)],
};
let m, tool = 'flow', stamp = 'torii', rev = 0, sel = [160, 160], act = 0, time = 40, play = !matchMedia('(prefers-reduced-motion: reduce)').matches, undo = [], redo = [];
const pal = new Float32Array(768), ctx = $('mview').getContext('2d'), img = ctx.createImageData(W, H), px2 = $('mpal').getContext('2d');
const say = t => { $('msg').textContent = t; };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const std = () => Object.keys(N.RATE).map(k => ({ name: k, lo: SLOT[k][0], n: SLOT[k][1], rate: N.RATE[k] }));

const bytes = a => { let o = ''; for (const v of a) o += String.fromCharCode(v); return btoa(o); }, unbytes = t => Array.from(atob(t), c => c.charCodeAt(0));
/* Scene file: run-length pixels in base64, colors as hex */
function pack(s) { let o = ''; for (let i = 0; i < ZZ;) { let n = 1; while (n < 255 && s.px[i + n] === s.px[i] && i + n < ZZ) n++; o += String.fromCharCode(n, s.px[i]); i += n; } return JSON.stringify({ nagare: 1, name: s.name, w: W, h: H, colors: [...Array(256)].map((_, i) => [0, 1, 2].map(k => Math.round(s.base[i * 3 + k]).toString(16).padStart(2, '0')).join('')).join(''), cycles: s.cycles, px: btoa(o), stamps: s.stamps.map(({ k, x, y, h, seed, at, old, now }) => ({ k, x, y, h, seed, at: bytes(at.flatMap(i => [i >> 16, i >> 8 & 255, i & 255])), old: bytes(old), now: bytes(now) })) }); }
function unpack(t) {
  const d = JSON.parse(t); if (d.nagare !== 1 || d.w !== W || d.h !== H || !/^[0-9a-f]{1536}$/.test(d.colors) || !Array.isArray(d.cycles)) throw 0;
  const b = atob(d.px), px = new Uint8Array(ZZ); let i = 0; for (let j = 0; j + 1 < b.length; j += 2) { const n = b.charCodeAt(j); if (!n || i + n > ZZ) throw 0; px.fill(b.charCodeAt(j + 1), i, i += n); } if (i !== ZZ) throw 0;
  const cycles = d.cycles.slice(0, 32).map(c => { const lo = c.lo | 0, n = c.n | 0; if (lo < 0 || n < 2 || lo + n > 256) throw 0; return { name: String(c.name).slice(0, 24), lo, n, rate: cl(+c.rate || 0, 0, 30), rev: !!c.rev, ...(c.quiet ? { quiet: c.quiet === 'windows' ? 'windows' : true } : {}), ...(n === 8 && Array.isArray(c.sign) && c.sign.length === 8 && c.sign.every(h => /^#[0-9a-f]{6}$/.test(h)) ? { sign: c.sign, ...(c.day ? { day: true } : {}), ...(Array.isArray(c.seal) ? { seal: c.seal.map(Number) } : {}) } : n === 8 && SLOT[c.like] && SLOT[c.like][0] < N.STATIC_END ? { like: c.like, ...(c.ink && SLOT[c.like] ? { ink: true } : {}), ...(Array.isArray(c.dye) && c.dye.length === 4 && c.dye.every(h => /^#[0-9a-f]{6}$/.test(h)) ? { dye: c.dye } : {}) } : {}) }; });
  const stamps = (Array.isArray(d.stamps) ? d.stamps : []).slice(0, 400).map(t => { const b = unbytes(t.at), at = [], old = unbytes(t.old), now = unbytes(t.now); for (let i = 0; i + 2 < b.length; i += 3) at.push(b[i] << 16 | b[i + 1] << 8 | b[i + 2]); if (!Object.hasOwn(STAMPS, t.k) || old.length !== at.length || now.length !== at.length || at.some(i => i >= ZZ)) throw 0; return { k: t.k, x: cl(t.x | 0, 0, W - 1), y: cl(t.y | 0, 0, H - 1), h: cl(+t.h || 20, 6, 170), seed: t.seed | 0, at, old, now }; });
  return { stamps, name: String(d.name || 'My scene').slice(0, 40), px, base: Float32Array.from({ length: 768 }, (_, k) => parseInt(d.colors.substr(k * 2, 2), 16)), cycles };
}
/* Undo holds whole scenes. They are small. */
const snap = () => ({ name: m.name, px: m.px.slice(), base: m.base.slice(), cycles: m.cycles.map(c => ({ ...c })), stamps: m.stamps.slice() });
const mark = () => { undo.push(snap()); if (undo.length > 40) undo.shift(); redo = []; };
let timer; const changed = () => { rev++; feel(); clearTimeout(timer); timer = setTimeout(() => store.set('draft', pack(m)), 500); $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; N.wake(); };
function open(s, keep) { if (m && !keep) mark(); m = s; act = Math.max(0, m.cycles.findIndex(c => c.name === 'river')); $('mname').value = m.name; lists(); colorUI(); changed(); }
const travel = (a, b) => { if (!a.length || g || held) return; b.push(snap()); m = a.pop(); act = Math.min(act, m.cycles.length - 1); $('mname').value = m.name; lists(); colorUI(); changed(); };

/* A new landscape from a seed */
function land(seed, blank) {
  const p = new Pic(seed), r = p.r, themes = ['dawn', 'noon', 'dusk', 'night'], seasons = Object.keys(N.SEASONS), th = blank ? 'noon' : themes[r() * 4 | 0], se = blank ? 'spring' : seasons[r() * 4 | 0];
  if (blank) p.sky(H); else {
    const yw = 118 + r() * 24 | 0, a = r() * 99, fx = 90 + r() * 200, sx = fx > 190 ? 60 + r() * 50 : 290 + r() * 50;
    p.sky(yw); p.disc(sx | 0, 26 + r() * 26 | 0, 8 + r() * 12 | 0, (x, y) => p.set(x, y, 141)); for (let i = 0; i < 4; i++) p.cloud(r() * W, 14 + r() * 44, 30 + r() * 40, 2 + r() * 2 | 0, .6 + r() * .35);
    if (r() < .65) p.fuji(fx | 0, 36 + r() * 18 | 0, yw, 130 + r() * 40); p.fog(yw - 34, yw, 'sky', .95, .8, a);
    p.ridge(x => yw - 8 - fbm(x / 40, a, 5) * 34, 'far', .15, .9, a | 0, yw); p.forest(x => yw - 3 - noise(x / 50, a, 4) * 14, 'mid', .05, .75, 13, 4); p.rect(0, yw - 3, W, 3, 'mid', .1, 1);
    p.water((x, y) => y >= yw && .5 + (y - yw) / 60, 'shimmer', a | 0); p.reflect(yw, H, () => true);
    for (let y = yw; y < H; y++) { const w = 4 + (y - yw) * .3; for (let x = -w; x <= w; x++) if (noise((sx + x) / 7, y / 1.2, 5) > .4 + Math.abs(x) / w * .4) p.cyc(sx + x, y, 'glint', y * .9 + noise(x / 9, y / 2, 6) * 9); }
    const L = r() < .5, bank = x => H - 4 - cl(1 - (L ? x : W - x) / (150 + r() * 2)) * 34 + noise(x / 9, a, 5) * 6; p.rock((x, y) => (L ? x < 150 : x > W - 150) && y > bank(x), 14, 10, .05, .75, 5, .6);
    const X = d => L ? d : W - d; p.blob(X(60), 201, 22, 6, 'leaf', .04, .85); p.blob(X(105), 210, 18, 5, 'leaf', .04, .85);
    r() < .5 ? p.tree(X(34), 196, 86, 'bloom', L ? 10 : -10) : p.pine(X(34), 194, 76, L ? 1 : -1); p.stoneLamp(X(82), 203, 1.2); if (r() < .7) { const t = X(230); p.mirror(172, 44, q => q.torii(t, 172, 48)); p.torii(t, 172, 48); p.ripples(t - 20, 172, 11, 'river', .2, 4); p.ripples(t + 20, 172, 11, 'river', .2, 4); }
  }
  return { name: 'My scene', px: p.px, base: N.basePalette(th, se), cycles: std(), stamps: [] };
}
N.loadScene = (id, base) => { const s = N.scene(id); open({ name: s.en, px: s.px.slice(), base: (base || N.paletteAt(s.hour, s.season, s.overlays).base).slice(), cycles: N.sceneCycles(s), stamps: [] }); say(`${s.en} is ready to edit.`); };

/* Brushes */
const cyc = () => m.cycles[act], put = (x, y, v) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < W && y < H) m.px[y * W + x] = v; };
const phase = (x, y, p) => { const c = cyc(), q = c.rev ? -p : p; put(x, y, c.lo + ((Math.floor(q) % c.n) + c.n) % c.n); };
/* Each tool keeps its own size */
const sizes = { pencil: 5, flow: 5, stamp: 5 }, size = () => sizes[tool] || 5, setSize = v => { if (sizes[tool]) sizes[tool] = cl(v, 1, 24); $('msize').value = size(); $('msizeout').textContent = (tool === 'stamp' ? tall() : size()) + ' px'; N.wake(); }, tall = () => cl(size() * 4, 6, 170);
let g = null;
function dab(x, y, dx, dy, dist) { const r = (size() - 1) / 2; for (let j = -Math.ceil(r); j <= r + .5; j++) for (let i = -Math.ceil(r); i <= r + .5; i++) { if (i * i + j * j > r * r + r * .6 + .2) continue; if (tool === 'pencil') put(x + i, y + j, sel[0]); else phase(x + i, y + j, (dist + i * dx + j * dy) * .55 + hash(Math.round(i * -dy + j * dx) + 99, 0, g.seed) * cyc().n); } }
function stroke(x, y) { const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy); if (!d) return; for (let k = 1; k <= Math.ceil(d); k++) dab(Math.round(g.x + dx * k / Math.ceil(d)), Math.round(g.y + dy * k / Math.ceil(d)), dx / d, dy / d, g.dist + d * k / Math.ceil(d)); g.dist += d; g.x = x; g.y = y; }
function shape(x, y) {
  m.px.set(g.from); const x0 = Math.min(g.x, x), x1 = Math.max(g.x, x), y0 = Math.min(g.y, y), y1 = Math.max(g.y, y), s = g.seed;
  if (tool === 'fall') for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { if (Math.min(X - x0, x1 - X) < 1.5 && x1 - x0 > 5 && hash(X, Y >> 2, s) > .6) continue; phase(X, Y, noise(X * .7, 0, s) * 26 + hash(X, 0, s) * 5 + noise(X * .5, Y / 16, s) * 8 + (Y - y0) * .6); }
  if (tool === 'water') for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) phase(X, Y, fbm(X / 24, Y / 2.6, s) * 34 + Y * .5 + hash(X >> 1, Y, s) * 1.3);
  if (tool === 'ripple') { const r = Math.max(4, Math.hypot(x - g.x, (y - g.y) * 3)); for (let j = -r / 3; j <= r / 3; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j * 3); if (d <= r && 1.15 - d / r > hash(g.x + i, g.y + j, s)) phase(g.x + i, g.y + j, d * .7 + noise((g.x + i) / 6, j, s) * 3); } }
  if (tool === 'stamp') { /* Its foot stays put. Dragging away, whichever way, grows it from the size in the preview */ g.h = cl(tall() + Math.max(0, Math.max(Math.abs(x - g.x), Math.abs(y - g.y)) - 2), 6, 170); m.px.set(stamped(g.from, stamp, g.x, g.y, g.h, s)); }
}
/* The picture with the chosen stamp standing at x, y. The preview, the real thing and moving one all come from here */
function stamped(from, k, x, y, h, seed) {
  const draw = STAMPS[k][1], p = new Pic(seed, from.slice()), wet = v => v >= 160 && v < 192 || v >= 208 && v < 216, near = (X, Y) => { for (let d = -9; d <= 9; d += 3) if (X + d >= 0 && X + d < W && wet(from[Y * W + X + d])) return true; return false; };
  /* Standing in water: same reflection rule as the gallery scenes */
  if (y < H - 2 && near(x, y + 1)) p.mirror(y + 1, Math.ceil(h), q => draw(new Pic(seed, q.px), x, y, h), near, .72);
  draw(p, x, y, h); return p.px;
}
/* A stamp is only pixels once placed, so the scene notes each one: how it was drawn, and what every
   pixel was before and after. That is enough to lift it out again and set it down elsewhere */
const note = (from, px, t) => { const at = [], old = [], now = []; for (let i = 0; i < ZZ; i++) if (from[i] !== px[i]) { at.push(i); old.push(from[i]); now.push(px[i]); } return { k: t.k, x: t.x, y: t.y, h: t.h, seed: t.seed, at, old, now }; };
/* Take stamp n out. Those placed after it come off first and go back on, and later paint stays put */
function lift(n) {
  const px = m.px.slice(), over = new Map(), keep = m.stamps.slice(0, n);
  for (let j = m.stamps.length - 1; j >= n; j--) { const t = m.stamps[j]; t.at.forEach((i, q) => { if (px[i] === t.now[q]) px[i] = t.old[q]; else over.set(i, px[i]); }); }
  for (const t of m.stamps.slice(n + 1)) { const next = stamped(px, t.k, t.x, t.y, t.h, t.seed); keep.push(note(px, next, t)); px.set(next); }
  for (const [i, v] of over) px[i] = v; return { px, keep };
}
/* The topmost stamp at a pixel, with a little slack for thin posts */
function touching([x, y]) {
  let close = -1; for (let n = m.stamps.length - 1; n >= 0; n--) { const t = m.stamps[n]; let d = 9; for (let q = 0; q < t.at.length; q++) { const i = t.at[q], Y = i / W | 0; if (Y <= t.y + 3 && m.px[i] === t.now[q]) d = Math.min(d, Math.max(Math.abs(i % W - x), Math.abs(Y - y))); } if (!d) return n; if (d < 3 && close < 0) close = n; } return close;
}
let held = null, hot = -1;
const grabbing = () => tool === 'hand' && !space;
function feel() { hot = grabbing() && spot && !pan && !held ? touching(spot) : -1; $('mwrap').toggleAttribute('data-grab', hot >= 0 || !!held); if (tool === 'hand') N.wake(); }
function carry([x, y]) {
  const t = held.t, X = cl(x - held.dx, 0, W - 1), Y = cl(y - held.dy, 0, H - 1); if (!held.from) { if (X === t.x && Y === t.y) return; mark(); const o = lift(held.n); held.from = o.px; m.stamps = o.keep; }
  held.to = { ...t, x: X, y: Y }; m.px.set(stamped(held.from, t.k, X, Y, t.h, t.seed)); N.wake();
}
function drop() { if (!held) return; if (held.from) { m.stamps.push(note(held.from, m.px, held.to)); changed(); } held = null; feel(); }
/* Preview under the pointer. It shares its random seed with the next click, so the pixels match.
   After placing one it waits for the pointer to move, so the new stamp isn't hidden by the next */
let spot = null, rest = '', seed = 1, ghost = { key: '' };
function preview() {
  if (tool !== 'stamp' || !spot || g || panning() || spot.join() === rest) return null;
  const key = [spot, stamp, size(), seed, rev].join(); if (ghost.key !== key) { const px = stamped(m.px, stamp, ...spot, tall(), seed), at = []; for (let i = 0; i < ZZ; i++) if (px[i] !== m.px[i]) at.push(i); ghost = { key, px, at }; } return ghost;
}
function fill(x, y) { const a = m.px[y * W + x], b = sel[0]; if (a === b) return; const q = [y * W + x]; while (q.length) { const p = q.pop(); if (m.px[p] !== a) continue; m.px[p] = b; if (p % W) q.push(p - 1); if (p % W < W - 1) q.push(p + 1); if (p >= W) q.push(p - W); if (p < ZZ - W) q.push(p + W); } }
const cv = $('mview'), box = $('mscroll'), ring = $('ring');
/* Zoom is screen pixels per art pixel. 0 means fit the space. */
let zoom = 0, pan = null, space = false, point = -1;
const fit = () => Math.min(box.offsetWidth / W, box.offsetHeight / H), scale = () => zoom || fit(), STEPS = [1, 2, 3, 4, 6, 8, 12, 16];
function setZoom(z, e) {
  const r0 = cv.getBoundingClientRect(), b = box.getBoundingClientRect(), x = e ? e.clientX : b.left + b.width / 2, y = e ? e.clientY : b.top + b.height / 2, u = r0.width ? (x - r0.left) / r0.width : .5, v = r0.height ? (y - r0.top) / r0.height : .5;
  zoom = z && z > fit() ? Math.min(z, 16) : 0; cv.style.width = W * scale() + 'px'; box.style.overflow = zoom ? 'auto' : 'hidden';
  const r = cv.getBoundingClientRect(); box.scrollLeft += r.left + u * r.width - x; box.scrollTop += r.top + v * r.height - y;
  $('zfit').textContent = zoom ? Math.round(zoom * 100) + '%' : 'Fit'; ring.style.display = 'none';
}
const zoomBy = (d, e) => setZoom(d > 0 ? STEPS.find(s => s > scale() + .01) || 16 : [...STEPS].reverse().find(s => s < scale() - .01) || 0, e);
const fitting = new ResizeObserver(() => { if (box.offsetWidth) setZoom(zoom); }); fitting.observe(box);
let wheel = 0; box.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); wheel += e.deltaY; if (Math.abs(wheel) > 24) { zoomBy(-wheel, e); wheel = 0; } }, { passive: false });
const panning = () => tool === 'hand' || space, hint = () => { $('mwrap').toggleAttribute('data-pan', panning()); $('mwrap').toggleAttribute('data-zoom', tool === 'zoom' && !space); if (panning()) ring.style.display = 'none'; feel(); N.wake(); };
function outline(e) { if (panning() || tool !== 'pencil' && tool !== 'flow' || e.pointerType === 'touch') { ring.style.display = 'none'; return; } const [x, y] = N.where(e, cv, W, H), s = scale(), d = size() * s; ring.style.cssText = `display:block;width:${d}px;height:${d}px;left:${(x + .5) * s - d / 2}px;top:${(y + .5) * s - d / 2}px`; }
cv.addEventListener('pointerleave', () => { ring.style.display = 'none'; spot = null; feel(); N.wake(); });
cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; spot = N.where(e, cv, W, H); if (spot.join() !== rest) rest = ''; if (tool === 'stamp') N.wake(); else if (tool === 'hand') feel(); });
/* Zoom: click for closer, right-click (or Control-click on a Mac) or Shift-click for one step back */
cv.addEventListener('contextmenu', e => { if (tool === 'zoom') e.preventDefault(); });
cv.addEventListener('pointerdown', e => { if (tool === 'zoom' && !space && (!e.button || e.button === 2)) { e.preventDefault(); e.stopImmediatePropagation(); zoomBy(e.button || e.ctrlKey || e.shiftKey || e.altKey ? -1 : 1, e); return; } if (!panning() && e.button !== 1) return; e.preventDefault(); e.stopImmediatePropagation(); if (g || held) return; cv.setPointerCapture(e.pointerId);
  if (grabbing() && !e.button) { const at = N.where(e, cv, W, H), n = touching(at); if (n >= 0) { const t = m.stamps[n]; held = { n, t, dx: at[0] - t.x, dy: at[1] - t.y }; feel(); return; } }
  pan = [e.clientX + box.scrollLeft, e.clientY + box.scrollTop]; });
cv.addEventListener('pointermove', e => { if (held) carry(N.where(e, cv, W, H)); else if (pan) { box.scrollLeft = pan[0] - e.clientX; box.scrollTop = pan[1] - e.clientY; } else outline(e); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { pan = null; drop(); });
cv.addEventListener('pointerdown', e => {
  if (e.button || g) return; cv.focus({ preventScroll: true }); const [x, y] = N.where(e, cv, W, H);
  if (tool === 'pick') { const v = m.px[y * W + x], c = m.cycles.findIndex(c => v >= c.lo && v < c.lo + c.n); sel = [v, v]; if (c >= 0) act = c; lists(); colorUI(); return; }
  if (!cyc() && ['flow', 'fall', 'water', 'ripple'].includes(tool)) { say('This tool needs moving colors. Drag across some colors, then choose Animate selected colors.'); return; }
  mark(); if (tool === 'fill') { fill(x, y); changed(); return; }
  cv.setPointerCapture(e.pointerId); g = { x, y, dist: 0, seed: tool === 'stamp' ? seed : Math.random() * 1e6 | 0, from: m.px.slice() };
  if (tool === 'pencil') dab(x, y, 0, 0, 0); else if (tool !== 'flow') shape(x, y); N.wake();
});
cv.addEventListener('pointermove', e => { if (!g) return; const [x, y] = N.where(e, cv, W, H); tool === 'pencil' || tool === 'flow' ? stroke(x, y) : shape(x, y); N.wake(); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { if (g) { if (tool === 'stamp') m.stamps.push(note(g.from, m.px, { k: stamp, x: g.x, y: g.y, h: g.h, seed: g.seed })); g = null; seed = Math.random() * 1e6 | 0; rest = spot ? spot.join() : ''; changed(); } });

/* Panels */
const SUITS = { fall: 'fall', water: 'shimmer', ripple: 'river', flow: 'river' };
const help = () => { $('mhelp').textContent = (tool === 'stamp' ? STAMPS[stamp][0] + ': ' : '') + TOOLS[tool][1]; };
function setTool(t) { tool = t; const k = m ? m.cycles.findIndex(c => c.name === SUITS[t]) : -1; if (k >= 0 && k !== act) { act = k; lists(); N.wake(); } for (const b of $('tools').children) b.setAttribute('aria-pressed', b.dataset.k === t); help(); $('stamps').hidden = t !== 'stamp'; drawn = -1; $('sizewrap').style.display = sizes[t] ? '' : 'none'; setSize(size()); hint(); say(''); }
function lists() {
  $('mcycles').innerHTML = m.cycles.map((c, i) => `<div class="cy" data-i="${i}" data-on="${i === act}"><button class="pick" aria-pressed="${i === act}" style="background:none;color:inherit"><canvas width="${c.n}" height="1"></canvas>${esc(c.name)} <span>${c.lo} to ${c.lo + c.n - 1}</span></button><div class="row"><input type="range" min="0" max="30" step="0.5" value="${c.rate}" aria-label="Speed of ${esc(c.name)}"><button data-a="rev" aria-pressed="${!!c.rev}" aria-label="Reverse ${esc(c.name)}">Flip</button><button data-a="del" aria-label="Remove cycle ${esc(c.name)}">Remove</button></div></div>`).join('') || '<p>Nothing moves yet. Select some colors to animate them.</p>';
}
function colorUI() { const [a, b] = sel; $('mcolor').value = '#' + [0, 1, 2].map(k => Math.round(m.base[a * 3 + k]).toString(16).padStart(2, '0')).join(''); $('mselout').textContent = a === b ? `Color ${a}` : `Colors ${a} to ${b}`; $('mramp').disabled = b - a < 2; $('mcycleadd').disabled = b === a; N.wake(); }
$('mcycles').addEventListener('click', e => { const d = e.target.closest('.cy'), b = e.target.closest('button'); if (!d || !b) return; const i = +d.dataset.i; if (b.dataset.a) mark(); if (b.dataset.a === 'rev') m.cycles[i].rev = !m.cycles[i].rev; else if (b.dataset.a === 'del') { m.cycles.splice(i, 1); act = cl(act > i ? act - 1 : act, 0, Math.max(0, m.cycles.length - 1)); } else { act = i; sel = [m.cycles[i].lo, m.cycles[i].lo + m.cycles[i].n - 1]; colorUI(); } lists(); changed(); });
$('mcycles').addEventListener('input', e => { m.cycles[+e.target.closest('.cy').dataset.i].rate = +e.target.value; changed(); });
$('mcycleadd').addEventListener('click', () => { const [a, b] = sel, hit = m.cycles.find(c => a < c.lo + c.n && b >= c.lo); if (hit) return say(`Some of those colors already belong to ${hit.name}. Remove it first, or pick others.`); mark(); m.cycles.push({ name: 'cycle ' + a, lo: a, n: b - a + 1, rate: 6 }); act = m.cycles.length - 1; lists(); changed(); say('Those colors now move. The water tools use them.'); });
const pc = $('mpal'); let from = -1;
pc.addEventListener('pointermove', e => { point = slotAt(e); N.wake(); }); pc.addEventListener('pointerleave', () => { point = -1; N.wake(); });
const slotAt = e => { const [x, y] = N.where(e, pc, 16, 16); return y * 16 + x; };
pc.addEventListener('pointerdown', e => { pc.setPointerCapture(e.pointerId); from = slotAt(e); sel = [from, from]; colorUI(); });
pc.addEventListener('pointermove', e => { if (from < 0) return; const s = slotAt(e); sel = [Math.min(from, s), Math.max(from, s)]; colorUI(); });
for (const t of ['pointerup', 'pointercancel']) pc.addEventListener(t, () => { from = -1; });
pc.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[e.key]; if (!d) return; e.preventDefault(); if (e.shiftKey) sel = [sel[0], cl(sel[1] + d, sel[0], 255)]; else { const s = cl(sel[0] + d, 0, 255); sel = [s, s]; } colorUI(); });
let picking = false;
$('mcolor').addEventListener('input', e => { if (!picking) { mark(); picking = true; } m.base.set(N.hex(e.target.value), sel[0] * 3); changed(); });
$('mcolor').addEventListener('change', () => { picking = false; });
$('mramp').addEventListener('click', () => { mark(); const [a, b] = sel, A = [...m.base.slice(a * 3, a * 3 + 3)], B = [...m.base.slice(b * 3, b * 3 + 3)]; for (let i = a; i <= b; i++) m.base.set(N.mix(A, B, (i - a) / (b - a)), i * 3); changed(); });

/* Commands */
const click = (id, f) => $(id).addEventListener('click', f);
$('tools').innerHTML = Object.entries(TOOLS).map(([k, t]) => `<button data-k="${k}" title="${t[0]}, shortcut ${Object.keys(KEYS).find(q => KEYS[q] === k).toUpperCase()}">${icon(k)}${t[0]}</button>`).join(''); click('tools', e => { const b = e.target.closest('button'); if (b) setTool(b.dataset.k); });
/* Stamp tray: each stamp drawn by its own brush, as tall as fits, in the scene's colors. 255 marks empty */
const TW = 36, TH = 26, thumb = k => { for (let h = TH; ; h--) { const px = new Pic(7, new Uint8Array(ZZ).fill(255)).px, p = new Pic(7, px); STAMPS[k][1](p, W / 2, 150, h); let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let i = 0; i < ZZ; i++) if (px[i] !== 255) { const x = i % W, y = i / W | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, t = y1 - y0 + 1; if (h > 6 && (w > TW - 2 || t > TH - 2)) continue; const o = new Uint8Array(TW * TH).fill(255), ox = x0 - (TW - w >> 1), oy = y0 - (TH - t >> 1); for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) o[y * TW + x] = px[(y + oy) * W + x + ox]; return o; } };
const THUMBS = Object.fromEntries(Object.keys(STAMPS).map(k => [k, thumb(k)])), face = `<canvas width="${TW}" height="${TH}"></canvas>`;
$('stamps').innerHTML = Object.entries(STAMPS).map(([k, s]) => `<button data-k="${k}" title="${s[0]}" aria-label="${s[0]}">${face}<span>${s[0]}</span></button>`).join('');
let drawn = -1;
function faces() { if (drawn === rev) return; drawn = rev; const one = (c, k) => { const x = c.getContext('2d'); THUMBS[k].forEach((v, i) => { x.fillStyle = N.rgb(m.base, v === 255 ? 15 : v); x.fillRect(i % TW, i / TW | 0, 1, 1); }); }; for (const b of $('stamps').children) one(b.firstChild, b.dataset.k); }
function setStamp(k) { stamp = k; for (const b of $('stamps').children) b.setAttribute('aria-pressed', b.dataset.k === k); help(); N.wake(); }
click('stamps', e => { const b = e.target.closest('button'); if (b) setStamp(b.dataset.k); }); setStamp(stamp);
$('mfrom').innerHTML = '<option value="">a gallery scene</option>' + N.ORDER.map(k => `<option value="${k}">${N.scene(k).en}</option>`).join('');
$('mtheme').innerHTML = '<option value="">a palette</option>' + Object.entries(N.THEMES).flatMap(([k, t]) => t.map ? [`<option value="${k}:spring">${t.en}</option>`] : Object.entries(N.SEASONS).map(([s, z]) => `<option value="${k}:${s}">${t.en}, ${z.en.toLowerCase()}</option>`)).join('');
$('mfrom').addEventListener('change', e => { if (e.target.value) N.loadScene(e.target.value); e.target.value = ''; });
$('mtheme').addEventListener('change', e => { const [t, s] = e.target.value.split(':'); if (!t) return; mark();
  /* Flake slots copy whatever still slot they were painted over, so find it again by color */
  const old = m.base, over = m.cycles.filter(c => c.like || c.sign || (c.lo >= 216 || c.lo >= 192 && !N.RATE[c.name] || c.lo >= N.STATIC_END && /^(rain|petals|snow|leaves) /.test(c.name)) && c.n === 8).map(c => { if (c.like) return { lo: c.lo, like: c.like, ink: c.ink, dye: c.dye }; if (c.sign) return { lo: c.lo, sign: c.sign, day: c.day, seal: c.seal, quiet: c.quiet }; let base = 0, d = 1e9; for (let i = 0; i < 256; i++) { if (i >= N.STATIC_END && !m.cycles.some(s => s.sign && !s.rate && i >= s.lo && i < s.lo + 8)) continue; const q = [0, 1, 2].reduce((v, k) => v + Math.abs(old[i * 3 + k] - old[(c.lo + 3) * 3 + k]), 0); if (q < d) d = q, base = i; } return { base, lo: c.lo, quiet: c.quiet, ink: /petals|leaves/.test(c.name) ? 88 : 0, a: .8, tail: /rain/.test(c.name) ? .5 : 0 }; });
  m.base = N.basePalette(t, s, over); e.target.value = ''; colorUI(); changed(); });
click('mland', () => { open(land(Math.random() * 1e6 | 0)); say('New landscape. Undo brings back the last one.'); }); click('mblank', () => { open(land(1, true)); say('Blank sky ready. Try Water, then a stamp.'); });
click('undo', () => travel(undo, redo)); click('redo', () => travel(redo, undo));
click('mplay', () => { play = !play; $('mplay').textContent = play ? 'Pause' : 'Play'; N.wake(); }); $('mplay').textContent = play ? 'Pause' : 'Play';
$('msize').addEventListener('input', () => setSize(+$('msize').value));
click('zin', () => zoomBy(1)); click('zout', () => zoomBy(-1)); click('zfit', () => setZoom(0));
const tab = k => { for (const b of $('tabs').children) { b.setAttribute('aria-pressed', b.dataset.k === k); $('tab-' + b.dataset.k).hidden = b.dataset.k !== k; } }; click('tabs', e => { const b = e.target.closest('button'); if (b) tab(b.dataset.k); }); tab('color');
$('mname').addEventListener('input', e => { m.name = e.target.value; changed(); });
addEventListener('keyup', e => { if (e.key === ' ') { space = false; hint(); } });
addEventListener('blur', () => { space = false; hint(); });
document.addEventListener('visibilitychange', () => { drawn = -1; N.wake(); });
addEventListener('keydown', e => { if (N.mode !== 'paint' || !N.seen.has('mscroll') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') return; if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? travel(redo, undo) : travel(undo, redo); } else if (e.metaKey || e.ctrlKey || e.altKey) return; else if (e.key === ' ' && (e.target === cv || cv.matches(':hover'))) { e.preventDefault(); if (!space) { space = true; hint(); } } else if (KEYS[e.key.toLowerCase()]) setTool(KEYS[e.key.toLowerCase()]); else if (e.key === '+' || e.key === '=') zoomBy(1); else if (e.key === '-') zoomBy(-1); else if (e.key === '0') setZoom(0); else if ((e.key === '[' || e.key === ']')) setSize(size() + (e.key === ']' ? 1 : -1)); });

/* Saved scenes */
const saves = () => { const v = store.get('saved', []); return Array.isArray(v) ? v : []; };
let armed = -1;
function gallery() { const L = saves(); $('saved').innerHTML = !L.length ? '<p>Nothing yet. Press Save to keep this scene.</p>' : L.map((s, i) => `<div><canvas width="${W}" height="${H}"></canvas><div>${esc(s.name)}</div><div class="row"><button data-i="${i}">Open</button><button data-i="${i}" data-a="del">${armed === i ? 'Really delete?' : 'Delete'}</button></div></div>`).join('');
  $('saved').querySelectorAll('canvas').forEach((c, i) => { try { const s = unpack(L[i].data), x = c.getContext('2d'); N.paint(x, x.createImageData(W, H), s.px, s.base); } catch { } }); }
click('msave', () => { const L = saves().filter(s => s.name !== m.name); L.unshift({ name: m.name || 'My scene', data: pack(m) }); armed = -1; if (store.set('saved', L)) { say('Saved in this browser.'); gallery(); } else say("Couldn't save here. Copy the scene code to keep your work."); });
click('saved', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, L = saves(); if (b.dataset.a) { if (armed !== i) { armed = i; gallery(); return; } L.splice(i, 1); store.set('saved', L); armed = -1; gallery(); } else try { open(unpack(L[i].data)); say('Opened.'); } catch { say("That saved scene can't be read."); } });
const fromCode = t => { try { open(unpack(t.trim())); say('Scene opened.'); } catch { say("That isn't a Nagare scene."); } };
click('mload', () => fromCode($('mcode').value)); $('mopen').addEventListener('change', async e => { const f = e.target.files[0]; if (f) fromCode(await f.text()); e.target.value = ''; });
click('mcopy', async () => { const t = pack(m); try { await navigator.clipboard.writeText(t); say('Scene code copied.'); } catch { $('mcode').value = t; tab('scene'); $('mcode').closest('details').open = true; $('mcode').select(); say('Copy the code from the box below.'); } });

/* Downloads: the published page asks its host, a local copy uses a link */
const hosted = !!window.claude?.use; let dl = null;
const showDl = v => { $('mpng').style.display = $('mfile').style.display = v ? '' : 'none'; };
if (hosted) { showDl(false); window.claude.use('downloads').then(d => { dl = d; showDl(!!d); }).catch(() => { }); }
async function deliver(blob, ext) { const filename = (m.name.trim().replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() || 'scene') + ext;
  try { if (dl) await dl.save({ filename, data: blob }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } say(`${filename} is ready.`); } catch { say('The download was cancelled.'); } }
click('mfile', () => deliver(new Blob([pack(m)], { type: 'application/json' }), '.json'));
click('mpng', () => { const c = document.createElement('canvas'); c.width = W * 4; c.height = H * 4; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; point = -1; N.paint(ctx, img, m.px, pal); x.drawImage(cv, 0, 0, c.width, c.height); c.toBlob(b => deliver(b, '.png')); });

N.hooks.push(dt => {
  if (N.mode !== 'paint' || !N.seen.has('mscroll')) return false; if (play) time += dt;
  N.cycle(m.base, m.cycles, time, true, pal); N.paint(ctx, img, m.px, point >= 0 ? N.light(pal, point, .62) : pal); faces();
  const o = preview(); if (o) { for (const i of o.at) for (let k = 0; k < 3; k++) img.data[i * 4 + k] = img.data[i * 4 + k] * .2 + pal[o.px[i] * 3 + k] * .8; ctx.putImageData(img, 0, 0); }
  if (m.stamps[hot]) { const t = m.stamps[hot]; t.at.forEach((i, q) => { if (m.px[i] === t.now[q]) for (let k = 0; k < 3; k++) img.data[i * 4 + k] = img.data[i * 4 + k] * .65 + 89; }); ctx.putImageData(img, 0, 0); }
  for (let i = 0; i < 256; i++) { px2.fillStyle = N.rgb(pal, i); px2.fillRect(i % 16 * 16, (i >> 4) * 16, 16, 16); if (i >= sel[0] && i <= sel[1]) { px2.strokeStyle = '#fff'; px2.lineWidth = 2; px2.strokeRect(i % 16 * 16 + 1, (i >> 4) * 16 + 1, 14, 14); px2.strokeStyle = '#000'; px2.lineWidth = 1; px2.strokeRect(i % 16 * 16 + 2.5, (i >> 4) * 16 + 2.5, 11, 11); } }
  $('mcycles').querySelectorAll('canvas').forEach((c, j) => { const x = c.getContext('2d'), k = m.cycles[j]; for (let i = 0; i < k.n; i++) { x.fillStyle = N.rgb(pal, k.lo + i); x.fillRect(i, 0, 1, 1); } });
  return play;
});
setTool('flow'); let first; try { first = unpack(store.get('draft', '')); } catch { first = land(7); } open(first, true); gallery();
N._maker = { get m() { return m; }, pack, unpack, land };
/* Keep unsaved work when a new version of the page loads */
addEventListener('pagehide', () => store.set('draft', pack(m)));
window.claude?.hot?.snapshot?.(() => ({ draft: pack(m) })); window.claude?.hot?.ready?.(d => { try { if (d?.draft) open(unpack(d.draft), true); } catch { } });
}
