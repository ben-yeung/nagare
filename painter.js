/* Brushes that write palette indexes, never colours. */
(function (G) {
  const { W, H, SLOT, STATIC_END } = G.Nagare;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
  const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647 - 1234567) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s = 0) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    const p = hash(i, j, s), q = hash(i + 1, j, s), r = hash(i, j + 1, s), t = hash(i + 1, j + 1, s);
    return p + (q - p) * a + (r - p + (p - q - r + t) * a) * b;
  };
  const fbm = (x, y, s = 0) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .3 + noise(x * 4.3, y * 4.3, s + 2) * .15;

  class Pic {
    constructor(seed = 1, px) { this.px = px || new Uint8Array(W * H); this.r = rng(seed); this.trails = []; this.signs = []; this.tones = {}; }
    set(x, y, i) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < W && y < H) this.px[y * W + x] = i; }
    at(x, y) { x = cl(Math.floor(x), 0, W - 1); y = cl(Math.floor(y), 0, H - 1); return this.px[y * W + x]; }
    /* A private copy of a ramp, in an 8-slot range of its own, that turns red in ink wash,
       or with ink set, keeps red paint black there */
    tone(name, lo, like, ink) { this.signs.push({ lo, name, rate: 0, like, ink }); this.tones[name] = [lo, 8]; return name; }
    /* t from 0 dark to 1 light, ordered-dithered between neighbouring slots */
    dot(x, y, name, t, d = 1) {
      x = Math.floor(x); y = Math.floor(y); const [lo, n] = this.tones[name] || SLOT[name];
      this.set(x, y, lo + cl(Math.floor(t * (n - 1) + BAYER[(y & 3) * 4 + (x & 3)] * d + .5), 0, n - 1));
    }
    cyc(x, y, name, phase) { const [lo, n] = SLOT[name]; this.set(x, y, lo + ((Math.floor(phase) % n) + n) % n); }
    rect(x, y, w, h, name, t, d = 0) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, name, typeof t === 'function' ? t(i / w, j / h, i, j) : t, d); }
    line(x0, y0, x1, y1, name, t, w = 1) {
      const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
      for (let i = 0; i <= n; i++) for (let k = 0; k < w; k++) this.dot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + k, name, t, 0);
    }
    disc(cx, cy, r, f) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) f(cx + x, cy + y, Math.hypot(x, y) / r, x / r, y / r); }

    sky(y1) { for (let y = 0; y < y1; y++) for (let x = 0; x < W; x++) this.dot(x, y, 'sky', y / y1 + (fbm(x / 90, y / 14, 9) - .5) * .1, 1.2); }
    /* Print-style cloud bands */
    cloud(cx, cy, w, h, t = .85) {
      for (let y = -h; y <= h; y++) {
        const k = 1 - Math.abs(y) / (h + 1), hw = w * (.35 + .65 * k) * (.75 + .5 * noise(cy + y, cx, 5));
        const o = (noise(y * .7, cx, 8) - .5) * w * .5;
        for (let x = -hw; x <= hw; x++) { const e = 1 - Math.abs(x) / hw; if (e < .15 && hash(cx + x, y) > e * 6) continue; this.dot(cx + x + o, cy + y, 'sky', t + (y < 0 ? .08 : -.1) + (hash(x >> 2, y) - .5) * .04, 1); }
      }
    }
    ridge(f, name, t0, t1, s = 1, bottom = H) {
      for (let x = 0; x < W; x++) { const y0 = f(x); for (let y = Math.floor(y0); y < bottom; y++) {
        const d = y - y0, st = fbm((x + d * .8) / 7, d / 22, s), l = noise((x - d * .6) / 16, d / 30, s + 4);
        this.dot(x, y, name, t0 + (t1 - t0) * cl(d / (bottom - y0)) + (st - .5) * .5 + (l - .5) * .5, 1);
      } }
    }
    fuji(cx, top, base, hw) {
      for (let y = top; y < base; y++) {
        const f = (y - top) / (base - top), w = 7 + (hw - 7) * Math.pow(f, 1.55);
        for (let x = Math.floor(-w); x <= w; x++) {
          const u = x / w; if (y < top + 2 && noise(x * .6, 3, 2) > .55) continue;
          const jag = .3 + (noise(u * 9 + 20, 1, 7) - .5) * .34 + (noise(u * 30, 2, 8) - .5) * .16;
          const rib = noise(u * 16 + 5, f * 2.2, 6);
          if (f < jag) this.dot(cx + x, y, 'snow', .82 - (u > -.05 + rib * .3 ? .42 : 0) + (rib - .5) * .35, 1);
          else this.dot(cx + x, y, 'far', .1 + f * .85 + (u > .02 ? -.14 : .08) + (rib - .5) * .3, 1);
        }
      }
    }
    cedar(x, by, h, name, t0, t1) {
      const L = Math.max(3, h / 7), hw = h * .24;
      for (let j = 0; j < h; j++) {
        const f = j / h, l = (j % L) / L, w = hw * Math.pow(f, .85) * (.6 + .5 * l) + .4;
        for (let i = -Math.ceil(w); i <= w; i++) { const e = Math.abs(i) / w; if (e > .7 && hash(x + i, by + j, 3) > .55) continue;
          this.dot(x + i, by - h + j, name, t0 + (t1 - t0) * cl(.55 - i / (w + 1) * .4 + (.5 - l) * .7 + (hash(x + i, j, 5) - .5) * .4), .8); }
      }
    }
    forest(f, name, t0, t1, h, gap = 5) { for (let x = -4; x < W + 6; x += gap * (.6 + this.r() * .8)) this.cedar(x, f(x) + h * .4, h * (.65 + this.r() * .6), name, t0, t1); }
    fog(y0, y1, name, t, k = 1, s = 3) {
      for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
        const f = (y - y0) / (y1 - y0), a = Math.sin(f * Math.PI) * k * (.4 + fbm(x / 40, y / 9, s));
        if (a > BAYER[(y & 3) * 4 + (x & 3)] + .5) this.dot(x, y, name, t, 1);
      }
    }
    /* Drifting mist: slots follow noise contours so the haze seems to roll */
    mist(cx, cy, rx, ry, k = 1, s = 1) {
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
        const d = Math.hypot(x / rx, y / ry); if (d > 1) continue; const X = cx + x, Y = cy + y;
        const n = fbm(X / 22, Y / 10, s); if ((1 - d) * k * (.35 + n * 1.3) > BAYER[(Math.floor(Y) & 3) * 4 + (Math.floor(X) & 3)] + .5) this.cyc(X, Y, 'mist', n * 26 + Y * .3);
      }
    }
    /* Faceted cliff: stretched cells, lit from the upper left */
    rock(inside, cw = 13, ch = 19, lo = .1, hi = .8, s = 1, moss = 0, shade) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!inside(x, y)) continue;
        const wx = x + (noise(x / 9, y / 9, s) - .5) * 9, wy = y + (noise(x / 9, y / 9, s + 9) - .5) * 9;
        const gx = Math.floor(wx / cw), gy = Math.floor(wy / ch); let a = 9e9, b = 9e9, px = 0, py = 0, id = 0;
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
          const X = (gx + i + .15 + .7 * hash(gx + i, gy + j, s)) * cw, Y = (gy + j + .15 + .7 * hash(gx + i, gy + j, s + 5)) * ch;
          const d = Math.hypot((wx - X) / cw, (wy - Y) / ch); if (d < a) { b = a; a = d; px = X; py = Y; id = hash(gx + i, gy + j, s + 7); } else if (d < b) b = d;
        }
        const u = (wx - px) / cw, v = (wy - py) / ch, e = b - a;
        let t = lo + (hi - lo) * cl(.42 + (id - .5) * .4 - u * .55 - v * .6 + (noise(x / 2.5, y / 5, s) - .5) * .28);
        if (e < .1) t *= .3; else if (e < .18 && u + v < 0) t += .14;
        if (shade) t *= shade(x, y);
        if (moss && v < -.12 && e > .08 && fbm(x / 14, y / 10, s + 3) < moss) this.dot(x, y, 'leaf', t * .8 + .02, 1); else this.dot(x, y, 'rock', t, .9);
      }
    }
    boulder(cx, cy, rx, ry, lo = .1, hi = .8, moss = .4) {
      const s = Math.floor(cx * 7 + cy); this.rock((x, y) => { const u = (x - cx) / rx, v = (y - cy) / ry; return v < .75 && u * u + v * v * (v > 0 ? .6 : 1) < 1 + (noise(x / 5, y / 5, s) - .5) * .5; }, rx * .8, ry * .9, lo, hi, s, moss, (x, y) => 1.15 - cl((y - cy) / ry) * .7);
    }
    /* Leaf cluster built from small dabs, dark at the back to bright in front */
    blob(cx, cy, rx, ry, name = 'leaf', lo = .05, hi = 1, leaf = 2, dens = 1) {
      const n = rx * ry * .9 * dens;
      for (let i = 0; i < n; i++) {
        const u = i / n, a = this.r() * 6.283, q = Math.sqrt(this.r()) * (1.05 - u * .22), x = Math.cos(a) * q - u * .16, y = Math.sin(a) * q - u * .2;
        const l = cl(.5 - x * .35 - y * .6), t = lo + (hi - lo) * cl(u * .55 * (.4 + l) + l * l * .55 - .04 + (this.r() - .5) * .16);
        const X = cx + x * rx, Y = cy + y * ry;
        this.dot(X, Y, name, t, .4); this.dot(X + 1, Y, name, t - .05, .4);
        if (leaf > 1) { this.dot(X, Y + 1, name, t - .1, .4); if (this.r() < .5) this.dot(X - 1, Y + 1, name, t - .14, .4); }
        if (leaf > 2) { this.dot(X + 1, Y + 1, name, t - .16, .4); this.dot(X - 1, Y, name, t, .4); }
      }
    }
    limb(pts, w0, w1, name = 'wood') {
      const n = 90; for (let i = 0; i < n; i++) {
        const p = i / n * (pts.length - 1), k = Math.floor(p), f = p - k, g = f * f * (3 - 2 * f), a = pts[k], b = pts[k + 1];
        const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * g, w = w0 + (w1 - w0) * i / n;
        const m = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * (pts.length - 1) / n * 1.6) + 2;
        for (let q = 0; q < m; q++) for (let d = -w; d <= w; d++) this.dot(x + d + (b[0] - a[0]) / n * q, y + (b[1] - a[1]) / n * q, name, .42 - d / (w + .5) * .32 + (hash(x + d, y, 4) - .5) * .25, .5);
      }
    }
    /* Garden pine: leaning trunk and flat cloud pads */
    pine(x, by, h, dir = 1, name = 'leaf') {
      this.limb([[x, by], [x + dir * h * .1, by - h * .35], [x - dir * h * .06, by - h * .62], [x + dir * h * .08, by - h * .92]], h * .045 + .5, .6);
      const pads = [[.42, -.42, .3], [-.36, -.55, .27], [.3, -.7, .25], [-.18, -.82, .22], [.08, -1, .24]];
      for (const [a, b, r] of pads) { this.limb([[x, by + (b + .1) * h], [x + dir * a * h, by + b * h + 1]], 1, .5); this.blob(x + dir * a * h, by + b * h, r * h, r * h * .36, name, .02, .78, h > 40 ? 2 : 1, 1.5); }
    }
    tree(x, by, h, name = 'bloom', lean = 0) {
      this.limb([[x, by], [x + lean * .3 - 2, by - h * .3], [x + lean, by - h * .62]], h * .045 + .6, 1);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 2, q = i < 8 ? .3 : 0; this.blob(x + lean + Math.cos(a) * h * q * 1.25, by - h * .7 + Math.sin(a) * h * q * .7, h * .25, h * .18, name, .06, .98, h > 34 ? 2 : 1); }
    }
    torii(cx, by, h, name = 'red') {
      const w = h * .42, p = Math.max(1, h * .045), th = Math.max(2, h * .07);
      const col = (x, y0, y1, r) => { for (let y = y0; y < y1; y++) for (let i = -r; i <= r; i++) this.dot(x + i, y, name, .72 - (i + r) / (2 * r + 1) * .55 + (hash(x + i, y, 2) - .5) * .12, .5); };
      col(cx - w, by - h * .84, by, p); col(cx + w, by - h * .84, by, p);
      for (const s of [-1, 1]) this.rect(cx + s * w - p - 1, by - Math.max(2, h * .07), p * 2 + 3, Math.max(2, h * .07), 'ink', 0);
      this.rect(cx - w * 1.25, by - h * .66, w * 2.5, th * .8, name, (u, v) => .75 - v * .5);
      this.rect(cx - p * .8, by - h * .84, p * 1.6 + 1, h * .19, name, .4);
      for (let i = -w * 1.55; i <= w * 1.55; i++) { const c = Math.pow(Math.abs(i) / (w * 1.55), 2.4) * h * .07, y = by - h * .87 - c;
        for (let j = 0; j < th * 1.5; j++) this.dot(cx + i, y + j, name, .9 - j / th * .5, .3);
        this.dot(cx + i, y - 1, 'ink', 0); this.dot(cx + i, y - 2, 'stone', .35, 0); if (h > 40) this.dot(cx + i, y - 3, 'stone', .7, 0); }
    }
    roof(cx, y, w, h, over = 4, name = 'stone', snow = 0) {
      for (let j = 0; j < h; j++) { const f = j / (h - 1 || 1), hw = w * (.45 + .55 * Math.pow(f, 1.5)) + (f > .8 ? over * (f - .8) * 5 : 0), lift = 0;
        for (let i = -hw; i <= hw; i++) this.dot(cx + i, y + j - lift, snow && f < .85 ? 'snow' : name, (snow && f < .85 ? .75 : .5) - i / hw * .16 - f * .2 + (Math.floor(i) % 3 === 0 ? -.16 : .06), .4); }
      this.line(cx - w - over, y + h - 1, cx - w - over + 2, y + h - 2, name, .7); this.line(cx + w + over, y + h - 2, cx + w + over - 2, y + h - 1, name, .5);
    }
    pagoda(cx, by, s = 1, tiers = 5) {
      let y = by; for (let k = 0; k < tiers; k++) { const w = (11 - k * 1.25) * s, bh = 5 * s, rh = 4 * s;
        this.rect(cx - w * .62, y - bh, w * 1.24, bh, 'red', (u, v, i) => (i % 3 === 0 ? .25 : .6) - u * .2);
        for (let i = -1; i <= 1; i++) this.rect(cx + i * w * .36 - .5, y - bh + 1.5, 2 * s, bh - 2, 'glow', .75);
        this.roof(cx, y - bh - rh + 1, w, rh, 2.5 * s); y -= bh + rh - 1; }
      this.line(cx, y - 9 * s, cx, y, 'wood', .6); for (let i = 0; i < 3; i++) this.line(cx - 1, y - 3 - i * 2, cx + 1, y - 3 - i * 2, 'wood', .8);
    }
    stoneLamp(cx, by, s = 1) {
      const R = (x, y, w, h, t) => this.rect(cx + x * s, by + y * s, w * s, h * s, 'stone', u => t - u * .35, .4);
      R(-4, -2, 9, 2, .6); R(-1.5, -9, 4, 7, .65); R(-3.5, -11, 8, 2, .75); R(-3, -15, 7, 4, .5);
      for (let y = -15; y < -11; y++) for (let x = -1; x < 2; x++) this.cyc(cx + x * s, by + y * s, 'flame', x + y);
      R(-5, -17, 11, 2, .7); R(-3, -19, 7, 2, .85); R(-.5, -21, 2, 2, .8);
    }
    lantern(cx, cy, rx = 4, ry = 6, ph = 0) {
      for (let y = -ry; y <= ry; y++) { const w = rx * Math.sqrt(1 - Math.pow(y / (ry + .8), 2)); for (let x = -Math.round(w); x <= Math.round(w); x++) {
        if (Math.abs(y) === ry) this.dot(cx + x, cy + y, 'ink', 0); else if (Math.abs(x) >= w - .7 || (y + 20) % 3 === 0 && Math.abs(x) > rx * .4) this.dot(cx + x, cy + y, 'red', .72 - x / rx * .2); else this.cyc(cx + x, cy + y, 'flame', ph + Math.abs(x) * .8 + Math.abs(y) * .4); } }
    }
    /* Falling water: each column gets a phase, and slots climb with y */
    falls(x0, x1, y0, y1, s = 1, speed = .85) {
      for (let y = y0; y < y1; y++) { const a = x0(y), b = x1(y); for (let x = Math.floor(a); x < b; x++) {
        const e = Math.min(x - a, b - x); if (e < 1.6 && hash(x, y >> 2, s) > .6) continue;
        const X = (x - a) / (b - a) * 40; const o = noise(X * .8, 0, s) * 26 + hash(x, 0, s) * 5 + noise(X * .5, y / 16, s + 2) * 8;
        this.cyc(x, y, 'fall', o + Math.pow(y - y0 + 6, .92) * speed); } }
    }
    /* Flat water: slots follow stretched noise contours toward the viewer */
    water(inside, name, s = 1, k = 1) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = inside(x, y); if (!q) continue; const d = q === true ? 1 : q;
        this.cyc(x, y, name, fbm(x / (26 * d), y / (2.6 * d), s) * 34 * k + y * .5 + hash(x >> 1, y, s) * 1.3); }
    }
    ripples(cx, cy, r, name = 'river', sq = .3, s = 1, k = .9) {
      for (let y = -r * sq; y <= r * sq; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y / sq); if (d > r) continue;
        if (1.1 - d / r < hash(cx + x, cy + y, s)) continue; this.cyc(cx + x, cy + y, name, d * k + noise((cx + x) / 6, y, s) * 4); }
    }
    /* One reflection rule for every scene. A pixel d rows below a waterline
       shows the pixel d rows above it, one shade darker, with a wobble and
       gaps that grow with distance. Gaps show the moving water beneath.
       Lamps turn into cycling glints and falls into cycling river slots. */
    wet(x, y, d, span, i, keep, s) {
      if (i === 255 || i >= 192 && i < 200 || noise(x / 13, y / 1.3, s + 3) > keep - d / span * .35) return;
      if (this.signs.some(g => i >= g.lo && i < g.lo + 8)) return this.set(x, y, i); /* a sign's reflection blinks with the sign */
      if (i >= 200 && i < 208) return this.cyc(x, y, 'glint', y * .7 + x * .1);
      if (i >= 144 && i < 160) return this.cyc(x, y, 'river', i + y * .6);
      if (i >= STATIC_END) return;
      for (const k in SLOT) { const [lo, n] = SLOT[k]; if (i > lo && i < lo + n && k !== 'sky' && k !== 'orb') { i--; break; } }
      this.set(x, y, i);
    }
    wob(x, y, d, s) { return Math.round((noise(x / 30, y / 1.6, s) - .5) * (1.5 + d * .14)); }
    /* Reflect the painted background. yw is a waterline, or a function of x.
       skip leaves out flat ground between the water and what stands behind it. */
    reflect(yw, y1, inside, keep = .66, s = 4, skip = () => 0) {
      const src = this.px.slice(), f = typeof yw === 'function' ? yw : () => yw;
      for (let x = 0; x < W; x++) { const w = Math.ceil(f(x)); for (let y = w; y < y1; y++) { if (!inside(x, y)) continue;
        const d = y - w, X = cl(x + this.wob(x, y, d, s), 0, W - 1), Y = Math.ceil(f(X)) - 1 - d - Math.round(skip(X)); if (Y >= 0) this.wet(x, y, d, y1 - w, src[Y * W + X], keep, s); } }
    }
    /* Wet asphalt. Same rule as reflect, but rough ground loses detail, so the
       scene draws a plain version of its lights (draw) and that is mirrored.
       squash above 1 fits more of the building into a shallow strip of road.
       dim(slot, fade) darkens with distance, and the far end thins out. */
    gloss(yw, inside, draw, squash = 1, keep = .82, dim = i => i, s = 4) {
      const q = new Pic(1), f = typeof yw === 'function' ? yw : () => yw; q.px.fill(255); draw(q);
      for (let x = 0; x < W; x++) { const w = Math.ceil(f(x)); for (let y = w; y < H; y++) { if (!inside(x, y)) continue;
        const d = y - w, X = cl(x + this.wob(x, y, d, s), 0, W - 1), Y = Math.ceil(f(X)) - 1 - Math.round(d * squash), t = d / (H - w), b = BAYER[(y & 3) * 4 + (x & 3)] + .5;
        if (Y >= 0 && b > (t - .5) * .8) this.wet(x, y, d, H - w, dim(q.px[Y * W + X], t + b * .3), keep, s); } }
    }
    /* Reflect one object that stands in the water with its foot at yb */
    mirror(yb, span, draw, inside = () => true, keep = .8, s = 4) {
      const q = new Pic(1); q.px.fill(255); draw(q);
      for (let d = 0; d < span; d++) for (let x = 0; x < W; x++) { const y = yb + d, X = x + this.wob(x, y, d, s); if (y >= H || yb - 1 - d < 0 || X < 0 || X >= W || !inside(x, y)) continue; this.wet(x, y, d, span, q.px[(yb - 1 - d) * W + X], keep, s); }
    }
    /* Something falling in front of the picture. Queued, resolved in finish() */
    trail(x, y, dx, dy, sway, len, shape, ph) { this.trails.push({ x, y, dx, dy, sway, len, shape, ph }); }
    finish(meta) {
      /* A flake over still paint needs 8 slots that all hold the paint colour
         except one. Pick the most covered backgrounds, then lay the trails. */
      const o = meta.over || { slots: [], name: '', rate: 0 }, front = [], spots = [], count = new Map();
      for (const t of this.trails) for (let k = 0; k < t.len; k++) {
        const [x, y] = (t.at ? t.at(k) : [t.x + t.dx * k + Math.sin(k * .42 + t.ph) * t.sway, t.y + t.dy * k]).map(Math.round);
        for (const [i, j, w] of t.shape) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H || o.dry && o.dry(X, Y)) continue; const p = Y * W + X, b = o.swap ? o.swap(this.px[p]) : this.px[p], ph = k + t.ph * 3 + (w || 0) | 0, f = o.front && o.front(b, X, Y); if (f) { front.push([p, ph, f]); continue; } if (b >= STATIC_END && !(o.over || []).some(lo => b >= lo && b < lo + 8)) continue; spots.push([p, k + t.ph * 3 + (w || 0) | 0, b]); count.set(b, (count.get(b) || 0) + 1); }
      }
      const fam = b => { for (const k in SLOT) if (b >= SLOT[k][0] && b < SLOT[k][0] + SLOT[k][1]) return b < STATIC_END ? k : b; return b; }, bases = (o.bases || []).slice(); /* a scene may name its backgrounds itself */
      const reach = o.reach || 1;
      while (bases.length < o.slots.length) { let best = -1, bs = 0; for (const [b] of count) { if (bases.some(q => Math.abs(q - b) <= reach && fam(q) === fam(b))) continue; let n = 0; for (let d = -reach; d <= reach; d++) if (fam(b + d) === fam(b)) n += (count.get(b + d) || 0) / (1 + Math.abs(d) * .3); if (n > bs) bs = n, best = b; } if (best < 0) break; bases.push(best); }
      for (const [p, k, b] of spots) { let q = -1, m = (o.exact || []).includes(fam(b)) ? 1 : reach + 1; bases.forEach((v, i) => { const d = Math.abs(v - b); if (d < m && fam(v) === fam(b)) m = d, q = i; }); if (q >= 0) this.px[p] = o.slots[q] + ((k % 8) + 8) % 8; }
      /* front(slot, x, y) names an 8-slot sign range, so drops also cross lit signs */
      for (const [p, k, f] of front) this.px[p] = f + ((k % 8) + 8) % 8;
      const overlays = bases.map((base, i) => ({ base, lo: o.slots[i], rate: o.rate, name: o.name, a: o.a || 1, ink: o.ink, tail: o.tail || 0, quiet: o.quiet })).concat(this.signs);
      return Object.assign({ px: this.px, overlays }, meta);
    }
  }
  G.Nagare.Pic = Pic; Object.assign(G.Nagare, { noise, fbm, hash, cl });
})(globalThis);
