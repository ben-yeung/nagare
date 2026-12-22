/* Five more places: a corner konbini, the Lawson under Fuji, Akihabara,
   the deer of Nara and a bonsai garden.
   The city scenes add "signs": eight-slot ranges with their own colours. */
(function (G) {
  const N = G.Nagare, { W, H, Pic, noise, fbm, hash, cl } = N;

  /* 16 by 16 letters, one hex word per row */
  const KANJI = {
    '2': '00003c006600c300c300c30006000c0038006000c000c000c000ff0000000000', '4': '00000200060006000e000a001a001200320022006200ff000700020000000000',
    'な': '0200020006007fbc7fbe0c02082018201020302023e066700438046c07c00000', 'が': '0408041c041e042e7fb47fd8084c184410461042304020c060804f8000000000', 'れ': '08001800180018f0f9f87b181e181c183818383078307830d833d81e18000000',
    'マ': '0000000000007ffe3ffe000c000c18180e30076001c000c00060006000000000', 'ー': '00000000000000000000000000003ffc3ffc0000000000000000000000000000', 'ト': '100010001000100010001c001f8013e010781018100010001000100010000000',
    'ア': '00007ffc3ffe0006030c030c031803300360060006000c001800700000000000', 'ニ': '0000000000003ffc1ff8000000000000000000000000000000007ffe00000000', 'メ': '000000080008001808100e3007e001e000f00198030c06001c00300000000000',
    'ゲ': '003c0c1e0c0e18001ffe3ffc30606060c0c000c00180018003000e0038000000', 'ム': '0000010001000100030002000600042004300c100818180c10fc7f8600020000', 'カ': '0100010001003ffc3ffc0104030402040204060404040c04180c30f800000000', 'ラ': '00001ff81ff8000000003ffc3ffc00040004000c00080018003000e01f800000',
    '電': '3ffc3ff8fffefffefffe1b7000007ffc7ffc7ffc630c7ffc6303030301fe0000', '気': '180018001ffe3ffc3ffc67f8fff81ff830d81d980718071b0d9b38cf60660000', '街': '1980319f318e67e0dbc0319f3ffe77e6f18637e63186318631f63f06301c0000',
    '秋': '0e307c30783019b319b3ffb67cf67cfc7e30d878d87818cc18cc19861b030000', '葉': '06600660ffff7ffe1b30ffff7ffe1bf019e01ffc0180fffe07e01db8f18f0000', '原': '00003ffe3ffc31803ffc3ffc3ffc3ffc3ffc67f866d866cc6cc6d8c3c3800000',
  };
  const write = (s, x, y, f, down) => [...s].forEach((c, n) => { const g = KANJI[c]; if (g) for (let j = 0; j < 16; j++) { const v = parseInt(g.slice(j * 4, j * 4 + 4), 16); for (let i = 0; i < 16; i++) if (v >> (15 - i) & 1) f(x + i + (down ? 0 : n * 16), y + j + (down ? n * 16 : 0)); } });
  const box = (x, y, w, h, f) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) f(x + i, y + j, i, j); };
  const pen = (p, lo) => (x, y, k) => p.set(x, y, lo + ((Math.floor(k) % 8) + 8) % 8);

  const PAD = ['............', '............', '..rr....rr..', '.rrrrrrrrrr.', 'rrwrrrrrryrr', 'rwwwrkkryryr', 'rrwrrrrrryrr', 'rrrrrrrrrrrr', 'rrrr....rrrr', 'rrr......rrr', '.r........r.', '............'];
  const PHONES = ['...rrrrrr...', '..rrrrrrrr..', '.rr......rr.', '.r........r.', '.r........r.', 'bbb......bbb', 'bbbb....bbbb', 'bwbb....bbwb', 'bwbb....bbwb', 'bbbb....bbbb', 'bbb......bbb', '............'];
  const sprite = (rows, x, y, f, z = 1) => rows.forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') box(x + i * z, y + j * z, z, z, (a, b) => f(a, b, c)); }));

  /* What a shop has on its shelves, from the store's own two sets of eight colours. Each hue is
     three of them, light, mid and dark, so goods are lit from the front left and turn away on
     the right. A product fills a few places side by side, as it does in a real shop */
  function stock(A, B, hues) {
    const put = (x, y, q) => (q[0] ? B : A)(x, y, q[1]), WHITE = [[0, 0], [1, 0], [1, 1]], DARK = [1, 2];
    const pick = (a, b, s) => hues[Math.floor(hash(a, b, s) * hues.length)];
    /* one item, as [tone, hue] at (i, j) in a w by h space; nothing means the shelf shows */
    const ITEMS = {
      can: [3, (i, j) => j === 0 ? [1, 2] : [i === 0 ? 0 : i === 1 ? 1 : 2, j === 2 ? 1 : 0]],
      bottle: [3, (i, j, h) => j === 0 ? i === 1 && [1, 1] : [i === 0 ? 0 : i === 1 ? 1 : 2, j === h - 2 ? 1 : 0]],
      box: [5, (i, j, h) => i === 4 ? [2, 0] : j === 0 ? [0, 0] : i > 0 && i < 3 && j > 0 && j < h - 1 ? [i - 1, 1] : [1, 0]],
      bag: [5, (i, j, h) => j === 0 ? [i % 2, 0] : j === h - 1 && (i === 0 || i === 4) ? 0 : i === 2 && j < h - 1 ? [1, 1] : [i === 0 ? 0 : i > 2 ? 2 - (i + j) % 2 : 1, 0]],
      cup: [4, (i, j, h) => j === 0 ? [i > 2 ? 1 : 0, 2] : j === h - 1 && i === 3 ? 0 : [i === 0 ? 0 : i === 3 ? 2 : 1, j === 2 ? 1 : 0]],
      rice: [5, (i, j, h) => Math.abs(i - 2) > j * 2.4 / (h - 1) + .1 ? 0 : j > h - 3 && i > 0 && i < 4 && i !== 3 ? [2, 3] : [i > 2 ? 1 : 0, 2]],
    };
    /* a shelf: shade under the board above, goods, then the lit rail with its price tags */
    const shelf = (x0, y0, w, h, s, kinds, back = 1) => {
      box(x0, y0, w, h, (x, y, i, j) => j === h - 1 ? A(x, y, 0) : B(x, y, j === 0 ? 2 : j === 1 && (x + y) % 2 ? 2 : back));
      for (let x = x0, n = 0; x < x0 + w; n++) {
        const left = x0 + w - x, kind = kinds[Math.floor(hash(n, y0, s) * kinds.length)], [iw, f] = ITEMS[left < 6 && left < ITEMS[kind][0] ? 'can' : kind], a = pick(n, y0, s + 1), b = pick(n, y0, s + 2), many = iw > 4 ? 1 + (hash(n, y0, s + 3) > .55) : 2 + Math.floor(hash(n, y0, s + 3) * 2.4), H = h - 2, end = x0 + w;
        if (x + iw > end) break;
        for (let k = 0; k < many && x + iw <= end; k++, x += iw) { if (k && hash(x, y0, s + 4) > .95) continue; /* sold */
          box(x, y0 + 1, iw, H, (X, Y, i, j) => { const q = f(i, j, H); if (q) put(X, Y, [a, b === a ? WHITE : b, WHITE, [DARK, DARK, [1, 7]]][q[1]][q[0]]); }); }
        if (x - 2 > x0) { put(x - 3, y0 + h - 1, n % 3 ? [0, 6] : [0, 5]); put(x - 2, y0 + h - 1, [1, 1]); }
        if (iw > 3 && hash(n, y0, s + 5) > .5) x++;
      } };
    /* a cooler: lit header, two shelves of drinks, framed doors with a gleam across the glass */
    const cooler = (x0, y0, w, s) => {
      box(x0, y0, w, 1, (x, y) => A(x, y, 0));
      for (let k = 0; k * 15 < w; k++) { const x = x0 + k * 15, d = Math.min(15, w - k * 15); shelf(x, y0 + 1, d - 1, 6, s + k, ['bottle', 'can', 'bottle'], 0); shelf(x, y0 + 7, d - 1, 6, s + k + 40, ['bottle', 'can', 'cup'], 0);
        box(x + d - 1, y0, 1, 13, (X, Y) => B(X, Y, 2)); box(x + d - 2, y0 + 5, 1, 4, (X, Y) => B(X, Y, 1)); for (let j = 1; j < 6; j++) if (d > 9) A(x + 8 - j, y0 + j, 0); } };
    /* magazines face out in two tiers. A cover is a wash from light to dark, a masthead, a picture
       and a line or two of type; each leans a shadow on the next, and a wire lip holds the row */
    const magazines = (x0, y0, w, h, s) => { const T = Math.floor((h - 1) / 2);
      box(x0, y0, w, h, (x, y) => B(x, y, 2));
      for (let t = 0; t < 2; t++) for (let k = 0; k * 7 < w; k++) { const n = k * 3 + t * 4 + s, c = hues[n % hues.length], o = hues[(n + 2) % hues.length], kind = (k + t * 2 + s) % 4, up = hash(k, t, s + 3) > .7 ? 1 : 0;
        box(x0 + k * 7, y0 + 1 + t * T - (t ? up : 0), Math.min(7, w - k * 7), T - 1 + (t ? up : 0), (x, y, i, j) => {
          if (i === 6) return B(x, y, 2); if (j === 0 && i < 6) return put(x, y, i === 5 ? c[1] : c[0]);
          if (j < 3) return put(x, y, j === 1 ? i > 0 && i < 5 && hash(i, k, s + t) > .25 ? WHITE[0] : c[1] : c[1]);
          const v = (i + (j - 3) * 1.4) / 11, wash = c[v + ((x & 1) * 2 + (y & 1) * (3 - (x & 1) * 4)) * .11 > .62 ? 2 : v < .12 ? 0 : 1];
          if (kind === 0) return put(x, y, j - 3 >= Math.abs(i - 3) ? j === 3 ? WHITE[0] : o[i > 3 ? 2 : 1] : wash); /* a mountain */
          if (kind === 1) return put(x, y, Math.hypot(i - 2.5, j - 4.5) < 1.7 ? o[i > 2 ? 1 : 0] : wash); /* a sun, or a dish */
          if (kind === 2) return put(x, y, j % 2 && i > 0 && i < 5 - (j > 4) ? WHITE[0] : wash); /* all type */
          put(x, y, i > 2 && j < 6 ? o[i > 4 ? 2 : i > 3 ? 1 : 0] : i < 2 && j % 2 ? WHITE[0] : wash); }); } /* a photo beside type */
      for (let t = 1; t < 3; t++) box(x0, y0 + t * T, w, 1, (x, y, i) => i % 7 === 6 ? B(x, y, 1) : A(x, y, i % 7 === 1 ? 0 : 1)); };
    return { shelf, cooler, magazines };
  }
  /* Proportions follow real suburban stores: about four times as wide as tall,
     a slim lit sign band, bright ceiling, goods only in the lower half */
  function konbini() {
    const p = new Pic(63), yw = 170, L = 14, R = 322;
    p.signs = [
      { lo: 144, name: 'store', rate: 0, seal: [4, 5], sign: ['#fbfeff', '#e3efe9', '#12a45a', '#1467c4', '#ff7d4a', '#e23c50', '#ffd451', '#23424e'] },
      { lo: 152, name: 'shelves', rate: 0, sign: ['#c3d3cf', '#93a9aa', '#5d7780', '#fff1c9', '#7cc274', '#6fb0e4', '#f2a0ae', '#3a5a66'] },
      /* rain in front of the shop: one range for each colour it crosses */
      ...[[192, '#fbfeff', '#a3bac6'], [200, '#e3efe9', '#93acb8'], [208, '#12a45a', '#8fd0b4'], [216, '#e23c50', '#f0a4ae']].map(([lo, c, d]) => ({ lo, name: 'rain on the shop', rate: 13, seal: lo === 216 ? [1, 2, 3, 4, 5, 6] : undefined, sign: [d, c, c, c, c, c, c, d] })),
    ];
    const A = pen(p, 144), B = pen(p, 152), put = (x, y, q) => (q[0] ? B : A)(x, y, q[1]);
    const good = (x, y, s) => { const h = hash(x, y, s); return h < .14 ? [0, 5] : h < .28 ? [0, 6] : h < .38 ? [0, 2] : h < .48 ? [0, 3] : h < .58 ? [0, 4] : h < .7 ? [1, 4] : h < .82 ? [1, 5] : h < .92 ? [1, 6] : [0, 0]; };
    /* summer sky with a tower of cloud */
    p.sky(140); p.disc(66, 30, 8, (x, y) => p.set(x, y, 141));
    const puff = [[206, 92, 15], [222, 82, 17], [240, 76, 20], [256, 62, 18], [264, 46, 17], [279, 34, 16], [296, 29, 14], [310, 38, 16], [320, 52, 18], [288, 56, 26], [336, 68, 18], [354, 80, 17], [374, 88, 16], [266, 84, 30], [312, 84, 30], [232, 96, 18]];
    for (let y = 8; y < 118; y++) for (let x = 180; x < W; x++) { let z = -1, t = 0; const X = x + (noise(x / 5, y / 5, 7) - .5) * 5, Y = y + (noise(x / 5, y / 5, 8) - .5) * 5;
      for (const [a, b, q] of puff) { const u = (X - a) / q, v = (Y - b) / q, d = 1 - u * u - v * v; if (d > 0 && Math.sqrt(d) * q + b * .25 > z) { z = Math.sqrt(d) * q + b * .25; t = .9 - v * .2 - u * .13 - cl((y - 50) / 60) * .12; } }
      if (z > 0) p.dot(x, y, 'sky', cl(t, .62, 1), 1); }
    p.cloud(120, 52, 50, 3, .78); p.cloud(30, 66, 46, 3, .9);
    p.ridge(x => 96 + fbm(x / 60, 3, 14) * 24, 'far', .15, .9, 4, 140); p.forest(x => 116 + noise(x / 30, 2, 4) * 8, 'mid', .1, .7, 13, 4);
    /* an apartment block behind the shop, balconies on its end */
    p.rect(98, 40, 96, 60, 'stone', (u, v) => .5 - u * .16 - v * .1, .7); p.rect(96, 38, 100, 3, 'stone', .7, .4); p.rect(180, 40, 14, 60, 'stone', .2, .6);
    for (let f = 0; f < 4; f++) { for (let k = 0; k < 5; k++) { const x = 104 + k * 15, y = 46 + f * 13, on = hash(k, f, 9) > .62; p.rect(x - 1, y - 1, 10, 9, 'stone', .22); p.rect(x, y, 8, 7, on ? 'glow' : 'far', (u, v, i) => i === 4 ? .1 : on ? .85 : .3, .5); } p.rect(182, 49 + f * 13, 16, 5, 'stone', (u, v) => .62 - v * .3, .4); p.rect(182, 45 + f * 13, 11, 4, 'ink', 0); }
    p.rect(150, 31, 14, 7, 'stone', .55, .5); p.line(172, 24, 172, 38, 'ink', 0);
    p.blob(6, 126, 24, 18, 'leaf', .03, .85); p.blob(336, 118, 20, 15, 'bloom', .06, .95); p.blob(372, 122, 22, 17, 'leaf', .04, .85);
    p.rect(324, 134, 60, yw - 134, 'stone', (u, v, i, j) => .42 + (j % 6 === 5 || (i + (j / 6 | 0) * 6) % 12 === 11 ? -.14 : 0), .5); p.rect(322, 132, 62, 2, 'stone', .7);
    /* power pole with its transformer, and wires */
    p.rect(26, 14, 3, 76, 'stone', u => .55 - u * .35); p.rect(15, 20, 25, 2, 'wood', .4); p.rect(18, 28, 19, 2, 'wood', .35); p.rect(30, 34, 7, 11, 'stone', (u, v, i, j) => .62 - u * .4 - (j % 4 === 3 ? .12 : 0)); p.rect(29, 33, 9, 1, 'ink', 0);
    for (const [x0, y0, x1, y1, d] of [[16, 20, -5, 16, 2], [39, 20, 390, 8, 16], [19, 28, -5, 25, 2], [36, 28, 390, 18, 16], [36, 30, 390, 25, 19]]) for (let i = 0; i <= 420; i++) { const f = i / 420; p.set(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + Math.sin(f * 3.14) * d, 0); }

    /* the shop */
    p.rect(L, 86, R - L, yw - 86, 'stone', .4, .5); p.rect(L - 2, 85, R - L + 4, 3, 'stone', .75, .3);
    for (const x of [60, 250]) { p.rect(x, 76, 24, 9, 'stone', (u, v) => .7 - u * .3 - v * .2, .5); p.rect(x + 3, 78, 9, 6, 'ink', 0); }
    box(L - 4, 88, R - L + 8, 20, (x, y, i, j) => (i % 35 === 34 ? (j < 4 ? A(x, y, 7) : B(x, y, 1)) : j < 3 ? A(x, y, 2) : j === 3 ? A(x, y, 0) : j > 17 ? A(x, y, 3) : A(x, y, j > 14 && (x + y) % 2 ? 1 : 0)));
    box(97, 91, 104, 15, (x, y) => A(x, y, 0)); write('ながれマート', 104, 90, (x, y) => { if (y < 106) A(x, y, 3); });
    for (let i = 0; i < 17; i++) for (const [k, c] of [[0, 2], [5, 3]]) { const y = 95 + k + Math.sin(i / 17 * 6.283) * 1.5; A(84 + i, y, c); A(84 + i, y + 1, c); }
    const g0 = 109, g1 = 161, shop = stock(A, B, [[[1, 6], [0, 5], [1, 2]], [[1, 3], [0, 6], [0, 4]], [[1, 5], [0, 3], [0, 7]], [[1, 4], [0, 2], [1, 7]], [[1, 3], [1, 4], [0, 2]], [[0, 6], [0, 4], [0, 5]], [[1, 6], [1, 6], [0, 5]], [[0, 0], [1, 5], [0, 3]]]);
    box(L + 2, g0, R - L - 4, g1 - g0, (x, y, i, j) => {
      if (j < 11) { const q = (j - 1) % 4; return q < 2 && j > 0 && (i + j * 3) % 30 < 22 ? A(x, y, 0) : A(x, y, 1); } /* rows of ceiling lights */
      if (j < 23) return i % 52 < 2 ? B(x, y, 0) : j === 11 ? B(x, y, 0) : (x + y) % 2 && j > 18 ? B(x, y, 3) : A(x, y, 1);
      B(x, y, j < 50 ? 0 : 2); });
    shop.cooler(L + 2, 132, 220, 5);
    for (let k = 0, x = L + 2; x < 236; k++, x += 40) for (let n = 0; n < 2; n++) shop.shelf(x, 145 + n * 7, Math.min(37, 236 - x), 7, 21 + k, n ? ['bag', 'box', 'bottle'] : ['box', 'cup', 'can', 'rice']);
    for (let x = L + 39; x < 236; x += 40) box(x, 145, 3, 14, (X, Y, i) => i === 0 ? A(X, Y, 0) : B(X, Y, i === 1 ? 0 : 1));
    /* signs hung over the aisles */
    for (const [x, c] of [[52, 3], [186, 2], [148, 3]]) { box(x + 1, 120, 1, 4, (X, Y) => B(X, Y, 1)); box(x + 8, 120, 1, 4, (X, Y) => B(X, Y, 1)); box(x, 124, 10, 5, (X, Y, i, j) => j === 4 ? B(X, Y, 1) : A(X, Y, j % 2 && i > 1 && i < 8 && (i + j) % 4 ? 0 : c)); }
    /* counter on the right: menu boards, hot case, till */
    box(236, 120, 82, 41, (x, y, i, j) => { const c = i % 20;
      if (j < 10) return c > 17 ? A(x, y, 1) : j < 1 || j > 8 ? A(x, y, 5) : c < 7 ? Math.hypot((c - 3) * .8, j - 4.5) < 2.4 ? A(x, y, j < 4 ? 6 : c > 3 ? 5 : 4) : A(x, y, 0) : j > 6 ? A(x, y, j === 7 && c % 3 ? 5 : 0) : j % 2 && hash(i >> 1, j, 9) > .3 ? A(x, y, [5, 7][i / 20 & 1]) : A(x, y, 6);
      if (j < 25) return j === 10 ? B(x, y, 0) : A(x, y, 1); if (j < 27) return A(x, y, 0); if (j < 30) return A(x, y, 2);
      /* the counter front, panelled, with the lip's shadow on it */
      return B(x, y, i % 18 === 17 || j === 30 ? 1 : i % 18 === 0 ? 3 : j < 33 && (x + y) % 2 ? 1 : j > 37 && (x + y) % 2 ? 1 : 0); });
    /* packs behind the till, a hot case of skewers and buns, a coffee machine */
    box(238, 132, 12, 13, (x, y, i, j) => i === 0 || i === 11 || j === 0 || j === 12 ? B(x, y, 1) : j % 4 === 0 ? A(x, y, 0) : j % 4 === 3 ? B(x, y, 2) : i % 2 ? A(x, y, [5, 0, 3, 6, 2][(i >> 1) + (j >> 2) * 2 % 5] || 0) : B(x, y, 0));
    box(286, 131, 24, 14, (x, y, i, j) => { if (i === 0 || i === 23 || j === 0) return B(x, y, 2); if (j === 1) return A(x, y, 0); if (j === 7 || j === 13) return j === 7 && i % 5 === 2 ? A(x, y, 5) : A(x, y, 0); if (i + j === 14 || i + j === 15) return B(x, y, 3);
      if (j < 7) { const q = i % 4; return j === 2 || q === 3 ? B(x, y, 3) : q === 1 && j === 3 ? B(x, y, 1) : A(x, y, q === 0 ? 6 : q === 1 ? 4 : 5); } const q = i % 6; return j < 9 || q === 5 || j === 9 && (q === 0 || q === 4) ? B(x, y, 3) : A(x, y, j === 9 ? 0 : q < 2 ? 6 : q > 3 || j === 12 ? 5 : 4); });
    box(253, 135, 12, 10, (x, y, i, j) => j < 7 ? B(x, y, !j || !i || i === 11 || j === 6 ? 7 : i + j < 7 ? 3 : i > 6 && j % 2 ? 0 : 5) : B(x, y, j === 7 ? 1 : i % 2 ? 1 : 2));
    box(268, 133, 7, 12, (x, y, i, j) => j === 0 ? B(x, y, 1) : i === 6 ? B(x, y, 7) : j < 4 ? (j === 2 && i > 0 && i < 5 ? A(x, y, i === 4 ? 5 : 6) : B(x, y, 2)) : j < 10 && i > 0 && i < 5 ? (j > 6 && i > 1 && i < 4 ? A(x, y, 0) : B(x, y, 7)) : B(x, y, 2));
    /* magazine rack, covers to the street */
    shop.magazines(L + 2, 142, 64, 19, 33);
    /* hanging posters and a cash machine sign */
    const poster = (x, y, w, h, a, b, c) => box(x, y, w, h, (X, Y, i, j) => A(X, Y, i === 0 || j === 0 || i === w - 1 || j === h - 1 ? 0 : j > h * .6 ? (j % 2 && i > 1 && i < w - 2 ? b : 0) : Math.hypot(i - w / 2, j - h * .32) < w * .28 ? c : a));
    poster(158, 112, 10, 13, 5, 5, 0); poster(174, 112, 10, 13, 2, 3, 0); poster(206, 112, 10, 13, 5, 2, 0); poster(220, 112, 10, 13, 3, 3, 0);
    box(22, 112, 24, 10, (x, y, i, j) => A(x, y, j === 0 || j === 9 || i === 0 || i === 23 ? 5 : 0)); sprite(['.##..###.#...#', '#..#..#..##.##', '####..#..#.#.#', '#..#..#..#...#', '#..#..#..#...#'], 27, 115, (x, y) => A(x, y, 5));
    /* window frames and the low wall */
    for (const x of [L, 48, 80, 142, 172, 203, 234, 276, R - 3]) p.rect(x, g0, x === 80 || x === 142 ? 4 : 2, yw - g0, 'stone', (u, v, i) => i ? .25 : .65);
    p.rect(L, g1, R - L, yw - g1, 'stone', (u, v) => .5 - v * .3, .5); p.rect(L, 108, R - L, 1, 'ink', 0);
    /* entrance: sliding doors, off to one side as they usually are */
    box(84, 112, 58, yw - 112, (x, y, i, j) => { if (j < 7) return j === 0 || j === 6 ? p.dot(x, y, 'stone', .3, 0) : A(x, y, j === 3 && i % 5 < 3 && i > 14 && i < 44 ? 3 : 0); const e = i % 29; if (e < 1 || e > 27 || i < 2 || i > 55) return p.dot(x, y, 'stone', .55, 0);
      if (j > 50) return A(x, y, (x + y) % 2 ? 1 : 0); if (j > 28 && j < 32) return A(x, y, i % 6 < 3 ? 2 : 0); if (j > 38) return j === 39 ? B(x, y, 1) : Math.abs((i - 29) / (j - 29)) % .5 < .06 || j === 43 ? B(x, y, 0) : A(x, y, (x + y) % 2 ? 1 : 0); A(x, y, j < 12 ? 0 : 1); });
    /* through the doors: drinks along the far wall, an aisle down each side, the mat's green stripe on the glass */
    shop.cooler(103, 127, 9, 61); shop.cooler(114, 127, 9, 66);
    for (const x of [87, 124]) { for (let n = 0; n < 4; n++) shop.shelf(x, 126 + n * 7, 15, 7, x + n, n % 2 ? ['bag', 'box'] : ['cup', 'rice', 'box']); box(x === 87 ? 102 : 123, 126, 1, 28, (X, Y) => B(X, Y, 1)); }
    box(85, 140, 56, 3, (x, y, i) => i > 0 && i < 55 && (i < 27 || i > 29) && A(x, y, i % 6 < 3 ? 2 : 0));
    p.rect(110, 136, 1, 14, 'ink', 0); p.rect(115, 136, 1, 14, 'ink', 0);

    /* Drinks machines, from life: lit window over three racks, a rail of buttons
       under each, then the advert, coin slot and pickup flap */
    const vend = (x, y, body, trim) => { const w = 24, h = 43; p.rect(x - 1, y - 1, w + 2, h + 2, 'ink', 0);
      box(x, y, w, h, (X, Y, i, j) => {
        if (i > 1 && i < 22 && j > 1 && j < 24) { const k = i - 2, r = j - 2; if (r < 2) return A(X, Y, 0); const n = Math.floor((r - 2) / 7), q = (r - 2) % 7; if (n > 2 || r > 21) return A(X, Y, 1);
          if (q === 6) return k % 3 < 2 ? A(X, Y, 3) : B(X, Y, 2); if (q === 5) return B(X, Y, 0);
          const c = k % 3, id = good(Math.floor(k / 6) + x, n, 4); if (c === 2) return A(X, Y, 1); if (q === 0) return n < 2 ? (c ? A(X, Y, 1) : A(X, Y, 0)) : A(X, Y, 1); return q === 3 ? A(X, Y, 0) : put(X, Y, id[1] || id[0] ? id : [0, 3]); }
        if (j > 25 && j < 33 && i > 1 && i < 13) return A(X, Y, j === 26 || j === 32 || i === 2 || i === 12 ? 0 : Math.hypot(i - 7, j - 29) < 2 ? 6 : trim);
        if (j > 25 && j < 33 && i > 13 && i < 22) return i > 15 && i < 20 && j === 27 ? A(X, Y, 5) : i > 15 && i < 18 && j > 28 && j < 32 ? B(X, Y, 0) : i === 20 && j === 30 ? A(X, Y, 6) : p.dot(X, Y, 'ink', 0);
        if (j > 34 && j < 40 && i > 3 && i < 19) return j === 35 ? B(X, Y, 1) : j === 37 && i > 5 && i < 17 ? B(X, Y, 7) : p.dot(X, Y, 'ink', 0);
        if (j === 41) return i % 2 ? p.dot(X, Y, 'ink', 0) : A(X, Y, body); if (i === 0 || i === w - 1) return p.dot(X, Y, body === 5 ? 'red' : 'stone', body === 5 ? .3 : .75, 0); A(X, Y, body); }); };
    vend(328, 126, 5, 3); vend(355, 126, 0, 2);
    /* bins, pipe bollards, shop flag */
    for (let k = 0; k < 3; k++) { const x = 283 + k * 12; p.rect(x, 151, 11, 19, 'stone', (u, v) => .78 - u * .35, .4); box(x + 1, 153, 9, 3, (X, Y) => A(X, Y, [2, 3, 4][k])); p.rect(x + 2, 158, 7, 3, 'ink', 0); }
    const pipe = x => { p.rect(x, 157, 1, 17, 'stone', 1); p.rect(x + 12, 157, 1, 17, 'stone', .7); p.rect(x + 1, 156, 11, 1, 'stone', 1); p.rect(x + 1, 163, 11, 1, 'stone', .8); }; pipe(62); pipe(152);
    p.rect(73, 124, 1, 49, 'stone', .8); box(59, 125, 14, 33, (x, y, i, j) => j > 29 + Math.sin(i * .9) ? 0 : A(x, y, i === 0 || i === 13 ? 0 : (j - 4) % 9 < 5 && i > 3 && i < 10 && j > 3 && hash(i >> 1, j >> 1, 7) > .3 ? 0 : 2)); p.rect(69, 172, 9, 2, 'stone', .85);
    /* tall sign by the road */
    p.rect(358, 60, 4, 65, 'stone', u => .7 - u * .45); p.rect(339, 25, 40, 37, 'ink', 0);
    const num = (x, y, k) => { write('2', x, y, (a, b) => A(a, b, k)); write('4', x + 10, y, (a, b) => A(a, b, k)); };
    box(340, 26, 38, 35, (x, y, i, j) => A(x, y, j < 7 ? 2 : j > 28 ? 3 : i === 0 || i === 37 ? 1 : 0)); num(350, 36, 3);

    /* wet lot: rough asphalt smears light downward, so only plain blocks of colour survive */
    p.rect(0, yw, W, 2, 'stone', .5, .8); p.rect(0, yw + 2, W, 1, 'stone', .15);
    const lot = y => (y - yw) / (H - yw);
    for (let y = yw + 3; y < H; y++) for (let x = 0; x < W; x++) p.dot(x, y, 'rock', .15 + (noise(x / 4, y / 1.6, 3) - .5) * .16 + .05 * lot(y), .8);
    for (const x of [-70, 20, 200, 290, 380, 470]) for (let y = yw + 6; y < H; y++) { const f = lot(y), X = 192 + (x - 192) * (.94 + f * .5), w = 1.5 + f * 2.5; for (let i = 0; i < w; i++) if (noise((X + i) / 4, y / 1.4, 5) > .3) p.dot(X + i, y, 'stone', .7, .4); }
    p.water((x, y) => y > yw + 5 && fbm(x / 34, y / 6, 12) > .5 && .8, 'shimmer', 7);
    p.gloss(yw + 2, () => true, q => { const a = pen(q, 144), b = pen(q, 152), odd = (x, y) => (x + y) % 2;
      box(L - 4, 88, R - L + 8, 20, (x, y, i, j) => j < 5 ? a(x, y, 2) : j > 15 ? a(x, y, 3) : i % 35 < 33 && a(x, y, x > 83 && x < 200 && j > 7 && j < 15 && hash(x >> 2, 1, 4) > .4 ? 3 : 1));
      for (const [x0, x1] of [[17, 47], [51, 79], [147, 171], [175, 202], [206, 233]]) box(x0, g0, x1 - x0, g1 - g0, (x, y, i, j) => { const h = hash(x / 3 | 0, 3, 5);
        if (j < 24) return a(x, y, 1); if (j < 30) return odd(x, y) ? a(x, y, 1) : b(x, y, 0); h > .72 ? b(x, y, [4, 5, 6, 5][(h * 97 | 0) % 4]) : b(x, y, j > 42 && odd(x, y) ? 1 : 0); });
      for (const [x0, x1] of [[237, 275], [279, 318]]) box(x0, g0, x1 - x0, g1 - g0, (x, y, i, j) => j < 11 || j > 21 && j < 36 ? a(x, y, 1) : j < 21 ? a(x, y, j < 18 ? 6 : 5) : j < 40 ? a(x, y, 2) : b(x, y, odd(x, y) ? 1 : 0));
      box(287, 133, 22, 13, (x, y) => q.dot(x, y, 'glow', .8, 0));
      box(86, 112, 54, yw - 112, (x, y, i, j) => i > 25 && i < 28 ? 0 : a(x, y, j > 40 && odd(x, y) ? 1 : 0));
      box(60, 106, 12, 50, (x, y) => a(x, y, 2));
      for (const [x0, c] of [[328, 5], [355, 1]]) box(x0, 126, 24, 43, (x, y, i, j) => i > 1 && i < 22 && j > 2 && j < 24 ? a(x, y, j % 7 < 5 ? 0 : 1) : j > 34 && j < 40 && i > 3 && i < 19 ? 0 : a(x, y, c)); }, 1.7, .84, (i, t) => i === 144 ? (t > .5 ? 152 : 145) : i === 145 ? (t > .75 ? 153 : t > .22 ? 152 : 145) : i === 152 ? (t > .4 ? 153 : 152) : i === 153 && t > .6 ? 154 : i);
    /* yellow guide paving from the door */
    for (let y = yw + 3; y < H; y++) { const f = lot(y), c = 113 - f * 16, w = 4 + f * 5; for (let x = c - w; x < c + w; x++) { const g = Math.floor((x - c + w) / (w / 2.5)) % 2; p.dot(x, y, 'glow', (g ? .7 : .54) + (noise(x / 3, y / 1.3, 5) - .5) * .2, .7); } }
    /* street lamp */
    p.rect(28, 58, 14, 2, 'stone', .7); p.rect(39, 60, 10, 3, 'stone', .5); box(40, 63, 8, 2, (x, y) => A(x, y, 0));
    /* light rain: rings where drops land, thin streaks above */
    for (let i = 0; i < 26; i++) { const y = yw + 7 + p.r() * (H - yw - 9), r = 3.5 + (y - yw) * .1, x = p.r() * W; for (let v = -r * .4; v <= r * .4; v++) for (let u = -r; u <= r; u++) { const d = Math.hypot(u, v / .4); const at = Math.round(y + v) * W + Math.round(x + u); if (d <= r && !(p.px[at] >= 133 && p.px[at] < 141) && (d > r - 1.3 || d < r * .45)) p.cyc(x + u, y + v, 'river', d * 1.3 + i * 3); } }
    /* evenly spaced columns, 72 pixels between the drops in each: 8 steps of 9 */
    for (let i = 0; i < 58; i++) p.trail((i + .15 + p.r() * .7) * 7, -30 + p.r() * 9, -.9, 9, 0, 30, [[0, 0], [0, 1], [0, 2], [0, 3, -1]], p.r() * 30);
    return p.finish({ id: 'konbini', ja: '店', kana: 'Mise', en: 'Corner konbini', season: 'summer', hour: 18.3, note: 'A corner shop in light summer rain. The store glows at every hour, and the wet ground carries its light. Each falling streak is eight colors taking turns.', over: { quiet: true, slots: [224, 232, 240, 248], name: 'rain', rate: 13, reach: 3, a: .36, tail: .45, front: (i, x, y) => y < yw && (i > 132 && i < 141 && x > 285 && x < 311 && y > 130 && y < 146 ? 192 : { 144: 192, 150: 192, 145: 200, 152: 200, 153: 200, 154: 200, 155: 200, 146: 208, 156: 208, 157: 208, 148: 216, 149: 216, 158: 216 }[i] || (i === 147 && y > g0 ? x > 327 ? 192 : 208 : 0)) } });
  }

  /* Slab letters for the shop sign, seven wide and eight tall */
  const SLAB = {
    L: ['####...', '.##....', '.##....', '.##....', '.##....', '.##..##', '.##..##', '#######'], A: ['..###..', '..###..', '.##.##.', '.##.##.', '.#####.', '##...##', '##...##', '###.###'],
    W: ['###.###', '##.#.##', '##.#.##', '##.#.##', '.#####.', '.##.##.', '.##.##.', '.##.##.'], S: ['.####.#', '##..###', '##...##', '.####..', '..####.', '##...##', '###..##', '#.####.'],
    O: ['.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'], N: ['###.###', '.##..#.', '.###.#.', '.###.#.', '.#.###.', '.#.###.', '.#..##.', '###..#.'],
  };

  /* A small parked hatchback, nose out, built in metres and projected with the
     lot's own camera: at(x, height, depth) gives the pixel. Far parts go first */
  function parkedCar(p, at, X, Z, body) {
    const L = 3.4, WD = 1.48, S = .012, wide = h => Math.max(0, h - .92) * .24; /* cabin leans in */
    const put = (x, h, z, n, t, d = .3) => { const [a, b] = at(X + x, h, Z + z); p.dot(a, b, n, t, d); };
    const top = z => z < .1 ? .7 + z * 1.2 : z < .72 ? .82 + (z - .1) * .26 : z < 1.3 ? .98 + (z - .72) * .86 : z < 2.9 ? 1.48 + .03 * Math.sin((z - 1.3) / 1.6 * 3.14) : 1.48 - (z - 2.9) * .75;
    for (let z = L + .1; z > -.12; z -= S) for (let x = -.08; x < WD + .22; x += S * 1.5) put(x, 0, z, 'rock', .02, 0); /* shadow */
    const wheel = (x, z0) => { for (let h = 0; h < .58; h += S) for (let z = -.3; z < .3; z += S) { const r = Math.hypot(z, h - .28); if (r < .28) put(x, h, z0 + z, r > .18 ? 'ink' : 'stone', r > .18 ? 0 : r < .05 ? .3 : Math.abs(Math.sin(Math.atan2(h - .28, z) * 2.5)) > .45 ? .75 : .2, 0); } };
    /* the far mirror goes first, so the windscreen and bonnet pass in front of it */
    const mirror = x => { for (let h = .95; h < 1.09; h += S) for (let k = 0; k < .13; k += S) put(x + k, h, .98, body, h > 1.06 ? .95 : .5, 0); };
    mirror(-.17);
    /* roof, then the side that faces the middle of the picture */
    for (let z = 2.95; z > 1.25; z -= S) for (let x = .13; x < WD - .13; x += S) put(x, top(z), z, body, .95 - (z - 1.25) * .1);
    for (let z = L; z > .04; z -= S) for (let h = .2; h < top(z); h += S) {
      const x = WD - wide(h) - (z < .16 ? (.16 - z) * .5 : 0), arch = Math.min(Math.hypot(z - .58, h - .28), Math.hypot(z - 2.78, h - .28)), up = top(z) - h;
      const glass = h > .98 && up > .075 && z > 1.12 && z < 3.02 && Math.abs(z - 2.02) > .045;
      if (arch < .33) put(x, h, z, 'ink', 0); else if (glass) put(x, h, z, 'far', (h - z * .28 + 1) % .42 < .1 ? .55 : .06 + (h - 1) * .4, .4);
      else put(x, h, z, body, h < .3 ? .12 : Math.abs(h - .72) < .02 ? .3 : h > .72 ? .66 : .5 - (.72 - h) * .35 - (Math.abs(z - 2.02) < .012 || Math.abs(z - 1.1) < .012 ? .2 : 0));
    }
    wheel(WD + .005, .58); wheel(WD + .005, 2.78); for (const z of [1.86, 2.68]) for (let k = 0; k < .14; k += S) put(WD + .01, .84, z + k, body, .95, 0);
    /* windscreen, bonnet, then the face */
    for (let z = 1.3; z > .72; z -= S / 2) for (let x = 0; x <= WD; x += S) { const w = wide(top(z)); if (x < w || x > WD - w) continue; const e = Math.min(x - w, WD - w - x) < .05 || z > 1.25; put(x, top(z), z, e ? body : 'far', e ? .7 : (x * .8 + z + 1) % .75 < .12 ? .6 : .05 + (z - .72) * .5, .4); }
    for (let z = .74; z > .03; z -= S) for (let x = .02; x < WD - .02; x += S) put(x, top(z), z, body, Math.abs(x - WD / 2) > .52 && Math.abs(x - WD / 2) < .55 ? .6 : .92 - z * .12);
    for (const x of [.1, WD - .1]) for (let h = 0; h < .3; h += S) for (let k = -.09; k < .09; k += S) put(x + k, h, .1, 'ink', 0);
    for (let h = .18; h < .82; h += S) for (let x = 0; x <= WD; x += S) {
      const u = Math.abs(x / WD * 2 - 1), z = .1 * u ** 4 + (h > .7 ? (h - .7) * .7 : 0); if (u > .99 && (h > .7 || h < .26)) continue;
      const lamp = Math.hypot((u - .76) / .19, (h - .63) / .1), plate = Math.abs(x - WD / 2) < .17 && Math.abs(h - .36) < .075;
      if (lamp < .72) put(x, h, z, 'snow', h > .62 ? 1 : .8); else if (lamp < 1.05) put(x, h, z, 'ink', 0);
      else if (plate) put(x, h, z, 'glow', Math.abs(h - .36) < .03 && Math.abs(x - WD / 2) < .12 && (x * 30 | 0) % 2 ? .1 : .8, 0);
      else if (h > .56 && h < .68 && u < .52) put(x, h, z, h > .6 && h < .635 ? 'stone' : 'ink', .8, 0); else if (h > .23 && h < .31 && u < .8) put(x, h, z, 'ink', 0);
      else put(x, h, z, body, .74 - (.8 - h) * .5 - u * .08 - (h < .23 ? .2 : 0));
    }
    mirror(WD + .01);
  }

  /* A Lawson in Fujikawaguchiko with Fuji over its roof. Measured from a photo
     taken square on: a long flat roof running out of frame on the left, light
     tiled piers, the sign above the door under the summit, open air on the right */
  function lawson() {
    const p = new Pic(63), yw = 174, R = 311, g0 = 119, g1 = 166;
    p.signs = [
      { lo: 144, name: 'store', rate: 0, seal: [4, 5], sign: ['#fbfdff', '#f1e6cc', '#1d43b2', '#ea7fae', '#ff8a2e', '#dc2a3a', '#ffd84e', '#1a2638'] },
      { lo: 152, name: 'shelves', rate: 0, sign: ['#cdbf9f', '#94897a', '#565a66', '#fff0c0', '#78b86c', '#6fa6dc', '#ee9aa6', '#2c3444'] },
    ];
    const A = pen(p, 144), B = pen(p, 152);
    p.sky(128); p.cloud(70, 74, 74, 2, .82); p.cloud(330, 62, 60, 2, .8); p.cloud(150, 30, 60, 1, .5);

    /* Fuji from the north: broad flanks, flat crater, snow running down the gullies */
    const FX = 194, FT = 40, FB = 106;
    for (let y = FT; y < FB; y++) { const f = (y - FT) / (FB - FT), w = 7 + 132 * Math.pow(f, 1.28);
      for (let x = Math.floor(-w); x <= w; x++) { const u = x / w, r = f * 74; if (y < FT + 2 && noise(x * .5, 3, 2) > .5) continue;
        const X = u * 15 + (noise(u * 9, f * 6, 3) - .5) * 2.2, g = noise(X, f * 1.6, 6), fine = noise(X * 2.3, f * 5, 7);
        const line = .6 + (noise(u * 11 + 30, 1, 7) - .5) * .4 + (g - .5) * .62 + (fine - .5) * .26, face = u < -.12 + (noise(f * 7, 2, 9) - .5) * .3 ? -.2 : .1;
        if (f < line) p.dot(FX + x, y, 'snow', .7 + face + (g - .5) * .55 + (fine - .5) * .3 - f * .1, 1);
        else p.dot(FX + x, y, 'far', .22 + f * .5 + face * .7 + (g - .5) * .45 + (r > 60 ? (r - 60) * .02 : 0), 1); } }
    /* low hills behind the roof, a hedge and fence past the corner */
    p.ridge(x => 100 + fbm(x / 34, 3, 14) * 12 - cl((x - 340) / 44) * 6, 'mid', .3, .6, 4, yw);
    p.mist(96, 90, 90, 4, 1.4, 4); p.mist(316, 92, 70, 5, 1.5, 5);
    /* a cherry in the lot next door, taller than the fence it leans over */
    p.tree(350, 156, 80, 'bloom', 4);
    for (let x = 306; x < W; x += 5) p.blob(x, 142 + noise(x / 9, 1, 3) * 6, 9, 12, 'leaf', .02, .42, 1, 1.6);
    p.rect(306, 148, 78, yw - 148, 'leaf', (u, v, i, j) => .1 + (noise(i / 3, j / 3, 5) - .5) * .2 - v * .08, .8);
    p.rect(318, 134, 66, 1, 'stone', .45); p.rect(318, 141, 66, 1, 'stone', .35); for (let x = 318; x < W; x += 6) p.rect(x, 132, 1, 26, 'stone', .4);
    p.rect(374, 112, 2, 48, 'stone', .3); p.rect(364, 102, 20, 13, 'stone', (u, v, i, j) => i === 0 || j === 0 || j === 12 ? .3 : j % 3 === 2 && i > 2 && i < 17 && hash(i, j, 3) > .25 ? .35 : .95);
    p.rect(311, 163, 73, yw - 163, 'stone', (u, v, i, j) => .5 - v * .25 - (i % 22 === 21 ? .2 : 0) + (j === 0 ? .3 : 0), .5);

    /* roof: a thin concrete lip that oversails the corner and tapers underneath */
    for (let j = 0; j < 9; j++) p.rect(0, 97 + j, 312 + j * .7, 1, 'stone', (u, v, i) => (j === 0 ? .98 : j < 3 ? .8 : .56 - j * .03) - (j > 2 && i % 50 === 49 ? .15 : 0), .4);
    p.rect(0, 105, 318, 1, 'ink', 0);
    /* sign band to the very corner: short lit panels, each with its own blue bar */
    const bar = (x, w) => box(x, 106, w, 12, (X, Y, i, j) => A(X, Y, i === w - 1 ? 1 : j === 10 ? 3 : j > 1 && j < 9 && i > 0 && i < w - 2 ? 2 : 0));
    for (let k = 0; k < 7; k++) bar(k * 25 - 1, 25); for (let k = 0; k < 3; k++) bar(233 + k * 28, k < 2 ? 28 : 29);
    box(174, 106, 59, 12, (x, y, i, j) => i === 58 ? B(x, y, 1) : A(x, y, j === 10 ? 3 : 0)); [...'LAWSON'].forEach((c, n) => sprite(SLAB[c], 180 + n * 8, 107, (x, y) => A(x, y, 2)));
    p.rect(0, 118, 316, 1, 'ink', 0);

    /* inside: tube lights, a warm wall, tall coolers, then goods on low shelves */
    const X0 = 49, X1 = 299, shop = stock(A, B, [[[1, 6], [0, 5], [1, 2]], [[1, 3], [0, 6], [0, 4]], [[1, 5], [0, 2], [0, 7]], [[1, 3], [1, 4], [1, 2]], [[0, 6], [0, 4], [0, 5]], [[1, 6], [1, 6], [0, 3]], [[0, 0], [1, 5], [0, 2]]]);
    box(X0, g0, X1 - X0, g1 - g0, (x, y, i, j) => {
      if (j < 9) return (j === 2 || j === 6) && (i + j * 5) % 34 < 25 ? A(x, y, 0) : j === 3 && (i + 10) % 34 < 25 ? B(x, y, 3) : (x + y) % 2 ? A(x, y, 1) : B(x, y, 0);
      if (j < 14) return (x + y) % 2 && j > 11 ? B(x, y, 0) : A(x, y, 1);
      B(x, y, j < 46 ? 0 : 2); });
    shop.cooler(X0, 133, X1 - X0, 3);
    for (let k = 0, x = X0; x < X1; k++, x += 38) for (let n = 0; n < 3; n++) shop.shelf(x, 146 + n * 6, Math.min(35, X1 - x), 6, 11 + k, [['bag', 'box', 'cup'], ['box', 'cup', 'can', 'rice'], ['bag', 'box', 'bottle']][n]);
    /* the ends of the aisles, shaded round, and signs hung over them */
    for (let x = X0 + 35; x < X1; x += 38) box(x, 146, 3, 18, (X, Y, i) => i === 0 ? A(X, Y, 1) : B(X, Y, i === 1 ? 0 : 1));
    for (const x of [60, 95, 161, 247]) { box(x + 1, 127, 1, 1, (X, Y) => B(X, Y, 1)); box(x + 9, 127, 1, 1, (X, Y) => B(X, Y, 1)); box(x, 128, 11, 4, (X, Y, i, j) => A(X, Y, j === 3 ? 3 : j === 1 && i > 1 && i < 9 && i % 3 ? 0 : 2)); }
    /* counter at the far right: menu boards and the hot case */
    box(256, 126, 42, 20, (x, y, i, j) => { const c = i % 14, k = i / 14 | 0;
      if (j < 7) return c > 12 ? B(x, y, 1) : j < 1 || j > 5 ? A(x, y, 4) : c < 5 ? Math.hypot(c - 2, j - 3) < 1.8 ? A(x, y, c > 2 ? 5 : 4) : A(x, y, 0) : j % 2 && hash(i >> 1, j, 9) > .3 ? A(x, y, k === 1 ? 5 : 7) : A(x, y, 6);
      if (j > 16) return j === 17 ? A(x, y, 0) : A(x, y, 2);
      if (i < 5) return j === 7 ? B(x, y, 1) : i === 4 ? B(x, y, 1) : j % 3 === 1 ? B(x, y, 2) : A(x, y, [5, 0, 6, 2][(i + j) % 4]); /* packs behind the till */
      if (i > 5 && i < 25) { if (i === 6 || i === 24 || j === 8) return B(x, y, 2); if (j < 8) return A(x, y, 1); if (j === 9) return A(x, y, 0); if (j === 12 || j === 16) return B(x, y, 1); const q = (i - 7) % 4; return q === 3 ? B(x, y, 3) : j === 10 || j === 13 ? q === 1 ? A(x, y, 6) : B(x, y, 3) : A(x, y, q === 0 ? 6 : q === 1 ? 4 : (i + j) % 2 ? 5 : 4); } /* hot case */
      if (i > 27 && i < 35 && j > 9) return j < 14 ? i === 28 || j === 10 ? B(x, y, 7) : B(x, y, i + j < 42 ? 3 : 5) : B(x, y, j === 14 ? 2 : i % 2 ? 1 : 0); /* till */
      if (i > 36 && j > 8) return i === 41 ? B(x, y, 2) : j === 9 ? B(x, y, 1) : j < 12 ? A(x, y, 7) : j === 14 && i === 39 ? A(x, y, 0) : j > 12 && i > 37 && i < 41 ? B(x, y, 7) : B(x, y, 1); /* coffee machine */
      A(x, y, 1); });

    /* posters, each a photo block over lines of print */
    const poster = (x, y, w, h, a, b, c = 0) => box(x, y, w, h, (X, Y, i, j) => A(X, Y, i === 0 || j === 0 || i === w - 1 || j === h - 1 ? 0 : j < 3 ? b : j > h * .62 ? (j % 2 && i > 1 && i < w - 2 && hash(i >> 1, j, x) > .2 ? 7 : 0) : Math.hypot((i - w / 2) / w, (j - h * .42) / h) < .2 ? c : a));
    /* right-hand windows are frosted below */
    for (const [x, w] of [[244, 26], [272, 26]]) box(x, 146, w, 20, (X, Y, i, j) => j < 1 ? A(X, Y, 0) : (X + Y) % 2 ? A(X, Y, 1) : B(X, Y, 0));
    /* left windows: magazine racks to the street, posters, the orange notice */
    shop.magazines(51, 149, 29, 17, 30); shop.magazines(82, 149, 29, 17, 47);
    const DUB = ['##...#...##', '##..###..##', '.##.###.##.', '.####.####.', '..##...##..', '..##...##..'];
    box(115, 121, 26, 10, (x, y, i, j) => A(x, y, i < 9 ? (Math.hypot(i - 4, j - 5) < 3 ? 5 : 6) : 4)); sprite(DUB, 126, 123, (x, y) => A(x, y, 7));
    poster(56, 129, 14, 13, 2, 2, 0); poster(87, 131, 20, 12, 0, 2, 5); poster(116, 146, 23, 18, 2, 5, 6); poster(157, 147, 14, 17, 0, 2, 4);

    /* tiled piers: square light-grey tiles with dark joints */
    const tiles = (x, w, k = 0) => p.rect(x, 119, w, yw - 119, 'stone', (u, v, i, j) => (j < 3 ? .5 : .98 - v * .1 - k) - (j % 5 === 4 || (x + i) % 5 === 4 ? .2 : 0), .25);
    tiles(0, X0); tiles(143, 12); tiles(298, 13); p.rect(R, 119, 2, yw - 119, 'stone', .18);
    box(14, 128, 13, 11, (x, y, i, j) => A(x, y, i === 0 || j === 0 || i === 12 || j === 10 ? 0 : j < 4 ? 2 : j % 2 && i > 1 && i < 11 ? 7 : 0));
    box(300, 128, 9, 25, (x, y, i, j) => A(x, y, i === 0 || i === 8 || j === 0 || j === 24 ? 0 : j < 11 ? (Math.hypot(i - 4, j - 5) < 2.6 || j > 8 && i % 2 ? 0 : 5) : j < 14 ? 5 : j % 3 === 0 && i > 1 && i < 7 ? 7 : 0));
    /* slim window frames and the low sill */
    for (const x of [X0, 80, 111, 141, 155, 173, 241, 270, 297]) p.rect(x, g0, x === 173 || x === 241 ? 3 : 2, yw - g0, 'stone', (u, v, i) => i ? .3 : .75);
    for (const [x, w] of [[X0, 94], [155, 18], [241, 57]]) p.rect(x, g1, w, yw - g1, 'stone', (u, v, i, j) => (j === 0 ? .85 : .55) - v * .3, .4);
    p.rect(X0, 145, 94, 1, 'stone', .5); p.rect(243, 145, 55, 1, 'stone', .5);

    /* entrance under the sign: fixed panes either side of two sliding doors */
    box(176, 121, 65, yw - 121, (x, y, i, j) => {
      if (j < 2 || i === 0 || i === 14 || i === 15 || i === 32 || i === 49 || i === 50 || i === 64) return p.dot(x, y, 'stone', j < 2 || i === 32 ? .35 : .7, 0);
      if (j > 48) return B(x, y, (x + y) % 2 ? 0 : 1); if (i < 15 || i > 50) return j > 44 ? p.dot(x, y, 'stone', .4, 0) : 0; /* fixed panes show the shop behind */
      if (j < 5) return A(x, y, j === 3 && i % 9 < 7 ? 0 : 1); if (j < 13) return (x + y) % 2 && j > 10 ? B(x, y, 0) : A(x, y, 1);
      /* floor tiles run back to the shelves, bright under the lights */
      if (j > 40) return j === 41 ? B(x, y, 1) : B(x, y, j === 44 || Math.abs((i - 32) / (j - 32)) % .6 < .07 ? 1 : (x + y) % 2 ? 3 : 0); A(x, y, 1); });
    for (const x of [192, 209]) { shop.cooler(x, 134, 16, x); for (let n = 0; n < 2; n++) shop.shelf(x, 147 + n * 7, 16, 7, x + n, n ? ['bag', 'box'] : ['rice', 'cup', 'box']); }
    poster(178, 144, 11, 9, 2, 2); poster(178, 155, 11, 10, 6, 5, 4); poster(228, 144, 11, 9, 5, 5, 0); poster(228, 155, 11, 10, 6, 2, 5); box(194, 150, 11, 3, (x, y) => A(x, y, 2)); box(211, 150, 11, 3, (x, y) => A(x, y, 2)); p.rect(206, 143, 1, 14, 'ink', 0); p.rect(210, 143, 1, 14, 'ink', 0);
    /* kerb along the shop, and the dark rail in front of the right window */
    p.rect(0, yw - 2, R + 2, 3, 'stone', (u, v, i, j) => .7 - j * .2 - (i % 28 === 27 ? .2 : 0), .4);
    p.rect(258, 158, 32, 2, 'ink', 0); p.rect(258, 159, 2, 18, 'ink', 0); p.rect(288, 159, 2, 18, 'ink', 0); p.rect(273, 160, 1, 15, 'ink', 0);

    /* the lot, wet from a shower that has passed: same asphalt rule as before */
    p.rect(0, yw + 1, W, 2, 'stone', .26, .4); p.rect(0, yw + 3, W, 1, 'stone', .15);
    const lot = y => (y - yw) / (H - yw);
    for (let y = yw + 4; y < H; y++) for (let x = 0; x < W; x++) p.dot(x, y, 'rock', .15 + (noise(x / 4, y / 1.6, 3) - .5) * .16 + .05 * lot(y), .8);
    /* only puddles mirror anything. They gather in front of the glass, where the lot dips, and
       leave dry asphalt under the tiled walls */
    const dip = x => Math.max(cl(1 - Math.abs(x - 98) / 62), cl(1 - Math.abs(x - 268) / 58), cl(1 - Math.abs(x - 166) / 24) * .8);
    const pool = (x, y) => y > yw + 4 && fbm(x / 30, y / 7, 12) + dip(x) * .34 - cl((yw + 9 - y) / 5) * .12 - cl((92 - x) / 14) * .3 > .62;
    p.water((x, y) => pool(x, y) && .8, 'shimmer', 7);
    p.gloss(yw + 2, pool, q => { const a = pen(q, 144), b = pen(q, 152), odd = (x, y) => (x + y) % 2;
      q.rect(0, 97, 316, 9, 'rock', .3, 0);
      box(0, 106, 318, 12, (x, y, i, j) => a(x, y, x > 173 && x < 233 ? (j > 2 && j < 9 && hash(x >> 2, 1, 4) > .45 ? 2 : 0) : j > 1 && j < 9 ? 2 : 0));
      box(X0, g0, X1 - X0, g1 - g0, (x, y, i, j) => { const h = hash(x / 3 | 0, 3, 5); if (j < 14) return a(x, y, 1); if (j < 27) return odd(x, y) ? a(x, y, 1) : b(x, y, 0); h > .74 ? b(x, y, [4, 5, 6, 5][(h * 97 | 0) % 4]) : b(x, y, j > 38 && odd(x, y) ? 1 : 0); });
      box(243, 146, 55, 20, (x, y) => a(x, y, 1)); box(115, 121, 26, 10, (x, y) => a(x, y, 4));
      for (const [x, w, c] of [[116, 23, 2], [178, 11, 2], [228, 11, 5]]) box(x, 147, w, 15, (X, Y) => a(X, Y, c));
      box(192, 124, 33, 46, (x, y) => a(x, y, 0));
      for (const [x, w] of [[0, X0], [143, 12], [298, 13]]) q.rect(x, 119, w, yw - 119, 'rock', .22, 0);
      for (const x of [80, 111, 173, 241, 270]) q.rect(x, g0, 3, yw - g0, 'stone', .3, 0);
    }, 1.7, .84, (i, t) => i === 144 ? (t > .5 ? 152 : 145) : i === 145 ? (t > .75 ? 153 : t > .22 ? 152 : 145) : i === 152 ? (t > .4 ? 153 : 152) : i === 153 && t > .6 ? 154 : i);
    /* worn white paint: a faded zebra to the door, over the water */
    const paint = (x, y, k = .82) => { if (noise(x / 3, y / 1.3, 5) > .24) p.dot(x, y, 'snow', k - noise(x / 5, y / 2, 6) * .3, .5); };
    for (let y = yw + 5; y < yw + 38; y++) for (let x = 183 - (y - yw) * .25; x < 231 + (y - yw) * .25; x++) if (noise(x / 5, y / 1.4, 15) > .22) p.dot(x, y, 'rock', .13 + noise(x / 4, y / 1.6, 3) * .16, .8);
    for (let n = 0; n < 6; n++) { const y = yw + 6 + n * (4.4 + n * .35), h = 2 + (n > 2), s = (y - yw) * .5; for (let j = 0; j < h; j++) for (let x = 184 - s * .5; x < 230 + s * .5; x++) paint(x, y + j); }

    /* The camera, taken from the shop itself: a 2.1 m door is 48 pixels tall, so the
       wall is 17.8 m away and eyes 1.6 m up put the horizon at 137 */
    const at = (x, h, z) => { const s = 410 / z; return [192 + x * s, 137 + (1.6 - h) * s]; };
    for (const X of [-6.75, -4.45, -2.3]) for (let z = 17.2; z > 12.9; z -= .02) for (let k = -.06; k <= .06; k += .015) { const [x, y] = at(X + k, 0, z); paint(x, y, .74); }
    parkedCar(p, at, -6.42, 13.75, p.tone('car', 160, 'bloom'));

    /* The viewer stands under another cherry, and one bough reaches in over the lot. It is
       grown, not placed: every limb leaves its parent at an angle, tapers, and bends down
       more as it thins. Blossom sits on the twigs. Bloom slots, so it turns with the season */
    const before = p.px.slice(), wood = [], tufts = [];
    const grow = (x, y, a, len, w, bend, order) => { const side = p.r() < .5 ? -1 : 1, forks = order ? 2 : 6;
      for (let s = 0; s < len; s++) { const f = s / len; wood.push([x, y, a, w * (1 - f * .82)]);
        a += bend * (.4 + f * 1.2) * Math.cos(a) + (noise(s / 5, w * 9, 21) - .5) * .06; x += Math.cos(a); y += Math.sin(a);
        if (order < 2 && s && s % Math.round(len / (forks + 1)) === 0) { const up = Math.round(s / (len / (forks + 1))) % 2 ? -side : side; grow(x, y, a + up * (.5 + p.r() * .35), len * (order ? .5 : .27) * (1.15 - f * .4), w * (1 - f * .82) * .55, .035, order + 1); }
        if (order && s > len * .3 && s % 6 === 0 || !order && f > .72 && s % 7 === 0) tufts.push([x, y, 4.5 + p.r() * 3 - order * .5]); }
      tufts.push([x, y, 4 + p.r() * 2]); };
    /* three limbs fan out of the corner: along the top, across the middle, and down the edge to the roof */
    grow(-8, -1, .13, 132, 4.2, .005, 0); grow(-8, 4, .47, 94, 4.6, .0062, 0); grow(-6, 24, .8, 76, 3.2, .0072, 0);
    for (const [x, y, r] of [[2, 1, 9], [18, 1, 8], [36, 1, 8], [58, 1, 7], [76, 1, 7], [93, 1, 6], [3, 16, 8], [28, 11, 8], [48, 10, 7], [2, 32, 7], [8, 44, 6], [58, 12, 9], [70, 12, 8], [66, 24, 8], [52, 26, 9], [44, 40, 8], [58, 38, 7], [80, 24, 6], [36, 26, 8], [82, 8, 9], [86, 18, 8], [90, 28, 7], [76, 33, 7], [32, 44, 8], [46, 52, 7]]) tufts.push([x, y, r]);
    for (const [x, y, r] of tufts) p.blob(x - 1, y + 1, r * 1.15, r * .8, 'bloom', .02, .5, 2, 1);
    for (const [x, y, a, w] of wood) for (let d = -w / 2; d <= w / 2; d += .5) p.dot(x - Math.sin(a) * d, y + Math.cos(a) * d, 'wood', .5 - d / (w + 1) * .7 + (hash(x | 0, y | 0, 4) - .5) * .2, .4);
    for (const [x, y, r] of tufts) if (p.r() < .8) p.blob(x + (p.r() - .5) * 5, y - 1 + (p.r() - .5) * 4, r * .8, r * .58, 'bloom', .2, 1, 2, 1);
    const bough = p.px.map((v, i) => v !== before[i] ? 1 : 0);
    /* Petals leave from the tree's own outline. Walk it from the wall to the outermost leaf and let
       one go every few pixels from each underside with open sky below, the middle sprays as well as
       the lowest, so they fill the sky between the leaves and Fuji. They
       pass the roof and sign, and stop there or at Fuji's slope: none cross the mountain */
    const eaves = x => { let y = 96; while (y > 0 && !bough[y * W + x]) y--; return y; };
    let tip = 160; while (tip > 0 && eaves(tip) < 12) tip--;
    const slope = (x, y) => y >= FT && Math.abs(x - FX) < 8 + 132 * Math.pow(cl((y - FT) / (FB - FT)), 1.28);
    const from = []; for (let x = 1; x < tip; x += 4) { const x0 = Math.min(tip, Math.round(x + p.r() * 4)), low = eaves(x0); from.push([x0, low - 1]);
      for (let y = low - 1, open = 0; y > 8; y--) { if (!bough[y * W + x0]) open++; else { if (open > 9) from.push([x0, y - 1]); open = 0; } } }
    /* Eight colors repeat a leaf every eight steps of its path. Small steps make that a stream, so
       these take long ones: only two or three leaves share a path, far apart, and the many paths
       are out of step with each other. The slant would leave the left edge bare, so some drift in */
    from.push([-24, 40], [-17, 58], [-10, 50], [-5, 68], [-1, 76]);
    for (const [x0, y0] of from) { const near = p.r() < .5, vy = near ? 2 + p.r() * .9 : 1.5 + p.r() * .5, vx = vy * (.2 + p.r() * .4), ph = p.r() * 6.3, amp = 1.5 + p.r() * 2.5, w = .5 + p.r() * .6;
      const at = k => [x0 + k * vx + (Math.sin(k * w + ph) - Math.sin(ph)) * amp, y0 + k * vy]; let len = 0; while (at(len)[1] < 118 && !(at(len)[1] < 97 && slope(...at(len)))) len++;
      p.trails.push({ len, ph: p.r() * 9, shape: near ? p.r() < .5 ? [[0, 0], [1, 0]] : [[0, 0], [1, 0], [1, 1]] : [[0, 0]], at }); }
    /* some have settled on the roof and the wet lot */
    for (let i = 0; i < 34; i++) { const x = 8 + p.r() * p.r() * 150; p.dot(x, 96 + (p.r() < .3), 'bloom', .5 + p.r() * .4, 0); if (p.r() < .7) p.dot(x + 1, 96, 'bloom', .7, 0); }
    for (let i = 0; i < 40; i++) { const x = p.r() * 150, y = 184 + p.r() * 30; if (p.at(x, y) < 61) { p.dot(x, y, 'bloom', .45 + p.r() * .4, 0); p.dot(x + 1, y, 'bloom', .6, 0); } }
    return p.finish({ id: 'lawson', ja: '富', kana: 'Fuji', en: 'Lawson under Fuji', season: 'spring', hour: 16.6, note: 'A convenience store in Fujikawaguchiko, with Mount Fuji rising over its roof. The store glows at every hour. Clouds and puddles do the moving.', over: { bases: [8, 11, 14, 17, 22, 112, 146], dry: (x, y) => bough[y * W + x] || y > 117 || y === 105 || y < 97 && slope(x, y) || x > 172, over: [144], exact: ['stone'], slots: [216, 224, 232, 240, 248, 200, 208], name: 'petals', rate: 3.6, reach: 1, a: 1, ink: 88 } });
  }

  /* Chuo-dori from the crossing. Real sizes in metres: the avenue is 44 wide,
     blocks stand 28 to 38 tall, and the rail bridge clears the road by 5 */
  function akiba() {
    const p = new Pic(77), VX = 200, HY = 160, F0 = 300, EYE = 5, HALF = 22, Z0 = 70;
    const gy = z => HY + EYE * F0 / z, sx = (m, z) => VX + m * F0 / z, sy = (h, z) => gy(z) - h * F0 / z;
    const pulse = (a, b, c, d) => [d, c, b, a, a, b, c, d];
    p.signs = [
      { lo: 144, name: 'signs', rate: 0, quiet: 'windows', seal: [1], sign: ['#f8fbff', '#e8263e', '#2454dc', '#ffd62e', '#12a262', '#f2459a', '#3fcdf2', '#141c38'] },
      { lo: 152, name: 'pink neon', rate: 7, seal: [0, 1, 2, 3, 4, 5, 6, 7], sign: pulse('#ffe6f4', '#ff7cc4', '#f0288e', '#86165e') },
      { lo: 216, name: 'blue neon', rate: 9, sign: pulse('#f0ffff', '#74ecff', '#1c9cec', '#14469c') },
      { lo: 224, name: 'gold neon', rate: 6, sign: pulse('#fffbe0', '#ffe048', '#ff9420', '#8c3a1c') },
      { lo: 232, name: 'train', rate: 14, sign: ['#fff6cc', '#fffbe6', '#fffbe6', '#fff6cc', '#ffeeb0', '#8b96a6', '#a9b3bf', '#8b96a6'] },
      { lo: 240, name: 'shopfronts', rate: 0, seal: [7], sign: ['#dfe6ec', '#8c9cb8', '#4a5878', '#ffb9d8', '#ffe2ae', '#8fe0b4', '#7a48d8', '#ff7a2c'] },
    ];
    const S = pen(p, 144), K = pen(p, 152), B = pen(p, 216), Y = pen(p, 224), T = pen(p, 232), F = pen(p, 240), neon = [K, B, Y], lit = [], glow = (x, y, w, h, c) => lit.push([Math.round(x), Math.round(y), Math.round(w), Math.round(h), c]);
    p.sky(HY + 14); p.disc(232, 34, 7, (x, y) => p.set(x, y, 141)); p.cloud(186, 58, 56, 3, .55); p.cloud(226, 88, 46, 3, .75); p.cloud(176, 24, 40, 2, .4); p.cloud(210, 116, 50, 3, .9);
    /* the avenue closes far away */
    for (let k = 0; k < 9; k++) { const x = 176 + k * 6, h = 12 + hash(k, 3) * 22; p.rect(x, 166 - h, 7, h, k % 2 ? 'mid' : 'far', (u, v) => .3 - u * .15, .8); box(x + 1, 168 - h, 5, h - 4, (X, Y0, i, j) => { if (i % 2 === 0 && j % 3 === 0 && hash(X, Y0, 6) > .5) p.dot(X, Y0, 'glow', .7, 0); }); }
    const stock = (x, y, a, b, s) => { const q = hash(a, b, s); q < .45 ? S(x, y, [0, 1, 3, 0, 4, 5][q * 13 | 0]) : F(x, y, [0, 4, 3, 5, 4, 7, 0][(q - .45) * 12.7 | 0]); };

    /* street-side walls, receding: [side, near, far, height, body] */
    const SKIN = { white: ['stone', .72], grey: ['stone', .42], dark: ['mid', .3], red: ['red', .42], gold: ['ground', .7], blue: ['far', .3] };
    const wall = ([s, a, b, h, skin], id) => { const x0 = sx(s * HALF, a), x1 = sx(s * HALF, b), [nm, tn] = SKIN[skin];
      for (let x = Math.floor(Math.min(x0, x1)); x < Math.max(x0, x1); x++) { const z = HALF * F0 / Math.max(1, Math.abs(x + .5 - VX)); if (z < a - .5 || z > b + 2) continue; const k = F0 / z, foot = gy(z), n = (z - a) / 4;
        for (let y = Math.max(0, Math.floor(foot - h * k)); y < foot; y++) { const m = (foot - y) / k, v = m / 3.6 % 1, f = Math.floor(m / 3.6);
          if (m < 3.4) stock(x, y, Math.floor(z * .9), Math.floor(m), id); else if (m < 5) neon[id % 3](x, y, z / 3); else if (m > h - 4.5 && id % 2) { const g = (h - m) / 4.5; S(x, y, g > .3 && g < .72 && n % .5 > .16 && hash(Math.floor(n * 6), g > .5 ? 1 : 0, id) > .3 ? 0 : [1, 2, 4, 1, 5, 2][id % 6]); }
          else if (v > .25 && v < .8 && n % 1 > .18) hash(Math.floor(n), f, id) > .45 ? p.dot(x, y, 'glow', .4 + hash(Math.floor(n), f, id + 1) * .5, .6) : p.dot(x, y, 'far', .15, .5); else p.dot(x, y, nm, tn - (s > 0 ? .1 : 0), .6); } } };
    const strip = (s, z, h0, h1, c, k) => { const q = F0 / z, x = sx(s * (HALF - .2), z), w = Math.max(3, 1.7 * q), X = s < 0 ? x : x - w, y0 = sy(h1, z), h = (h1 - h0) * q; glow(X, y0, w, h, k >= 0 ? 'KBY'[k] : c); p.rect(X - 1, y0 - 1, w + 2, h + 2, 'ink', 0); box(Math.round(X), Math.round(y0), Math.round(w), Math.round(h), (a, b, i, j) => k >= 0 && (i === 0 || i === Math.round(w) - 1) ? neon[k](a, b, j / 2) : S(a, b, j % 5 < 3 && i > 0 && i < w - 1 && hash(i, j, c + z) > .35 ? (c === 0 || c === 3 ? 1 : 0) : c)); };
    [[-1, 230, 500, 34, 'dark'], [1, 230, 500, 30, 'grey'], [-1, 160, 230, 30, 'white'], [1, 170, 230, 36, 'blue'], [-1, 118, 160, 26, 'grey'], [1, 118, 170, 28, 'white']].forEach(wall);
    for (const [s, z, a, b, c, k] of [[-1, 200, 8, 26, 0, 1], [1, 190, 8, 24, 5, 0], [-1, 150, 7, 22, 1, 2], [1, 145, 8, 24, 2, 1], [-1, 128, 7, 24, 3, -1], [1, 126, 7, 20, 0, 0]]) strip(s, z, a, b, c, k);

    /* the Sobu line bridge: low, green and far off, with a train on it */
    const bz = 110, bl = Math.round(sx(-HALF, bz)) - 6, br = Math.round(sx(HALF, bz)) + 6, by = Math.round(sy(5, bz)), bw = br - bl;
    box(bl, by - 8, bw, 8, (x, y, i, j) => p.dot(x, y, 'leaf', j === 0 || j === 7 ? .75 : i % 9 === 0 ? .66 : .45 - j * .01, .3)); p.rect(bl, by, bw, 1, 'ink', 0); p.rect(bl, by - 10, bw, 2, 'stone', .4);
    box(bl, by - 20, bw, 10, (x, y, i, j) => j === 0 ? p.dot(x, y, 'stone', .55, 0) : j > 1 && j < 6 ? T(x, y, x / 2) : j === 7 ? S(x, y, 3) : p.dot(x, y, 'stone', .85 - j * .03, .3));
    for (let x = bl + 8; x < br; x += 26) p.rect(x, by - 29, 1, 19, 'ink', 0); p.rect(bl, by - 26, bw, 1, 'ink', 0);
    for (const m of [-14, 14]) p.rect(sx(m, bz) - 2, by, 4, gy(bz) - by, 'leaf', u => .55 - u * .3, .4);
    [[-1, 88, 108, 31, 'red'], [1, 90, 108, 33, 'gold'], [-1, Z0, 88, 34, 'grey'], [1, Z0, 90, 38, 'blue']].forEach((w, i) => wall(w, i + 7));
    for (const [s, z, a, b, c, k] of [[-1, 100, 7, 26, 0, 1], [1, 101, 8, 27, 4, 2], [-1, 88, 7, 25, 5, 0], [1, 90, 7, 24, 0, 1], [-1, 77, 6, 27, 2, 2], [1, 78, 6, 28, 1, 0]]) strip(s, z, a, b, c, k);

    /* corner blocks face the crossing */
    const base = Math.round(gy(Z0)), LX = Math.round(sx(-HALF, Z0)), RX = Math.round(sx(HALF, Z0));
    const windows = (x, y, w, h, cw, ch, s, lit = .45) => box(x, y, w, h, (X, Y0, i, j) => { const u = i % cw, v = j % ch; if (u < 2 || v < 3) return; const q = hash(i / cw | 0, j / ch | 0, s); q > lit ? p.dot(X, Y0, 'glow', .45 + q * .45 - v / ch * .15, .6) : p.dot(X, Y0, 'far', .16 + (u > v ? .1 : 0), .5); });
    const shop = (x, w, c, ink, s, k) => { glow(x + 1, base - 21, w - 2, 21, 'F'); glow(x + 1, base - 31, w - 2, 10, c); box(x, base - 21, w, 21, (X, Y0, i, j) => i === 0 || i === w - 1 ? p.dot(X, Y0, 'ink', 0) : j < 5 ? A0(X, Y0, i) : (j - 5) % 5 === 4 ? F(X, Y0, 0) : i % 14 === 13 ? F(X, Y0, 1) : i % 3 === 2 ? F(X, Y0, 4) : stock(X, Y0, i / 3 | 0, (j - 5) / 5 | 0, s)); function A0(X, Y0, i) { i % 6 < 4 ? S(X, Y0, 0) : F(X, Y0, 4); } box(x, base - 31, w, 10, (X, Y0, i, j) => j === 0 || j === 9 ? neon[k](X, Y0, i / 2) : S(X, Y0, j > 2 && j < 7 && i > 4 && i < w - 5 && i % 6 < 4 && hash(i >> 1, j >> 1, s) > .25 ? ink : c)); };
    const spots = (x, y, w, n) => { for (let i = 0; i < n; i++) { const X = Math.round(x + (i + .5) * w / n); p.line(X, y - 1, X + 1, y - 5, 'ink', 0); S(X + 1, y - 6, 0); S(X + 2, y - 6, 0); S(X + 1, y - 5, 0); } };
    const up = (s, x, y, c, ink, rim) => { const w = 20, h = s.length * 16 + 4; glow(x, y, w, h, c); p.rect(x - 1, y - 1, w + 2, h + 2, 'ink', 0); box(x, y, w, h, (X, Y0, i, j) => rim && Math.min(i, w - 1 - i, j, h - 1 - j) < 1 ? rim(X, Y0, (i + j) / 2) : S(X, Y0, c)); write(s, x + 2, y + 2, (X, Y0) => S(X, Y0, ink), true); };
    /* far left: the gold tower with its lettered crown */
    p.rect(0, 62, 50, base - 62, 'ground', (u, v) => .72 - v * .2, .6); windows(28, 66, 20, 82, 10, 13, 3);
    box(0, 22, 50, 40, (x, y, i, j) => i === 49 || j === 39 || j === 0 ? p.dot(x, y, 'ink', 0) : S(x, y, 3)); write('カメラ', 1, 23, (x, y) => S(x, y, 1)); write('電気', 8, 43, (x, y) => S(x, y, 2)); spots(0, 22, 50, 4);
    box(3, 68, 24, 78, (x, y, i, j) => { if (i === 0 || i === 23 || j === 0 || j === 77) return S(x, y, 0); const d = Math.hypot(i - 11.5, j - 28); /* a camera for the camera shop */
      if (i > 2 && i < 21 && j > 18 && j < 38 || i > 7 && i < 16 && j > 14 && j < 19) return S(x, y, d < 2 ? 0 : d < 5.4 ? 6 : d < 7.6 ? 7 : j > 20 && j < 23 && i > 16 && i < 20 ? 3 : j < 21 ? 0 : 1);
      j > 52 ? F(x, y, (i + j) % 7 < 4 ? 6 : 3) : (i * 5 + j * 11) % 37 === 0 ? S(x, y, 0) : S(x, y, j > 38 && (i + j) % 2 ? 5 : 2); });
    shop(0, 50, 3, 1, 21, 2);
    /* left corner: the red tiled arcade */
    box(50, 58, LX - 50, base - 58, (x, y, i, j) => i % 9 === 0 || j % 8 === 0 ? p.dot(x, y, 'red', .15, 0) : p.dot(x, y, 'red', .62 - (i % 9) * .02 - j * .0012 + (hash(i / 9 | 0, j / 8 | 0, 4) > .8 ? .2 : 0), .5));
    box(50, 34, LX - 50, 26, (x, y, i, j) => i === 0 || j === 0 || j === 25 || i === LX - 51 ? p.dot(x, y, 'ink', 0) : S(x, y, j < 3 || j > 22 ? 0 : 1)); write('ゲーム', 57, 39, (x, y) => S(x, y, 0)); spots(50, 34, LX - 50, 5);
    up('アニメ', 82, 66, 5, 0, Y); box(54, 72, 24, 44, (x, y, i, j) => i === 0 || j === 0 || i === 23 || j === 43 ? S(x, y, 0) : j < 30 ? B(x, y, Math.hypot(i - 12, j - 15) / 2.4) : S(x, y, (j % 4 < 2 && i > 3 && i < 20) ? 7 : 0)); sprite(PAD, 60, 82, (x, y, c) => S(x, y, { r: 3, w: 0, b: 1, k: 7, y: 6 }[c]));
    shop(50, LX - 50, 1, 0, 24, 0);
    /* right corner: glass tower, red banner, roof billboard */
    box(RX, 46, 50, base - 46, (x, y, i, j) => i % 7 === 0 || j % 13 < 2 ? p.dot(x, y, 'stone', .5, .3) : hash(i / 7 | 0, j / 13 | 0, 8) > .66 ? p.dot(x, y, 'glow', .75 - (j % 13) * .02, .5) : p.dot(x, y, 'far', .28 + ((i + j) % 40 < 9 ? .25 : 0), .7));
    box(RX + 1, 12, 48, 34, (x, y, i, j) => i === 0 || j === 0 || i === 47 || j === 33 ? p.dot(x, y, 'ink', 0) : j > 26 ? S(x, y, 1) : S(x, y, (i - j + 60) % 24 < 3 ? 6 : 0)); sprite(PHONES, RX + 13, 14, (x, y, c) => S(x, y, { r: 2, w: 0, b: 1, k: 7, y: 3 }[c]), 2); spots(RX + 1, 12, 48, 4);
    up('ゲーム', RX + 5, 58, 1, 0, null); p.rect(RX + 4, 110, 22, 1, 'ink', 0); box(RX + 5, 111, 20, 34, (x, y, i, j) => { const t = 6 + noise((i / 4 | 0) * .9, 3, 5) * 26; i % 4 === 3 ? S(x, y, 7) : 33 - j < t ? neon[(i / 4 | 0) % 3](x, y, j / 2 + i) : S(x, y, 7); });
    box(RX + 29, 74, 18, 40, (x, y, i, j) => i === 0 || i === 17 || j === 0 || j === 39 ? S(x, y, 0) : K(x, y, Math.hypot(i - 9, (j - 20) * .6) / 2));
    shop(RX, 50, 2, 0, 27, 1);
    /* far right: narrow block, a different tenant on every floor */
    const FX = RX + 50; p.rect(FX, 40, W - FX, base - 40, 'stone', (u, v) => .66 - v * .16, .5); windows(FX + 22, 46, W - FX - 22, 104, 9, 13, 6, .4); p.rect(FX, 38, W - FX, 2, 'stone', .85); p.rect(FX + 8, 28, 16, 10, 'stone', .5, .5);
    up('電気街', FX + 2, 44, 2, 0, B); for (let k = 0; k < 4; k++) box(FX + 2, 98 + k * 12, 20, 10, (x, y, i, j) => S(x, y, j > 2 && j < 7 && i > 2 && i < 17 && hash(i >> 1, j >> 1, k) > .35 ? 0 : [4, 1, 7, 5][k]));
    shop(FX, W - FX, 4, 0, 29, 2);

    /* curb, ginkgos, street lamps, signals */
    const edge = x => Math.abs(x + .5 - VX) >= HALF * F0 / Z0 ? base : HY + Math.max(4, EYE * Math.abs(x + .5 - VX) / HALF), road = (x, y) => y >= edge(x);
    for (let y = HY + 3; y < H; y++) for (let x = 0; x < W; x++) { if (!road(x, y)) continue; const z = EYE * F0 / (y - HY + .5), m = Math.abs(x - VX) * z / F0; if (z > Z0 - 9 ? m > 16 : z > Z0 - 9) p.dot(x, y, 'stone', .5 + (hash(x >> 1, y, 3) - .5) * .12, .5); else p.dot(x, y, 'rock', .15 + (noise(x / 5, y / 1.5, 3) - .5) * .16, .8); }
    const curb = Math.round(gy(Z0 - 9)); for (let x = 0; x < W; x++) if (Math.abs(x - VX) > 16 * F0 / (Z0 - 9)) p.dot(x, curb, 'stone', .85, .3);
    glow(4, 69, 22, 81, 2); glow(55, 73, 22, 77, 'B'); glow(83, 118, 18, 32, 5); glow(RX + 5, 92, 20, 58, 1); glow(RX + 30, 75, 16, 75, 'K'); glow(FX + 3, 90, 18, 60, 2);
    /* The raised pavement is matt and only catches a little shop light. The road is
       wet, so it alone reflects: a few thin streaks under the brightest signs. */
    for (let y = base; y < curb; y++) for (let x = 0; x < W; x++) if (Math.abs(x - VX) > HALF * F0 / Z0) p.dot(x, y, 'stone', .78 - (y - base) * .07, .6);
    p.water((x, y) => y > curb + 4 && fbm(x / 34, y / 6, 31) > .6 && .8, 'shimmer', 7);
    p.gloss(edge, (x, y) => y > curb + 1, q => { const s = pen(q, 144), n = { K: pen(q, 152), B: pen(q, 216), Y: pen(q, 224) };
      for (const [x, y, w, h, c] of lit) if (c !== 'F' && h > 30 && w > 5) { const m = w > 9 ? 6 : 1; box(x + m, y, w - m * 2, h, (a, b, i, j) => n[c] ? n[c](a, b, j / 3) : s(a, b, c)); } }, 2.1, .7);
    /* painted lines: lanes, stop line, zebra */
    for (let y = HY + 6; y < H; y++) { const z = EYE * F0 / (y - HY + .5); for (let x = 0; x < W; x++) { const m = (x + .5 - VX) * z / F0, wear = noise(x / 5, y / 1.3, 6) > .32; if (!wear) continue;
      if (z > 34 && z < 44 && Math.abs(m) < 16 && ((m + 60) % 1.9) < .95 || z > 47.5 && z < 49.5 && Math.abs(m) < 15.5) p.dot(x, y, 'stone', .95, .3);
      else if (z > 51 && z < 108) for (const l of [-10.5, -7, -3.5, 0, 3.5, 7, 10.5]) if (Math.abs(m - l) < Math.max(.12, z / F0 * .5) && (l === 0 || z % 10 < 5)) p.dot(x, y, 'stone', .8, .3); } }
    const ginkgo = (x, y, h) => { for (let k = 0; k < 7; k++) { const f = k / 6, r = h * (.2 - f * .15); p.blob(x + (hash(k, x) - .5) * 3, y - h * (.1 + f * .85), r + 1, h * .1 + 1, 'bloom', .66, 1.05, 2, 1.8); } };
    for (const [m, z] of [[-17.5, 98], [17.5, 98], [-17.5, 80], [17.5, 80]]) { const x = Math.round(sx(m, z)), y = Math.round(gy(z)), h = 11 * F0 / z; p.rect(x, y - h * .3, 1, h * .3, 'wood', .4); ginkgo(x, y - 3, h); }
    for (const [x, h] of [[53, 46], [350, 46]]) { p.rect(x, curb - h * .3, 2, h * .3, 'wood', .4); ginkgo(x, curb - 5, h); }
    const lamp = (x, d) => { p.rect(x, curb - 62, 2, 62, 'stone', .45); p.line(x, curb - 62, x + d * 13, curb - 66, 'stone', .55); box(d > 0 ? x + 11 : x - 16, curb - 66, 7, 2, (X, Y0) => S(X, Y0, 0)); }; lamp(112, 1); lamp(287, -1);
    p.rect(294, curb - 50, 2, 50, 'stone', .3); p.rect(262, curb - 49, 32, 1, 'stone', .4); p.rect(261, curb - 52, 15, 6, 'ink', 0); for (const [i, c] of [[2, 4], [6, 7], [10, 7]]) box(261 + i, curb - 50, 3, 3, (x, y) => S(x, y, c));
    box(276, curb - 58, 17, 7, (x, y, i, j) => S(x, y, i === 0 || j === 0 || i === 16 || j === 6 || j === 3 && i > 3 && i < 13 ? 0 : 2));
    return p.finish({ id: 'akiba', ja: '電', kana: 'Den', en: 'Akihabara Electric Town', season: 'autumn', hour: 19.3, note: 'The avenue from the crossing, after rain. The train never leaves the green bridge. Its lit windows are eight colors sliding along a still row of pixels.' });
  }

  /* A sika deer from tapered limbs, in units of shoulder height, facing right */
  const POSE = {
    stand: { neck: [.3, -.84, .15, .5, -1.2, .085], head: [.52, -1.25, .088, .75, -1.17, .042] },
    graze: { neck: [.3, -.76, .15, .56, -.36, .082], head: [.58, -.3, .085, .7, -.1, .042] },
    drink: { neck: [.3, -.74, .15, .6, -.3, .08], head: [.63, -.23, .083, .78, -.05, .042] },
    lie: { neck: [.28, -.36, .15, .46, -.72, .085], head: [.48, -.77, .088, .7, -.7, .042], low: .5 },
  };
  function deer(p, x, by, s, pose = 'stand', dir = 1, o = {}) {
    const P = POSE[pose], dy = P.low || 0, parts = [];
    const add = (a, t = 0, name = 'wood') => parts.push([...a, t, name]);
    const leg = (hx, kx, fx, w, t) => { add([hx, -.62, w, kx, -.33, w * .52], t); add([kx, -.33, w * .5, fx, -.03, w * .36], t); add([fx, -.03, w * .42, fx + .035, 0, w * .36], t - .3); };
    if (!dy) { leg(-.32, -.4, -.33, .1, -.24); leg(.2, .23, .22, .075, -.24); }
    add([-.6, -.86 + dy, .055, -.63, -.7 + dy, .045], .3, 'snow');
    add([-.4, -.77 + dy, .2, .22, -.76 + dy, .195]); add([-.42, -.72 + dy, .2, -.42, -.66 + dy, .16]); add([.24, -.74 + dy, .2, .3, -.8 + dy, .17]);
    if (dy) { add([-.42, -.14, .13, -.1, -.07, .06], -.06); add([.24, -.12, .08, .46, -.05, .045], -.06); }
    else { leg(-.43, -.51, -.45, .125, 0); leg(.29, .31, .3, .085, 0); }
    add(P.neck); const [hx, hy, hr] = P.head, down = pose === 'graze' || pose === 'drink';
    const E = down ? [hx - .04, hy - .06, .04, hx - .17, hy - .06, .02] : [hx - .06, hy - .06, .042, hx - .19, hy - .13, .022];
    add([E[0] + .05, E[1] - .02, .035, E[3] + .09, E[4] - .06, .018], -.2); add(P.head); add(E, .08);
    const m = 1.75 * s, top = 0;
    for (const [x0, y0, r0, x1, y1, r1, t, name] of parts) {
      const X0 = x0 * s, Y0 = y0 * s, X1 = x1 * s, Y1 = y1 * s, R0 = Math.max(.6, r0 * s), R1 = Math.max(.5, r1 * s), M = Math.max(R0, R1) + 1, q = (X1 - X0) ** 2 + (Y1 - Y0) ** 2 || 1;
      for (let j = Math.floor(Math.min(Y0, Y1) - M); j <= Math.max(Y0, Y1) + M; j++) for (let i = Math.floor(Math.min(X0, X1) - M); i <= Math.max(X0, X1) + M; i++) {
        const f = cl(((i - X0) * (X1 - X0) + (j - Y0) * (Y1 - Y0)) / q), a = i - X0 - (X1 - X0) * f, b = j - Y0 - (Y1 - Y0) * f, R = R0 + (R1 - R0) * f; if (a * a + b * b > R * R) continue;
        const under = name === 'wood' && Math.abs(r0 - .2) < .001 && b > R * .62;
        p.dot(x + i * dir, by + j, under ? 'ground' : name === 'wood' && p.tones.deer ? 'deer' : name, under ? .8 : .6 + t - b / R * .24 - a * dir / R * .13 + (hash(i, j, 3) - .5) * .08, .6);
      } }
    /* white spots, eye, nose */
    if (s > 15) for (let k = 0; k < 15; k++) { const u = -.52 + (k % 8) * .11 + (k > 7 ? .05 : 0), v = -.87 + dy + (k > 7 ? .1 : 0) + Math.abs(u) * .06; p.dot(x + u * s * dir, by + v * s, 'snow', .8, 0); if (s > 34) p.dot(x + u * s * dir + 1, by + v * s, 'snow', .6, 0); }
    const [, , , nx, ny] = P.head; p.rect(x + nx * s * dir - (dir < 0 ? 1 : 0), by + ny * s - 1, s > 30 ? 3 : 1, s > 30 ? 2 : 1, 'ink', 0);
    p.rect(x + (hx + .05) * s * dir, by + (hy - .02) * s, s > 30 ? 2 : 1, s > 30 ? 2 : 1, 'ink', 0);
    if (o.antler) { const l = (a, b, c, d, w = 1) => p.line(x + (hx + a) * s * dir, by + (hy + b) * s, x + (hx + c) * s * dir, by + (hy + d) * s, 'ground', 1, w);
      for (const k of [0, .09]) { const w = k ? 1 : 2; l(-.02 + k, -.08, -.12 + k, -.3, w); l(-.12 + k, -.3, -.06 + k, -.56, w); l(-.07 + k, -.18, .08 + k, -.3); l(-.11 + k, -.38, -.22 + k, -.5); l(-.08 + k, -.46, .04 + k, -.55); } }
  }

  function nara() {
    const p = new Pic(88), bank = x => 151 + (noise(x / 26, 3, 6) - .5) * 7 + cl(Math.abs(x - 150) / 120 - .5) * 6;
    /* in ink wash the deer take the red, and the temple paint gives it up */
    p.tone('deer', 144, 'wood'); p.tone('temple paint', 208, 'red', true); p.tones.red = p.tones['temple paint'];
    p.sky(118); p.disc(96, 62, 14, (x, y) => p.set(x, y, 141)); p.cloud(70, 50, 60, 3, .85); p.cloud(230, 30, 70, 3, .7); p.cloud(330, 58, 50, 3, .92); p.cloud(150, 76, 44, 2, .95);
    /* the bare round hill, then wooded ones */
    p.ridge(x => 70 + Math.pow((x - 150) / 150, 2) * 40 + noise(x / 30, 1, 3) * 3, 'far', .5, 1, 3, 130);
    p.ridge(x => 76 + Math.pow((x - 330) / 130, 2) * 26 + fbm(x / 30, 2, 5) * 12, 'far', .05, .8, 6, 130); p.fog(90, 126, 'far', 1, 1);
    p.forest(x => 108 + noise(x / 40, 2, 5) * 10, 'mid', .25, .9, 18, 5); p.fog(100, 130, 'mid', 1, .9, 5);
    /* temple roofs rising from the trees */
    p.rect(156, 104, 72, 26, 'wood', (u, v, i) => (i % 9 < 2 ? .5 : .25) - v * .15, .7); p.rect(162, 112, 60, 9, 'glow', (u, v, i) => i % 9 < 2 ? 0 : .35, .8);
    p.roof(192, 92, 44, 14, 6); p.rect(168, 82, 48, 10, 'wood', (u, v, i) => (i % 8 < 2 ? .5 : .28), .7); p.roof(192, 68, 32, 16, 6); for (const s of [-1, 1]) p.rect(192 + s * 16 - 1, 64, 3, 5, 'glow', .75);
    p.pagoda(318, 128, 1.75);
    p.forest(x => 122 + noise(x / 30, 3, 8) * 7, 'mid', .02, .62, 15, 5);
    for (const [x, y, r, n] of [[136, 124, 15, 'bloom'], [252, 124, 17, 'bloom'], [276, 126, 14, 'leaf'], [112, 127, 14, 'leaf'], [356, 122, 19, 'bloom'], [380, 126, 16, 'leaf'], [60, 124, 16, 'bloom'], [86, 128, 12, 'leaf']]) p.blob(x, y, r, r * .62, n, .05, .92);
    /* lawn */
    const lawn = (x, y) => { const g = noise(x / 3, y / 1.4, 8), d = fbm(x / 40, y / 9, 6); p.dot(x, y, d > .56 ? 'ground' : 'leaf', (d > .56 ? .5 : .36) + (g - .5) * .3 + (y - 130) * .0012 + (d - .5) * .4, .9); };
    for (let y = 130; y < H; y++) for (let x = 0; x < W; x++) lawn(x, y);
    p.fog(127, 140, 'mist', .5, 0); p.mist(190, 131, 120, 8, .8, 4); p.mist(330, 134, 60, 7, .7, 5);
    deer(p, 160, 145, 12, 'graze', 1);
    /* pond: one bank rule, the shared reflection */
    const near = x => 192 + (noise(x / 24, 5, 7) - .5) * 9 - cl((x - 176) / 70) * 34 + cl((90 - x) / 90) * 2;
    const pond = (x, y) => y >= bank(x) && y < near(x);
    p.water((x, y) => pond(x, y) && .5 + (y - 146) / 50, 'shimmer', 5); p.reflect(bank, H, pond, .84, 4, x => bank(x) - 129);
    p.water((x, y) => pond(x, y) && fbm(x / 34, y / 3.4, 19) > .64 && 1, 'river', 6);
    for (let x = 0; x < W; x++) { if (bank(x) < near(x)) { p.dot(x, bank(x) - 1, 'ground', .75, .5); p.dot(x, bank(x), 'ground', .15, .5); for (let k = 0; k < 3; k++) p.dot(x, near(x) + k, 'ground', .12 + k * .2, .6); } }
    for (const [x, y, a, b] of [[44, 160, 11, 6], [62, 163, 7, 4], [128, 156, 8, 4]]) { const f = Math.round(y + b * .7); p.mirror(f, Math.ceil(b * 1.3), q => q.boulder(x, y, a, b), pond, .7); p.ripples(x, f, a * 1.3, 'river', .12, 5, .8); p.boulder(x, y, a, b); }
    /* lily pads */
    for (const [x, y, r] of [[84, 182, 6], [98, 186, 5], [70, 187, 5], [150, 178, 4], [28, 178, 6]]) for (let j = -r * .35; j <= r * .35; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j / .35) <= r && !(i > 0 && Math.abs(j) < i * .15)) p.dot(x + i, y + j, 'leaf', .62 - j * .08 - i * .02, .4);
    /* path of old stone lanterns */
    for (let y = 150; y < H; y++) { const f = (y - 150) / 66, c = 330 + f * 26, w = 9 + f * 30; for (let x = c - w; x < c + w; x++) p.dot(x, y, 'ground', .68 + (noise(x / 3, y / 1.5, 4) - .5) * .3 - Math.abs(x - c) / w * .16, .8); }
    for (const [x, y, s] of [[312, 157, .85], [348, 157, .85], [300, 171, 1.15], [366, 171, 1.15]]) { p.stoneLamp(x, y, s); for (let k = 0; k < 14; k++) p.dot(x + (p.r() - .5) * 11 * s, y + p.r() * 2, 'leaf', .3 + p.r() * .3, .5); }
    /* one stag in front */
    const shade = (x, y, w) => { for (let j = -2; j <= 2; j++) for (let i = -w; i <= w; i++) if (Math.hypot(i / w, j / 2.6) < 1 && (i + j) % 2) p.dot(x + i, y + j, 'leaf', .06, 0); };
    p.stoneLamp(376, 200, 1.9);
    shade(286, 205, 24); deer(p, 286, 205, 45, 'stand', -1, { antler: true });
    /* one drinks, and rings leave its nose for ever */
    const D = [196, 182]; deer(p, D[0], D[1], 26, 'drink', -1); p.ripples(D[0] - 22, D[1] - 1, 17, 'river', .26, 3, 1.05);
    /* near bank and framing maple */
    p.rock((x, y) => x < 70 && y > 196 + x * .16 + noise(x / 8, 5, 6) * 6, 14, 11, .05, .7, 12, .75);
    p.limb([[-8, 210], [12, 160], [4, 104], [24, 56]], 7, 3); p.limb([[10, 128], [44, 96], [84, 84]], 3, .8); p.limb([[8, 96], [44, 58], [96, 40]], 3, .8); p.limb([[20, 60], [60, 22], [120, 14]], 3, .8);
    for (const [x, y, r] of [[4, 34, 30], [38, 24, 28], [76, 14, 26], [112, 10, 22], [146, 8, 17], [16, 66, 24], [62, 44, 22], [98, 34, 18], [128, 24, 13], [44, 88, 18], [80, 80, 15], [2, 96, 17], [100, 86, 9]]) p.blob(x, y, r, r * .46, 'bloom', .05, 1, 3);
    p.blob(12, 206, 20, 8, 'leaf', .03, .85); p.blob(56, 212, 20, 6, 'bloom', .05, .85);
    /* tufts */
    for (let i = 0; i < 260; i++) { const x = 190 + p.r() * 196, y = 172 + p.r() * 44; if (y < near(x) + 3 || Math.abs(x - 330 - (y - 150) / 66 * 26) < 8 + (y - 150) / 66 * 30) continue; const b = p.at(x, y); if (b >= 61 && b < 77) for (let k = 0; k < 2 + y / 90; k++) p.dot(x + (i % 3 - 1) * k * .4, y - k, 'leaf', .3 + k * .16, 0); }
    for (let i = 0; i < 26; i++) p.trail(10 + p.r() * 170, 10 + p.r() * 60, .8 + p.r() * .5, 1.4, 2.2, 90, [[0, 0], [1, 0]], p.r() * 9);
    return p.finish({ id: 'nara', ja: '鹿', kana: 'Shika', en: 'Deer of Nara', season: 'autumn', hour: 7, note: 'A stag by a temple pond in morning mist. The deer hold still. Rings spread from the one that drinks, eight colors at a time.', over: { quiet: true, slots: [216, 224, 232, 240, 248], name: 'leaves', rate: 4.5, reach: 2, a: 1, ink: 88 } });
  }

  /* A tray tree: heavy root flare, bent tapering trunk, flat pads of leaf.
     Points and pads are fractions of the height h, from the soil upward */
  function bonsai(p, x, by, h, o) {
    const d = o.dir || 1, at = ([a, b]) => [x + a * h * d, by - b * h], w = o.w * h;
    for (const [a, l] of [[-1, 1], [1, 1.15], [-.4, .7], [.5, .75]]) p.limb([[x + a * w * .4, by - w * 1.1], [x + a * w * l * 1.5, by]], w * .45, 1);
    for (const [a, b, r] of o.pads) { const t = o.trunk, n = t.reduce((m, q, i) => q[1] < b + .02 && q[1] > t[m][1] ? i : m, 0); p.limb([at(t[n]), at([a, b - .03])], w * .32, .8); }
    p.limb(o.trunk.map(at), w, w * .22);
    if (o.shari) for (let i = 0; i < h * 2; i++) { const f = i / (h * 2) * .9, k = Math.min(o.trunk.length - 2, f * (o.trunk.length - 1) | 0), g = f * (o.trunk.length - 1) - k, s = g * g * (3 - 2 * g), A = at(o.trunk[k]), B = at(o.trunk[k + 1]); for (let j = 0; j < 2; j++) p.dot(A[0] + (B[0] - A[0]) * g - w * .35 * (1 - f) + j, A[1] + (B[1] - A[1]) * s, 'snow', .5 - f * .2, .5); }
    for (const [a, b, r, q] of o.pads) { const [X, Y] = at([a, b]); p.blob(X, Y + r * h * .1, r * h * 1.15, r * h * (q || .34) * 1.35, o.leaf, .02, .95, h > 34 ? 2 : 1, 2); }
  }
  function pot(p, x, y, w, h, name, t, oval) {
    for (let j = 0; j < h; j++) { const f = j / h, hw = (w / 2) * (oval ? Math.sqrt(1 - f * f * .55) : 1 - f * .12) + (j < 1 ? 1 : 0); for (let i = Math.ceil(-hw); i <= hw; i++) p.dot(x + i, y + j, name, t + (j === 0 ? .35 : 0) - i / hw * .16 - f * .25, .4); }
    for (const s of [-1, 1]) p.rect(x + s * w * .32 - 1, y + h, 2, 1, name, t * .5); p.rect(x - w * .38, y - 1, w * .76, 1, 'leaf', (u, v, i) => .3 + hash(i, 1, 4) * .35, .5);
  }
  function bench(p, x, y, w, h) {
    for (const s of [-1, 1]) p.rect(x + s * (w / 2 - 3) - 1, y + 2, 2, h - 2, 'wood', u => .4 - u * .25, .3);
    p.rect(x - w / 2, y, w, 2, 'wood', (u, v, i, j) => j ? .45 : .92, .3);
  }

  /* One garden stone, set the way they are in life: a single mass with a lit face
     and a shaded one, a third of it buried. Moss climbs its foot and it throws a
     shadow. shape: outline points, x from -1 to 1 and y from 0 to 1. ridge: where
     the lit face meets the shaded one, from foot to top */
  function setStone(p, cx, by, w, h, shape, ridge, s) {
    const bed = p.tones.moss && p.at(cx, by) >= 240 ? 'moss' : 'leaf'; /* the moss it sits in */
    const at = (list, f) => { let k = 0; while (k < list.length - 2 && f > list[k + 1][1]) k++; const [a, b] = [list[k], list[k + 1]]; return a[0] + (b[0] - a[0]) * cl((f - a[1]) / (b[1] - a[1] || 1)); };
    const inside = (u, v) => { let c = false; for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) { const [a, b] = shape[i], [d, e] = shape[j]; if (b > v !== e > v && u < (d - a) * (v - b) / (e - b) + a) c = !c; } return c; };
    const foot = u => 1.5 + Math.sqrt(Math.max(0, 1 - u * u)) * Math.min(3, w * .22);
    for (let j = -2; j <= 4; j++) for (let i = -w; i <= w * 1.75; i++) if (Math.hypot((i - w * .4) / (w * 1.35), (j - 1) / 3.6) < 1 && p.at(cx + i, by + j) >> 3 !== 27) p.dot(cx + i, by + j, bed, .07, .3);
    for (let y = Math.floor(by - h); y <= by + 5; y++) for (let x = Math.floor(cx - w); x <= cx + w; x++) {
      const u = (x + .5 - cx) / w, v = (by - y) / h; if (v < 0 ? Math.abs(u) > .97 || y - by > foot(u) - 1 : !inside(u, v)) continue;
      const r = at(ridge, Math.max(0, v)), left = u < r + (noise(y / 3, cx, s) - .5) * .16, grain = noise(x * .45 + y * .16, y * .13, s) - .5, fine = hash(x, y, s) - .5;
      let q = left ? .66 + v * .16 : .3 + v * .1; q += grain * .3 + fine * .08;
      if (!inside(u, v + 1.3 / h) && v > .1) q = left ? .97 : .62; else if (!inside(u - 1.2 / w, v)) q += .14; else if (!inside(u + 1.2 / w, v)) q -= .14; /* rim */
      if (noise(x * .3 - y * .5, s, 3) > .8) q -= .2; /* seam */
      if (v < .16) q -= (.16 - v) * 1.2; p.dot(x, y, 'rock', cl(q, .04, 1), .5);
    }
    for (let i = -w - 1; i <= w + 1; i++) { const u = i / (w + 1), up = noise(i / 2.6 + cx, s, 5) * (1.5 + h * .1) + Math.abs(u) ** 3 * 2, y0 = by + foot(u); for (let k = 0; k < up + 1; k++) p.dot(cx + i, y0 - k, bed, .2 + k * .1 - u * .1 + (hash(cx + i, k, s) - .5) * .16, .5); }
  }
  const PEAK = [[[-1, 0], [-.92, .3], [-.62, .62], [-.5, .84], [-.12, 1], [.2, .95], [.5, .7], [.72, .42], [1, 0]], [[.1, 0], [.22, .4], [-.02, .75], [.1, 1]]];
  const LEAN = [[[-1, 0], [-.94, .4], [-.7, .78], [-.3, 1], [.3, .86], [.76, .46], [1, 0]], [[.2, 0], [.3, .5], [0, 1]]];
  const FLAT = [[[-1, 0], [-.96, .45], [-.72, .86], [-.2, 1], [.42, .92], [.84, .6], [1, 0]], [[.5, 0], [.44, .5], [.6, 1]]];
  const flip = ([a, b], k = .3) => [a.map(([x, y]) => [-x, y]), b.map(([x, y]) => [-x + k, y])];

  /* Dry garden after the walled temple gardens of Kyoto: raked gravel for sea,
     stones on moss for islands, and tray trees on benches along the back wall */
  function niwa() {
    const p = new Pic(91), T0 = 100, T1 = 186;
    p.signs = [{ lo: 216, name: 'raked gravel', rate: 1.2, day: true, sign: ['#8f897c', '#aaa496', '#c6c0b1', '#ddd8ca', '#efebdf', '#e4dfd2', '#cbc5b6', '#a8a294'] }];
    const sand = pen(p, 216); p.tone('moss', 240, 'leaf'); p.tone('dry moss', 248, 'ground');
    p.sky(90); p.cloud(250, 18, 70, 4, .95); p.cloud(90, 30, 50, 3, .9);
    p.ridge(x => 22 + fbm(x / 50, 4, 21) * 22, 'far', .3, .9, 3, 84); p.forest(x => 37 + noise(x / 34, 2, 6) * 8, 'mid', .15, .8, 20, 5);
    p.rect(0, 44, W, 11, 'leaf', (u, v, i, j) => .16 + (noise(i / 4, j / 3, 3) - .5) * .3, 1);
    for (const [x, y, r, n] of [[14, 52, 24, 'leaf'], [58, 58, 18, 'bloom'], [104, 56, 20, 'leaf'], [150, 62, 15, 'bloom'], [226, 60, 18, 'bloom'], [262, 54, 20, 'leaf'], [308, 58, 19, 'bloom'], [350, 50, 24, 'leaf'], [382, 58, 16, 'bloom']]) p.blob(x, y - 13, r, r * .66, n, .03, .85, 2, 1.2);

    /* earthen wall under a tiled cap */
    p.rect(0, 62, W, 35, 'ground', (u, v, i, j) => .98 - v * .16 + (fbm(i / 16, j / 7, 5) - .5) * .3 - (j < 3 ? .45 : 0), .8);
    for (const x of [20, 67, 118, 169, 221, 271, 319, 350]) p.rect(x, 62, 3, 35, 'wood', u => .4 - u * .3, .3); p.rect(0, 93, W, 1, 'wood', .3, 0);
    for (let j = 0; j < 8; j++) for (let x = 0; x < W; x++) p.dot(x, 54 + j, 'stone', j === 0 ? .8 : j > 6 ? .08 : (x % 5 === 0 ? .1 : x % 5 === 2 ? .66 : .42) - j * .03, .3); p.rect(0, 52, W, 2, 'stone', (u, v) => .7 - v * .4, .3);
    p.rect(0, 97, W, 4, 'stone', (u, v, i, j) => .42 - v * .25 - (i % 23 === 22 ? .25 : 0), .5);

    /* Raked gravel. Rows sit in a flat perspective, and every stone pushes the
       rows around it into rings, the way the rake is walked around it */
    const wy = y => 6600 / (y + 40), wx = (x, y) => (x - 192) / (y + 40) * 17;
    const isles = [[118, 139, 46, 11, 5], [262, 124, 36, 8, 4], [180, 170, 20, 5, 3]]; /* x, y, half width, half height, rings */
    const near = (x, y) => { let best = null; for (const [X, Y, a, b, n] of isles) { const q = Math.hypot((x - X) / a, (y - Y) / b), e = Math.hypot(wx(x, y) - wx(X, y), wy(y) - wy(Y)) * (1 - 1 / Math.max(q, .01)) - .15; if (!best || e / n < best[0] / best[1]) best = [e, n]; } return best; };
    const bay = x => T0 + 9 + cl((86 - x) / 86) ** 1.3 * 27 + (noise(x / 13, 2, 8) - .5) * 7 + cl((x - 322) / 62) ** 1.4 * 24; /* moss shore */
    for (let y = T0; y < T1; y++) for (let x = 0; x < W; x++) {
      const [e, n] = near(x, y), s = Math.ceil(bay(x)), shore = (wy(s) - wy(y)); let r;
      if (e < n) r = e; else if (shore < 3) r = shore; else r = -wy(y);
      const edge = e < n ? Math.min(e, n - e) : 9, k = (r * 8 + 800) + (hash(x, y, 6) - .5) * 1.9;
      if (e < n && n - e < .16) sand(x, y, 0); else sand(x, y, edge < 0 ? 0 : k);
    }
    /* moss: soft humps, brown where it is dry */
    const moss = (x, y, l, isle) => { const d = fbm(x / 12, y / 5, 31); p.dot(x, y, d > .6 ? isle ? 'dry moss' : 'ground' : isle ? 'moss' : 'leaf', cl(l + (noise(x / 3, y / 2, 8) - .5) * .4 + (hash(x, y, 3) - .5) * .2, .03, .85), .8); };
    for (let x = 0; x < W; x++) { const s = Math.ceil(bay(x)); for (let y = T0 - 2; y < s; y++) moss(x, y, .56 - cl((y - s + 5) / 5) * .4); }
    for (const [x, y, a, b] of isles) for (let j = -b * 1.25; j <= b; j++) for (let i = -a; i <= a; i++) { const q = Math.hypot(i / a, j / (j < 0 ? b * 1.25 : b)) + (noise((x + i) / 6, (y + j) / 3, 9) - .5) * .14; if (q < 1) moss(x + i, y + j, j > 0 && q > .84 ? .08 : .56 - j / b * .16 - i / a * .08, true); }
    /* tray trees on benches along the wall: black pine, red maple, juniper with
       bare silver wood, a leaning pine and a green maple */
    const shade = (x, y, w) => { for (let j = 0; j < 3; j++) for (let i = -w; i < w; i++) if (j < 2 || i % 2) p.dot(x + i + j * 2, y + j, 'leaf', .06, 0); };
    p.tone('pine leaves', 224, 'leaf'); p.tone('maple leaves', 232, 'bloom'); p.tone('red pot', 208, 'red', true);
    const PINE = { w: .08, leaf: 'pine leaves', trunk: [[0, 0], [.13, .22], [-.04, .45], [.1, .68], [.03, .88]], pads: [[.46, .42, .25, .32], [-.4, .54, .25, .32], [.38, .68, .2, .34], [-.24, .8, .2, .36], [.06, .96, .24, .42]] };
    const MAPLE = { w: .07, dir: -1, trunk: [[0, 0], [.08, .25], [-.03, .5], [.04, .8]], pads: [[-.36, .55, .27, .42], [.36, .6, .27, .42], [-.18, .78, .27, .46], [.17, .84, .27, .46], [0, .98, .25, .5]] };
    const JUNIPER = { w: .1, leaf: 'pine leaves', dir: -1, shari: true, trunk: [[0, 0], [-.16, .2], [.12, .42], [.2, .62], [.02, .8]], pads: [[.52, .36, .2, .36], [.46, .6, .23, .36], [-.26, .58, .2, .38], [.2, .8, .22, .38], [-.04, .96, .22, .44]] };
    /* sized against the lantern and the wall: a big one is waist high with its bench */
    for (const [x, w] of [[92, 32], [143, 24], [195, 30], [246, 24], [295, 24]]) { shade(x, 105, w / 2); bench(p, x, 98, w, 8); }
    pot(p, 92, 94, 18, 3, 'wood', .5); bonsai(p, 91, 93, 21, PINE);
    pot(p, 143, 94, 13, 3, 'stone', .3, true); bonsai(p, 143, 93, 17, { ...MAPLE, leaf: 'red' });
    pot(p, 195, 94, 16, 3, 'red pot', .28, true); bonsai(p, 196, 93, 20, JUNIPER);
    pot(p, 246, 94, 14, 3, 'wood', .4); bonsai(p, 247, 93, 16, { ...PINE, dir: -1 });
    pot(p, 295, 94, 13, 3, 'ground', .3, true); bonsai(p, 295, 93, 17, { ...MAPLE, dir: 1, leaf: 'maple leaves' });

    const rock = (x, y, w, h, form, s) => setStone(p, x, y, w, h, form[0], form[1], s);
    /* Pond in the near corner: a planted mound, a two-step fall between stones, and
       a small pool. All of it stays on the moss, short of the raked gravel */
    const dry = (x, y) => y < bay(x) - 2 && p.at(x, y) >> 3 !== 27;
    for (let x = 0; x < 54; x++) for (let y = Math.round(85 + ((x - 17) / 36) ** 2 * 20 + (noise(x / 5, 3, 7) - .5) * 4); y < 114; y++) if (dry(x, y)) moss(x, y, .6 - cl((y - 96) / 20) * .25);
    for (const [x, y, r] of [[1, 92, 9], [36, 95, 8], [49, 104, 8], [60, 106, 5]]) p.blob(x, y, r, r * .68, 'leaf', .04, .85, 2, 1.8);
    const pool = (x, y) => dry(x, y) && Math.hypot((x - 18) / 19, (y - 118.5) / 5.6) + (noise(x / 5, y / 3, 6) - .5) * .16 < 1;
    for (let y = 108; y < 130; y++) for (let x = 0; x < 44; x++) if (!pool(x, y) && (pool(x, y - 1) || pool(x, y - 2) || pool(x - 1, y) || pool(x + 1, y)) && dry(x, y)) p.dot(x, y, 'leaf', .06, 0);
    p.water((x, y) => x < 44 && y > 108 && pool(x, y) && .6, 'river', 5);
    rock(17, 103, 12, 16, FLAT, 45); rock(4, 112, 8, 19, PEAK, 41); rock(31, 112, 8, 14, flip(LEAN), 42); rock(17, 112, 8, 8, FLAT, 47);
    p.falls(() => 14, () => 20, 88, 104, 3, .9); p.falls(y => 12.5 - (y - 104) * .1, y => 22 + (y - 104) * .1, 104, 115, 5, .9);
    for (let y = 114; y < 120; y++) for (let x = 6; x < 30; x++) { const d = Math.hypot(x - 17, (y - 115) * 3); if (d < 11 && pool(x, y) && hash(x, y, 7) > d / 12) p.cyc(x, y, 'fall', d * 1.3 + hash(x, y, 2) * 3); } /* churn where it lands */
    rock(38, 116, 4, 4, FLAT, 46);
    /* Sanzon, the triad: a mountain stone and two attendants bowing to it */
    rock(114, 137, 12, 34, PEAK, 12); rock(96, 140, 8, 16, flip(LEAN), 13); rock(133, 141, 10, 20, LEAN, 14); rock(149, 141, 7, 5, FLAT, 16);
    /* Turtle island: a domed shell, a raised head at one end, a tail at the other */
    rock(282, 124, 5, 10, flip(LEAN), 21); rock(238, 125, 4, 4, FLAT, 22); rock(260, 125, 17, 11, FLAT, 23);
    /* one long stone lying low, like a boat bound for the islands */
    rock(178, 170, 13, 8, FLAT, 31); rock(193, 171, 3, 3, FLAT, 32);
    /* the garden pine and lantern stand past the end of the benches */
    p.pine(370, 118, 60, -1); p.stoneLamp(334, 114, 1.15);

    /* water basin: a bamboo spout, one thread of water, rings in the bowl */
    setStone(p, 364, 134, 17, 15, [[-1, 0], [-.98, .5], [-.8, .9], [-.5, 1], [.5, 1], [.86, .9], [1, .4], [1, 0]], [[.35, 0], [.5, 1]], 51); for (let j = -3; j <= 3; j++) for (let i = -11; i <= 11; i++) { const q = Math.hypot(i / 11, j / 3.4); if (q < 1) q > .8 ? p.dot(364 + i, 124 + j, 'rock', j < 0 ? .2 : .9, .3) : p.cyc(364 + i, 124 + j, 'river', Math.hypot(i + 2, j * 3) * 1.5); }
    p.line(384, 109, 361, 113, 'ground', .95, 2); p.line(384, 111, 361, 115, 'ground', .35); for (let y = 115; y < 124; y++) { p.cyc(361, y, 'fall', y * 1.4); p.cyc(362, y, 'fall', y * 1.4 + 3); }

    /* near edge: a kerb, a drain of black river pebbles, then the veranda */
    p.rect(0, T1, W, 4, 'stone', (u, v, i, j) => (j === 0 ? .9 : .6 - j * .1) - (i % 64 === 63 ? .4 : 0), .4);
    p.rect(0, T1 + 4, W, 15, 'ink', 0);
    for (let n = 0; n < 720; n++) { const y = T1 + 5 + n / 720 * 13, x = p.r() * W, a = 2 + p.r() * 2.2, b = 1.2 + p.r() * .8, t = .22 + p.r() * .34, c = p.r() < .12 ? 'snow' : 'rock'; for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) { const q = Math.hypot(i / a, j / b); if (q < 1 && y + j > T1 + 3) p.dot(x + i, y + j, c, t - j * .13 - i * .035 - (q > .75 && j > 0 ? .2 : 0), .3); } }
    for (let y = T1 + 18; y < H; y++) for (let x = 0; x < W; x++) { const j = y - T1 - 18; p.dot(x, y, 'wood', j === 0 ? .95 : j % 6 === 5 ? .1 : .56 + (fbm(x / 40, y / 1.5, j / 6 | 0) - .5) * .5 - (((x + (j / 6 | 0) * 97) % 150) === 0 ? .4 : 0), .7); }

    return p.finish({ id: 'niwa', ja: '庭', kana: 'Niwa', en: 'Bonsai garden', season: 'summer', hour: 10, note: 'A dry garden, where raked gravel stands in for the sea. Three stones make a mountain, a low group makes a turtle, and a small fall feeds a pond in the corner. Rings are raked around each island, and here the furrows drift.', over: { slots: [], name: '', rate: 0 } });
  }

  Object.assign(N.SCENES, { konbini, lawson, akiba, nara, niwa }); N.ORDER.push('konbini', 'lawson', 'akiba', 'nara', 'niwa');
})(globalThis);
