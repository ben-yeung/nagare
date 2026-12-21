/* An original grey portrait of Albert Einstein, painted stroke by stroke in code.
   Used by drift.js in place of the photo in the 1991 paper. */
(function (G) {
  const N = G.Nagare, W = 132, H = 156, { noise, cl } = N;
  N.PORTRAIT = [W, H];
  N.portrait = function () {
    const g = new Float32Array(W * H); let seed = 5; const rnd = () => N.hash(seed++, 7, 3);
    const mix = (x, y, v, a) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return; const i = y * W + x; g[i] += (v - g[i]) * Math.min(1, a); };
    const glow = (cx, cy, sx, sy, amt, rot = 0) => { const c = Math.cos(rot), s = Math.sin(rot); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = ((x - cx) * c + (y - cy) * s) / sx, v = (-(x - cx) * s + (y - cy) * c) / sy, e = u * u + v * v; if (e < 9) g[y * W + x] += amt * Math.exp(-e); } };
    /* tapered curved stroke through three points */
    const line = (p, w, v, a = 1) => { const [x0, y0, x1, y1, x2, y2] = p, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1)) * 2; for (let i = 0; i <= n; i++) { const t = i / n, q = 1 - t, X = q * q * x0 + 2 * q * t * x1 + t * t * x2, Y = q * q * y0 + 2 * q * t * y1 + t * t * y2, r = w * (.35 + .65 * Math.sin(Math.PI * Math.min(1, t * .8 + .2))); for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const d = Math.hypot(k, j); if (d <= r + .5) mix(X + k, Y + j, v, a * cl(r + .5 - d)); } } };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[y * W + x] = 74 + (noise(x / 26, y / 26, 3) - .5) * 26 - y * .1;

    /* jacket, collar and jumper */
    for (let y = 118; y < H; y++) for (let x = 0; x < W; x++) { const d = y - 122 - Math.pow(Math.abs(x - 66) / 62, 2) * 22 + 4; if (d > 0) g[y * W + x] = 44 + (noise(x / 3, y / 3, 6) - .5) * 20 + (x < 66 ? 12 : 0); }
    for (let y = 116; y < H; y++) for (let x = 0; x < W; x++) { const w = 21 - (y - 116) * .32; if (Math.abs(x - 66) < w) g[y * W + x] = 66 - Math.abs(x - 62) * .9 + (x % 4 === 0 ? -7 : 3) - cl((136 - y) / 12) * 34; }
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) line([66 + s * (22 + k), 121 + k, 66 + s * (19 + k), 136, 66 + s * (8 + k), 156], 1.2, 62 + k * 4 + (s < 0 ? 14 : 0));

    /* wild hair behind the head */
    const strand = (a, r0, len, v, w) => { const cx = 66 + Math.cos(a) * 28 * r0, cy = 64 + Math.sin(a) * 31 * r0, b = a + (rnd() - .5) * .9, dx = Math.cos(b) * len, dy = Math.sin(b) * len * .82 + Math.abs(Math.cos(a)) * len * .22; line([cx, cy, cx + dx * .55 + (rnd() - .5) * 8, cy + dy * .55 - 3, cx + dx, cy + dy], w, v, .75); };
    for (let i = 0; i < 520; i++) { const t = i / 520, a = -Math.PI * (1.17 - rnd() * 1.34), lit = cl(.55 - Math.cos(a) * .28 - Math.sin(a) * .2); strand(a, .74 + rnd() * .34, 27 - t * 9 + rnd() * 6, 92 + t * 70 + lit * 88 * t + (rnd() - .5) * 60, 1.1); }

    /* head */
    for (let y = 40; y < 130; y++) for (let x = 30; x < 102; x++) { const v = (y - 84) / 43, wide = y < 84 ? 28 : 28 - Math.pow(Math.max(0, v), 2.4) * 11, u = (x - 66) / wide, e = u * u + v * v; if (e > 1) continue; const z = Math.sqrt(1 - e), l = cl(-u * .42 - v * .12 + z * .7 + .1); mix(x, y, 84 + l * 124 + (noise(x / 4, y / 4, 8) - .5) * 9, cl((1 - e) * 9)); }
    glow(62, 55, 17, 8, 16); glow(88, 92, 7, 20, -20); glow(46, 72, 4, 9, -14); glow(86, 72, 4, 9, -16);
    /* forehead lines */
    for (const [y, a, w] of [[54, .16, 15], [59.5, .24, 18], [65, .24, 17]]) { line([66 - w, y + 1.5, 66 - w * .4, y - 2.5, 66, y + .5], .5, 92, a); line([66, y + .5, 66 + w * .4, y - 2.5, 66 + w, y + 1.5], .5, 88, a); line([66 - w, y + 3, 66 - w * .4, y - 1, 66, y + 2], .4, 215, a * .6); }
    line([63, 67, 62.5, 71, 63, 75], .5, 100, .28); line([69, 68, 69.5, 71, 69, 74], .5, 96, .3);

    /* eyes: deep sockets, heavy lids, pouches */
    for (const s of [-1, 1]) {
      const x = 66 + s * 12.5, y = 81;
      glow(x, y - 2, 9, 5, -52); glow(x - s * 6, y, 3.5, 5, -26);
      for (let i = -5; i <= 5; i++) for (let j = -2; j <= 2; j++) if ((i / 5.6) ** 2 + (j / 2.4) ** 2 < 1) mix(x + i, y + j, 168, .8);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j < 6) mix(x + i, y + j, 26, .95); mix(x - 1, y - 1, 250, 1);
      line([x - 6.5, y + 1, x, y - 4.5, x + 6.5, y + 2.2 - (s > 0 ? 0 : 1.2)], .7, 40, .85); line([x - 7, y - 2.5, x, y - 7, x + 7, y - 1.5], .5, 70, .6);
      line([x - 5.5, y + 2, x, y + 4, x + 5.5, y + 2], .5, 74, .7); line([x - 6, y + 6.5, x, y + 9.5, x + 6.5, y + 5], .6, 82, .65); line([x - 4, y + 5, x, y + 6.5, x + 4, y + 4.5], .7, 192, .4);
      for (const k of [0, 1, 2]) line([x + s * 8, y + k * 2, x + s * 11, y + k * 3, x + s * 13, y + k * 4.4 - 1], .35, 80, .5);
      /* bushy brows, raised in the middle and falling outward */
      for (let i = 0; i < 46; i++) { const t = rnd(), bx = 66 + s * (4.5 + t * 18), by = 73.5 - Math.sin(t * 2.4) * 3.6 + t * t * 5 + (rnd() - .5) * 3; line([bx, by, bx + s * 2, by - 2, bx + s * 4.5, by - .4 + t * 2], .5, i % 3 ? 58 + rnd() * 40 : 170, .8); }
    }
    /* nose */
    glow(65, 86, 3, 11, 26); glow(71, 88, 2.6, 10, -30); glow(65, 97, 5.5, 4.5, 34); glow(58.5, 98.5, 3, 3, 12); glow(73, 98, 3.2, 3.2, -12);
    line([57.5, 97, 56, 100.5, 59, 102], .5, 84, .5); line([74.5, 97, 76, 100.5, 73, 102], .5, 74, .55); line([60, 102, 62, 100.8, 64, 102.4], .8, 30, .85); line([68, 102.4, 70, 100.8, 72, 102], .8, 28, .85); line([64, 103, 66, 104, 68, 103], .5, 70, .7);
    /* cheeks and smile lines */
    glow(49, 95, 6, 6, 18); glow(82, 95, 5, 6, 10);
    glow(50, 104, 2.6, 7, -26, .5); glow(82, 104, 2.6, 7, -30, -.5); line([55, 98, 49, 102, 46.5, 111], .5, 96, .4); line([77, 98, 83, 102, 85.5, 111], .5, 84, .45); line([54, 99, 47, 104, 45, 112], .6, 208, .35); line([43, 97, 41.5, 106, 46, 116], .5, 92, .45); line([89, 97, 90.5, 106, 86, 116], .5, 70, .5);
    /* mouth, then the moustache over it */
    glow(66, 114, 13, 2.6, -46); line([56, 114.5, 66, 116.2, 76, 114.5], .8, 34, .9); glow(65, 118.6, 7, 1.8, 30); glow(66, 121.8, 8, 1.6, -26); glow(64, 124.5, 7.5, 3, 30); line([53, 121, 66, 131, 79, 121], .8, 48, .55);
    for (let i = 0; i < 330; i++) { const s = rnd() < .5 ? -1 : 1, t = rnd(), k = i / 330, bx = 66 + s * (.5 + t * 14), by = 104.2 + t * t * 3.2 + rnd() * 2.6, len = 6.8 + rnd() * 2.4 - t * 1.4; line([bx, by, bx + s * (1.4 + t * 2), by + len * .5, bx + s * (2 + t * 4.6), by + len], .5, (i % 4 === 0 ? 48 : 96) + k * 96 - (s > 0 ? 20 : 0) + (rnd() - .5) * 46, .72); }
    glow(66, 105, 2, 3, -20);

    /* hair falling in front: high hairline, tufts over the ears */
    for (let i = 0; i < 210; i++) { const s = rnd() < .5 ? -1 : 1, t = rnd(), x = 66 + s * (25 + rnd() * 5), y = 54 + t * 38; line([x, y, x + s * (7 + rnd() * 6), y - 4 + rnd() * 8, x + s * (13 + rnd() * 10) * (1 - t * .35), y + rnd() * 12 - 2], .8, 120 + rnd() * 110 - (s > 0 ? 26 : 0) - t * 26, .75); }
    for (let i = 0; i < 150; i++) { const u = rnd() * 2 - 1, x = 66 + u * 24, y = 45.5 + u * u * 9 + rnd() * 2; line([x, y, x + u * 8 + (rnd() - .5) * 9, y - 9, x + u * 17 + (rnd() - .5) * 13, y - 17 - rnd() * 8 + u * u * 8], .8, 128 + rnd() * 116 - (u > 0 ? u * 30 : 0), .72); }
    for (let i = 0; i < g.length; i++) g[i] = cl(g[i], 0, 255);
    return g;
  };
})(globalThis);
