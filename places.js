/* Three more places: a corner konbini, Akihabara and the deer of Nara.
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

  /* Proportions follow real suburban stores: about four times as wide as tall,
     a slim lit sign band, bright ceiling, goods only in the lower half */
  function konbini() {
    const p = new Pic(63), yw = 170, L = 14, R = 322;
    p.signs = [
      { lo: 144, name: 'store', rate: 0, sign: ['#fbfeff', '#e3efe9', '#12a45a', '#1467c4', '#ff7d4a', '#e23c50', '#ffd451', '#23424e'] },
      { lo: 152, name: 'shelves', rate: 0, sign: ['#c3d3cf', '#93a9aa', '#5d7780', '#fff1c9', '#7cc274', '#6fb0e4', '#f2a0ae', '#3a5a66'] },
      { lo: 216, name: 'buttons', rate: 5, sign: ['#ffffff', '#8fd0ff', '#3f8cff', '#2c5fd0', '#2c5fd0', '#2c5fd0', '#3f8cff', '#8fd0ff'] },
      { lo: 192, name: 'rain on the lit shop', rate: 13, sign: ['#8fa9b4', '#e3efe9', '#e3efe9', '#e3efe9', '#e3efe9', '#e3efe9', '#e3efe9', '#b9ccd0'] },
    ];
    const A = pen(p, 144), B = pen(p, 152), C = pen(p, 216), put = (x, y, q) => (q[0] ? B : A)(x, y, q[1]);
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
    const g0 = 109, g1 = 161;
    box(L + 2, g0, R - L - 4, g1 - g0, (x, y, i, j) => {
      if (j < 11) { const q = (j - 1) % 4; return q < 2 && j > 0 && (i + j * 3) % 30 < 22 ? A(x, y, 0) : A(x, y, 1); } /* rows of ceiling lights */
      if (j < 25) return (i % 52 < 2) ? B(x, y, 0) : (x + y) % 2 && j > 18 ? B(x, y, 3) : A(x, y, 1);
      if (j < 36) { const c = i % 13; return c === 12 || j === 25 ? B(x, y, 1) : (j - 25) % 5 === 0 ? A(x, y, 0) : c % 3 === 2 ? B(x, y, 0) : put(x, y, good(i / 3 | 0, (j - 25) / 5 | 0, 2)); } /* chiller wall */
      const c = i % 40, q = (j - 36) % 7; if (c > 35) return A(x, y, 1); return q === 0 ? A(x, y, 0) : q === 6 ? B(x, y, 1) : c % 4 === 3 ? B(x, y, 0) : q === 1 && hash(i >> 2, j, 8) > .5 ? B(x, y, 0) : put(x, y, good(i >> 2, (j - 36) / 7 | 0, 5)); });
    /* counter on the right: menu boards, hot case, till */
    box(236, 120, 82, 41, (x, y, i, j) => j < 10 ? (i % 20 > 17 ? A(x, y, 1) : j < 1 || j > 8 ? A(x, y, 5) : j > 5 ? A(x, y, 0) : A(x, y, hash(i >> 2, j >> 1, 9) > .55 ? [5, 4][i % 2] : 6)) : j < 25 ? A(x, y, 1) : j < 27 ? A(x, y, 0) : j < 30 ? A(x, y, 2) : B(x, y, i % 18 === 17 ? 1 : 0));
    box(286, 131, 24, 14, (x, y, i, j) => i === 0 || i === 23 || j === 0 ? B(x, y, 2) : j === 7 ? A(x, y, 0) : p.cyc(x, y, 'flame', i * .3 + j * .4)); box(252, 136, 12, 9, (x, y, i, j) => j < 6 ? B(x, y, j && i && i < 11 ? 5 : 7) : B(x, y, 2));
    /* magazine rack, spines to the street */
    box(L + 3, 142, 62, 19, (x, y, i, j) => j === 0 || j === 9 ? A(x, y, 0) : i % 6 === 5 ? B(x, y, 2) : (j % 9) < 4 && i % 6 > 0 && i % 6 < 4 ? put(x, y, good(i / 6 | 0, j / 9 | 0, 31)) : put(x, y, good(i / 6 | 0, j / 9 | 0, 30)));
    /* hanging posters and a cash machine sign */
    const poster = (x, y, w, h, a, b, c) => box(x, y, w, h, (X, Y, i, j) => A(X, Y, i === 0 || j === 0 || i === w - 1 || j === h - 1 ? 0 : j > h * .6 ? (j % 2 && i > 1 && i < w - 2 ? b : 0) : Math.hypot(i - w / 2, j - h * .32) < w * .28 ? c : a));
    poster(158, 112, 10, 13, 5, 5, 6); poster(174, 112, 10, 13, 2, 3, 0); poster(206, 112, 10, 13, 6, 5, 4); poster(220, 112, 10, 13, 3, 3, 6);
    box(22, 112, 24, 10, (x, y, i, j) => A(x, y, j === 0 || j === 9 || i === 0 || i === 23 ? 5 : 0)); sprite(['.##..###.#...#', '#..#..#..##.##', '####..#..#.#.#', '#..#..#..#...#', '#..#..#..#...#'], 27, 115, (x, y) => A(x, y, 5));
    /* window frames and the low wall */
    for (const x of [L, 48, 80, 142, 172, 203, 234, 276, R - 3]) p.rect(x, g0, x === 80 || x === 142 ? 4 : 2, yw - g0, 'stone', (u, v, i) => i ? .25 : .65);
    p.rect(L, g1, R - L, yw - g1, 'stone', (u, v) => .5 - v * .3, .5); p.rect(L, 108, R - L, 1, 'ink', 0);
    /* entrance: sliding doors, off to one side as they usually are */
    box(84, 112, 58, yw - 112, (x, y, i, j) => { if (j < 7) return j === 0 || j === 6 ? p.dot(x, y, 'stone', .3, 0) : A(x, y, j === 3 && i % 5 < 3 && i > 14 && i < 44 ? 3 : 0); const e = i % 29; if (e < 1 || e > 27 || i < 2 || i > 55) return p.dot(x, y, 'stone', .55, 0);
      if (j > 50) return A(x, y, (x + y) % 2 ? 1 : 0); if (j > 28 && j < 32) return A(x, y, i % 6 < 3 ? 2 : 0); if (j > 16 && j < 48 && (i > 5 && i < 17 || i > 41 && i < 53)) { const q = (j - 16) % 8; return q === 0 ? A(x, y, 0) : q === 7 ? B(x, y, 1) : i % 4 === 3 ? B(x, y, 0) : put(x, y, good(i >> 2, (j - 16) >> 3, 14)); } A(x, y, j < 12 ? 0 : 1); });
    p.rect(110, 136, 1, 14, 'ink', 0); p.rect(115, 136, 1, 14, 'ink', 0);

    /* Drinks machines, from life: lit window over three racks, a rail of buttons
       under each, then the advert, coin slot and pickup flap */
    const vend = (x, y, body, trim) => { const w = 24, h = 43; p.rect(x - 1, y - 1, w + 2, h + 2, 'ink', 0);
      box(x, y, w, h, (X, Y, i, j) => {
        if (i > 1 && i < 22 && j > 1 && j < 24) { const k = i - 2, r = j - 2; if (r < 2) return A(X, Y, 0); const n = Math.floor((r - 2) / 7), q = (r - 2) % 7; if (n > 2 || r > 21) return A(X, Y, 1);
          if (q === 6) return k % 3 < 2 ? C(X, Y, k / 3 + n * 3) : B(X, Y, 2); if (q === 5) return B(X, Y, 0);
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
    for (let i = 0; i < 85; i++) p.trail(p.r() * 420, -20 + p.r() * 60, -.5, 4, 0, 50, [[0, 0], [0, 1], [0, 2, -1]], p.r() * 30);
    for (let i = 0; i < 46; i++) { const x = L + p.r() * (R - L + 60), o = p.r() * 8 | 0; for (let y = 86; y < yw; y++) { const X = Math.round(x - (y - 86) * .125), k = Math.floor((y - 86) / 4), at = y * W + X; if (X >= 0 && X < W && (y - 86) % 4 < 3 && y >= g0 && p.px[at] === 145) p.set(X, y, 192 + (k + o) % 8); } }
    return p.finish({ id: 'konbini', ja: '店', kana: 'Mise', en: 'Corner konbini', season: 'summer', hour: 18.3, note: 'A corner shop in light summer rain. The store glows at every hour, and the wet ground carries its light. Each falling streak is eight colors taking turns.', over: { slots: [224, 232, 240, 248], name: 'rain', rate: 13, reach: 3, a: .36, tail: .45 } });
  }

  /* Chuo-dori from the crossing. Real sizes in metres: the avenue is 44 wide,
     blocks stand 28 to 38 tall, and the rail bridge clears the road by 5 */
  function akiba() {
    const p = new Pic(77), VX = 200, HY = 160, F0 = 300, EYE = 5, HALF = 22, Z0 = 70;
    const gy = z => HY + EYE * F0 / z, sx = (m, z) => VX + m * F0 / z, sy = (h, z) => gy(z) - h * F0 / z;
    const pulse = (a, b, c, d) => [d, c, b, a, a, b, c, d];
    p.signs = [
      { lo: 144, name: 'signs', rate: 0, sign: ['#f8fbff', '#e8263e', '#2454dc', '#ffd62e', '#12a262', '#f2459a', '#3fcdf2', '#141c38'] },
      { lo: 152, name: 'pink neon', rate: 7, sign: pulse('#ffe6f4', '#ff7cc4', '#f0288e', '#86165e') },
      { lo: 216, name: 'blue neon', rate: 9, sign: pulse('#f0ffff', '#74ecff', '#1c9cec', '#14469c') },
      { lo: 224, name: 'gold neon', rate: 6, sign: pulse('#fffbe0', '#ffe048', '#ff9420', '#8c3a1c') },
      { lo: 232, name: 'train', rate: 14, sign: ['#fff6cc', '#fffbe6', '#fffbe6', '#fff6cc', '#ffeeb0', '#8b96a6', '#a9b3bf', '#8b96a6'] },
      { lo: 240, name: 'shopfronts', rate: 0, sign: ['#dfe6ec', '#8c9cb8', '#4a5878', '#ffb9d8', '#ffe2ae', '#8fe0b4', '#7a48d8', '#ff7a2c'] },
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
    for (const [s, a, b] of [[-1, Z0, 500], [1, Z0, 500]]) for (let x = Math.round(sx(s * HALF, a)); s < 0 ? x < sx(-HALF, b) : x > sx(HALF, b); x -= s) { const e = Math.ceil(edge(x)), q = Math.abs(x - VX) / HALF; glow(x, e - 3.4 * q, 1, 3.4 * q, 'F'); glow(x, e - 5 * q, 1, 1.6 * q, 'KBY'[(Math.abs(x - VX) / 14 | 0) % 3]); }
    glow(4, 69, 22, 81, 2); glow(55, 73, 22, 77, 'B'); glow(83, 118, 18, 32, 5); glow(RX + 5, 92, 20, 58, 1); glow(RX + 30, 75, 16, 75, 'K'); glow(FX + 3, 90, 18, 60, 2);
    p.water((x, y) => y > curb + 3 && fbm(x / 34, y / 6, 31) > .5 && .8, 'shimmer', 7);
    p.gloss(edge, road, q => { const s = pen(q, 144), f = pen(q, 240), n = { K: pen(q, 152), B: pen(q, 216), Y: pen(q, 224) };
      for (const [x, y, w, h, c] of lit) box(x, y, w, h, (a, b, i, j) => c === 'F' ? f(a, b, hash(a >> 2, 5, 7) > .75 ? 3 + (a >> 2) % 3 : (a + b) % 2 ? 0 : 4) : h > 30 && hash(a, 3, 6) < .22 ? 0 : n[c] ? n[c](a, b, j / 3) : s(a, b, c)); }, 2.5, .8, (i, t) => i === 240 || i === 244 ? (t > .3 ? 241 : i) : i);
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
        p.dot(x + i * dir, by + j, under ? 'ground' : name, under ? .8 : .6 + t - b / R * .24 - a * dir / R * .13 + (hash(i, j, 3) - .5) * .08, .6);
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
    return p.finish({ id: 'nara', ja: '鹿', kana: 'Shika', en: 'Deer of Nara', season: 'autumn', hour: 7, note: 'A stag by a temple pond in morning mist. The deer hold still. Rings spread from the one that drinks, eight colors at a time.', over: { slots: [216, 224, 232, 240, 248], name: 'leaves', rate: 4.5, reach: 2, a: 1, ink: 88 } });
  }

  Object.assign(N.SCENES, { konbini, akiba, nara }); N.ORDER.push('konbini', 'akiba', 'nara');
})(globalThis);
