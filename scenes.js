/* The four built-in pictures. Each function paints once and returns
   { px, overlays, ... }. Layer order is back to front. */
(function (G) {
  const N = G.Nagare, { W, H, Pic, noise, fbm, hash, cl } = N;
  const DROPS = [216, 224, 232, 240, 248];

  function taki() {
    const p = new Pic(11);
    p.sky(96); p.disc(318, 26, 9, (x, y) => p.set(x, y, 141));
    p.cloud(250, 34, 46, 3); p.cloud(70, 22, 60, 3, .75); p.cloud(340, 46, 40, 2, .95);
    p.ridge(x => 42 + fbm(x / 48, 1, 3) * 34, 'far', .25, 1, 3, 110);
    p.fog(58, 96, 'far', .95, 1);
    p.forest(x => 62 + fbm(x / 60, 2, 6) * 22, 'mid', .45, .95, 18, 5); p.fog(70, 104, 'mid', 1, .8, 5);
    const lip = 58, top = x => 62 + (noise(x / 26, 4, 2) - .5) * 18 - cl(1 - Math.abs(x - 70) / 90) * 10 + cl(1 - Math.abs(x - 212) / 30) * 4;
    p.forest(x => top(x) - 1, 'mid', .02, .6, 22, 5);
    const shore = x => 158 + (noise(x / 20, 7, 3) - .5) * 9 + cl(Math.abs(x - 205) / 180) * -4;
    p.rock((x, y) => y >= top(x) && y < shore(x), 11, 27, .06, .98, 4, .45, (x, y) => (.42 + .5 * cl(Math.abs(x - 212) / 70)) * (1.2 - cl((y - 60) / 110) * .5) * (.45 + 1.15 * cl(noise((x + y * .3) / 24, y / 70, 21) * 1.5 - .25)));
    /* trees along the cliff top and on ledges */
    for (let x = -4; x < W; x += 13 + p.r() * 9) if (Math.abs(x - 212) > 22) p.blob(x, top(x) + 1, 12 + p.r() * 6, 7 + p.r() * 3, hash(x, 1) > .72 ? 'bloom' : 'leaf', .03, .8, 2);
    p.pagoda(74, 58, 1.05); p.blob(56, 60, 15, 7, 'leaf', .05, .85); p.blob(92, 61, 14, 7, 'bloom', .08, .95); p.blob(74, 64, 13, 5, 'leaf', .05, .8);
    /* the falls: one long drop, a shelf, then a wider skirt */
    p.falls(y => 201 - (y - 60) * .03 + noise(y / 9, 1, 3) * 3, y => 223 + (y - 60) * .05 - noise(y / 11, 2, 3) * 3, 60, 122, 3);
    p.falls(y => 199 - (y - 118) * .42 + noise(y / 5, 3, 3) * 3, y => 226 + (y - 118) * .4 - noise(y / 6, 4, 3) * 3, 118, 162, 5, .7);
    p.blob(296, 73, 12, 5, 'leaf', .04, .8); p.falls(y => 292 + noise(y / 7, 5, 3) * 3, y => 299 + noise(y / 9, 6, 3) * 2, 74, 128, 8, .95); p.falls(y => 292 - (y - 124) * .22 + noise(y / 4, 5, 3) * 3, y => 300 + (y - 124) * .2 - noise(y / 5, 5, 4) * 3, 124, 160, 9, .8);
    p.falls(y => 141 + noise(y / 8, 7, 3) * 3, y => 145 + noise(y / 8, 8, 3) * 3, 84, 157, 10, 1);
    p.boulder(206, 121, 5, 4, .1, .7, .5); p.boulder(222, 124, 6, 4, .1, .7, .5); p.boulder(196, 148, 7, 6, .08, .7, .5); p.boulder(232, 150, 7, 6, .08, .7, .5);
    for (const [x, y, r, n] of [[176, 92, 9, 'leaf'], [250, 86, 10, 'bloom'], [264, 112, 11, 'leaf'], [120, 104, 13, 'leaf'], [106, 124, 12, 'bloom'], [322, 104, 13, 'leaf'], [344, 126, 13, 'bloom'], [168, 128, 9, 'leaf'], [270, 138, 10, 'leaf']]) p.blob(x, y, r, r * .55, n, .04, .85);
    /* plunge pool and river */
    p.water((x, y) => y >= shore(x) && (y < 176 ? .8 : 1.25), 'shimmer', 4);
    p.water((x, y) => y >= shore(x) && Math.hypot((x - 212) / 120, (y - 160) / 40) < .55 + fbm(x / 20, y / 5, 8) * .7 && 1, 'river', 6);
    p.reflect(shore, H, (x, y) => Math.hypot((x - 212) / 74, (y - 160) / 22) > .75 + noise(x / 9, y / 3, 5) * .5, .62);
    p.ripples(212, 163, 62, 'river', .24, 2, .55); p.ripples(296, 159, 24, 'river', .25, 3, .7); p.ripples(144, 158, 18, 'river', .25, 3, .7);
    p.mist(212, 158, 58, 15, 1.15, 2); p.mist(296, 156, 20, 7, .9, 3); p.mist(212, 120, 22, 6, .7, 4); p.mist(144, 156, 14, 6, .7, 3);
    for (const [x, y, a, b] of [[166, 172, 13, 7], [252, 170, 11, 6], [262, 178, 7, 4], [150, 180, 8, 4], [228, 189, 9, 5]]) { const f = Math.round(y + b * .7); p.mirror(f, Math.ceil(b), q => q.boulder(x, y, a, b), undefined, .56); p.ripples(x, f, a * 1.25, 'river', .12, 5, .8); p.boulder(x, y, a, b); }
    /* right bank: path, torii, lamps */
    const R = x => 208 - cl((x - 262) / 100) * 46 + noise(x / 9, 2, 5) * 4;
    p.rock((x, y) => x > 262 && y > R(x), 15, 11, .08, .8, 9, .7, (x, y) => 1.05 - cl((y - R(x)) / 50) * .45);
    for (let i = 0; i < 9; i++) { const y = 214 - i * 5, x = 322 + i * 2.2, w = 22 - i * 1.2; p.rect(x - w / 2, y, w, 2, 'stone', u => .85 - u * .3, .5); p.rect(x - w / 2, y + 2, w, 3, 'stone', .22, .5); }
    p.blob(290, 190, 13, 6, 'leaf', .05, .8); p.blob(371, 158, 22, 13, 'leaf', .03, .7);
    p.torii(341, 180, 46); p.stoneLamp(312, 196, 1.15); p.stoneLamp(367, 189, 1);
    p.blob(382, 192, 20, 12, 'bloom', .05, .9); p.blob(364, 210, 22, 8, 'leaf', .03, .8); p.blob(288, 213, 18, 6, 'leaf', .03, .8);
    /* left foreground: framing tree */
    p.rock((x, y) => y > 176 + x * .42 + noise(x / 8, 5, 6) * 6 && x < 105, 15, 12, .05, .7, 12, .75);
    p.limb([[-6, 190], [14, 150], [8, 112], [30, 78]], 6, 2.5); p.limb([[10, 134], [36, 116], [62, 112]], 2.6, .8); p.limb([[12, 104], [-4, 82]], 2.5, 1); p.limb([[13, 150], [34, 146], [50, 150]], 2, .7);
    for (const [x, y, r] of [[4, 72, 24], [30, 74, 22], [-2, 100, 20], [46, 94, 19], [22, 92, 20], [66, 110, 16], [40, 113, 15], [54, 150, 12], [36, 143, 11]]) p.blob(x, y, r, r * .5, 'bloom', .04, 1, 3);
    p.blob(20, 196, 18, 8, 'leaf', .03, .85); p.blob(66, 212, 22, 7, 'leaf', .03, .85); p.stoneLamp(46, 194, 1.2);
    for (let i = 0; i < 16; i++) p.trail(p.r() * 210, 60 + p.r() * 30, .9 + p.r() * .5, 1.5, 2, 90, [[0, 0], [1, 0]], p.r() * 9);
    return p.finish({ id: 'taki', ja: '滝', kana: 'Taki', en: 'Shrine falls', season: 'autumn', hour: 9.5, note: 'A long drop beside a hillside pagoda. Each column of water starts at a different color, so the streaks never fall in step.', over: { slots: DROPS, name: 'petals', rate: 5, reach: 1, a: .9 } });
  }

  function umi() {
    const p = new Pic(23), yw = 128;
    p.sky(yw); p.disc(262, 58, 21, (x, y, d) => p.dot(x, y, 'orb', 0, 0));
    p.cloud(60, 24, 70, 4, .7); p.cloud(222, 68, 54, 3, .9); p.cloud(330, 52, 48, 3, .92); p.cloud(320, 20, 60, 3, .62); p.cloud(190, 38, 40, 2, .8);
    p.fuji(118, 40, 122, 150); p.fog(96, 128, 'sky', .96, .9, 7);
    p.ridge(x => 121 - fbm(x / 34, 2, 5) * 16 - cl((x - 280) / 110) * 16, 'far', .1, .7, 8, yw);
    p.forest(x => 124 - cl((x - 300) / 90) * 14 - cl((54 - x) / 60) * 12, 'mid', .1, .75, 9, 3.4); p.rect(0, 125, W, 3, 'mid', .12, 1);
    const sea = (x, y) => y >= yw;
    
    p.water((x, y) => y >= yw && .5 + (y - yw) / 60, 'shimmer', 3);
    p.reflect(yw, H, sea);
    for (let y = yw; y < H; y++) { const w = 7 + (y - yw) * .5; for (let x = -w; x <= w; x++) if (noise((262 + x) / 7, y / 1.2, 5) > .36 + Math.abs(x) / w * .4) p.cyc(262 + x, y, 'glint', y * .9 + noise((262 + x) / 9, y / 2, 6) * 9); }
    p.mirror(154, 62, q => q.torii(262, 154, 62));
    p.torii(262, 154, 62);
    p.ripples(236, 155, 13, 'river', .2, 4, .9); p.ripples(288, 155, 13, 'river', .2, 4, .9); for (const x of [236, 288]) p.rect(x - 3, 148, 7, 6, 'red', u => .4 - u * .3, .5);
    /* moored boat with a lamp */
    const boat = q => {
      for (let i = -17; i <= 17; i++) { const c = Math.pow(Math.abs(i) / 17, 2.6) * 5; for (let j = 0; j < 5 - Math.abs(i) * .1; j++) q.dot(150 + i, 164 - c + j, 'wood', j ? .25 : .85, .3); }
      q.rect(142, 157, 13, 6, 'wood', .2); q.roof(148, 153, 8, 4, 1, 'ground'); q.rect(164, 150, 1, 12, 'wood', .5); q.lantern(136, 156, 2, 3);
    };
    p.ripples(150, 169, 24, 'river', .08, 4, .7); p.mirror(168, 22, boat, undefined, .68); boat(p);

    /* near shore */
    const S = x => 214 - cl((112 - x) / 112) * 30 + noise(x / 10, 3, 5) * 5;
    p.rock((x, y) => x < 118 && y > S(x), 14, 10, .05, .75, 5, .6); p.blob(40, 199, 20, 6, 'leaf', .04, .85); p.blob(84, 212, 16, 5, 'leaf', .04, .8);
    p.pine(30, 198, 66, 1); p.stoneLamp(78, 209, 1.15);
    p.rock((x, y) => x > 316 && y > 214 - cl((x - 316) / 68) * 20 + noise(x / 8, 4, 5) * 5, 13, 10, .05, .75, 6, .6);
    /* branch across the upper right */
    p.limb([[392, 92], [366, 60], [350, 28], [316, 12]], 5, 1.4); p.limb([[364, 56], [340, 58], [322, 50]], 2, .7); p.limb([[378, 74], [362, 88], [346, 90]], 2, .7);
    for (const [x, y, r] of [[380, 12, 26], [352, 14, 22], [326, 10, 19], [302, 12, 14], [380, 42, 20], [356, 36, 14], [334, 53, 14], [316, 49, 10], [350, 90, 13], [374, 84, 16], [336, 30, 11]]) p.blob(x, y, r, r * .56, 'bloom', .06, 1, r > 13 ? 3 : 2);
    for (let i = 0; i < 26; i++) p.trail(170 + p.r() * 220, -5 + p.r() * 70, -1.3 - p.r() * .4, 1.2 + p.r() * .4, 2.4, 70, [[0, 0], [1, 0]], p.r() * 9);
    return p.finish({ id: 'umi', ja: '海', kana: 'Umi', en: 'Gate in the tide', season: 'spring', hour: 18, note: 'A gate standing in the sea, with Fuji behind it. The path of sunlight on the water uses only eight colors.', over: { slots: DROPS, name: 'petals', rate: 4.5, reach: 2 } });
  }

  /* 7 by 7 kana for the shop signs */
  const KANA = {
    ra: '.#####........#######......#.....#.....#...##....', '|': '...#......#......#......#......#......#......#...', me: '.....#......#...#..#....###.....##....#..#.##....', n: '##.....' + '..#...#' + '......#' + '.....#.' + '....#..' + '..##...' + '##.....',
    so: '#.....#' + '.#....#' + '.#...#.' + '.....#.' + '....#..' + '...#...' + '.##....', ba: '....#.#' + '..#..#.' + '..#.#..' + '.#..#..' + '.#...#.' + '#....#.' + '#.....#',
    o: '..#..#.' + '#####.#' + '..#....' + '..####.' + '.##...#' + '#.#...#' + '.##.##.', de: '#######' + '...##..' + '..#.#.#' + '..#....' + '..#....' + '..##...' + '...###.', nn: '...#...' + '...#...' + '..#....' + '..##...' + '.#..#..' + '.#..#.#' + '#...##.',
    sake: '#.#####' + '...#.#.' + '#.#####' + '..##.##' + '.##...#' + '#.#####' + '#.#####',
  };
  function glyph(p, k, x, y, f) { const g = KANA[k]; for (let i = 0; i < 49; i++) if (g[i] === '#') f(x + i % 7, y + (i / 7 | 0)); }

  /* Small figures, built like people and left without faces. Seated from behind:
     head, neck, shoulders, elbows out to the counter, hips on the stool, shins
     down to the floor. k hair, s skin, l c d coat from lit to shaded, p trousers,
     o shoes, w and v whites, a apron, r band, x chopsticks, n noodles */
  const DINER = {
    man: ['....kkkkkk....', '...kkkkkkkk...', '...kkkkkkkk...', '...kkkkkkkk...', '...skkkkkks...', '....kkkkkk....', '.....ssss.....', '...llccccdd...', '..lccccccccd..', '.lcccccccccdd.', '.lcdcccccdccd.', 'lccdcccccdcccd', 'lcd.lccccc.dcd', '.dd.lccccc.dd.', '....lccccd....', '....lccccd....', '....dddddd....', '...pppppppp...', '..pppppppppp..', '..pppppppppp..'],
    bun: ['.....kkkk.....', '.....kkkk.....', '....kkkkkk....', '...kkkkkkkk...', '...kkkkkkkk...', '...kkkkkkkk...', '....kkkkkk....', '.....ssss.....', '....rrrrrr....', '...lrrrrrrd...', '..lccccccccd..', '..lcdccccdcd..', '.lcd.lcccc.dcd', '.dd..lcccc..dd', '.....lcccd....', '....lccccd....', '....lccccd....', '...lcccccdd...', '..lccccccccd..', '..dccccccccd..'],
    eat: ['....kkkkkk........', '...kkkkkkkk..x....', '...kkkkkkkk...x.x.', '...kkkkkkkk...sxx.', '...skkkkkks..ssx..', '....kkkkkk..dcsn..', '.....ssss..ddc.n..', '...llccccdddc..n..', '..lccccccccd..wwww', '.lcccccccccd..bbbb', '.lcdcccccdd...bbbb', 'lccdccccccd....bb.', 'lcd.lccccc........', '.dd.lccccc........', '....lccccd........', '....lccccd........', '....dddddd........', '...pppppppp.......', '..pppppppppp......', '..pppppppppp......'],
  };
  const CHEF = ['....wwwwww.......', '...wwwwwwww......', '...rrrrrrrr......', '...ksssssskr.....', '...ssssssss......', '...ssssssss......', '....ssssss.......', '.....tttt........', '...wwwttwww......', '..wwwwwwwwwwv....', '.wwwwwwwwwwwwv...', '.wwvwwwwwwwvwwv..', 'wwv.wwwwwww.vwwss', 'wwv.aaaaaaa..vsss', '.ss.aaaaaaa......', '.sssaaaaaaa......', '..ssaaaaaaa......', '....aaaaaaa......'];
  function person(p, rows, x, y, coat) {
    const ink = { k: ['ink', 0], s: ['glow', .62], t: ['glow', .42], w: ['glow', 1], v: ['glow', .72], a: ['far', .15], r: ['small red', .6], b: ['small red', .75], x: ['wood', 1], n: ['glow', .95], p: ['mid', .06], o: ['ink', 0], i: ['far', .4], h: ['far', .1], g: ['rock', .7], y: ['glow', .78] };
    rows.forEach((l, j) => [...l].forEach((c, i) => { if (c === '.') return; const [n, t] = ink[c] || [coat[0], coat[{ l: 1, c: 2, d: 3 }[c]]]; p.dot(x + i, y + j, n, t, 0); }));
  }
  const stool = (p, x) => { p.rect(x - 5, 155, 11, 2, 'small red', (u, v) => .75 - v * .5); for (const s of [-4, 4]) p.rect(x + s, 157, 1, 7, 'ink', 0); p.rect(x - 4, 161, 9, 1, 'ink', 0); };
  function seated(p, kind, x, coat) {
    for (const s of [-6, 4]) { p.rect(x + s, 155, 3, 7, 'mid', .06); p.rect(x + s - (s < 0 ? 1 : 0), 162, 4, 2, 'ink', 0); } stool(p, x); person(p, DINER[kind], x - 7, 135, coat);
  }
  /* Steam: rises because each row up holds the next slot of its own small cycle */
  const steam = (p, x, y, h, s) => { for (let j = 0; j < h; j++) { const c = x + Math.sin(j * .55 + s) * (1 + j * .1), w = .8 + j * .09; for (let i = -Math.ceil(w); i <= w; i++) if (hash(i + s, j, 9) > .25 + j / h * .5) p.set(c + i, y - j, 152 + (Math.floor(j * .9 + i + 40) & 7)); } };

  /* The ramen counter, open to the street */
  function ramenBar(p, x0, x1) {
    const w = x1 - x0;
    p.rect(x0, 124, w, 23, 'glow', (u, v) => .37 - Math.abs(u - .5) * .2 + v * .05, .9); p.rect(x0, 124, w, 2, 'glow', .12);
    /* kitchen wall: shelf of bowls and bottles on one side, paper menus on the other */
    p.rect(x0, 134, 42, 1, 'wood', .75); for (let k = 0; k < 4; k++) { const x = x0 + 3 + k * 6; for (let j = 0; j < 3; j++) p.rect(x + (j & 1), 133 - j * 2, 5 - (j & 1) * 2, 1, 'glow', .95 - j * .1); }
    for (let k = 0; k < 4; k++) { const x = x0 + 28 + k * 3; p.rect(x, 129, 2, 5, k % 2 ? 'leaf' : 'wood', .35); p.rect(x, 128, 1, 1, 'small red', .5); }
    for (let k = 0; k < 3; k++) { const x = x1 - 22 + k * 7; p.rect(x, 126, 4, 9, 'glow', .95); for (let j = 1; j < 8; j += 2) p.dot(x + 1 + hash(k, j) * 2, 126 + j, 'ink', 0); p.dot(x + 1, 127, 'small red', .5, 0); }
    /* stock pot on the range, basket of noodles going in */
    const px = x0 + 73; p.rect(px - 7, 137, 15, 10, 'stone', (u, v) => .95 - Math.abs(u - .3) * .9 - v * .2, .3); p.rect(px - 8, 136, 17, 1, 'stone', 1); p.rect(px - 7, 135, 15, 1, 'ink', 0);
    person(p, CHEF, px - 28, 128); p.line(px - 12, 140, px - 2, 134, 'wood', .8); p.rect(px - 3, 133, 6, 3, 'glow', (u, v, i, j) => (i + j) % 2 ? .95 : .7, 0);
    /* counter: lit top, plank front, foot rail */
    p.rect(x0, 146, w, 1, 'glow', 1); p.rect(x0, 147, w, 2, 'wood', (u, v) => .95 - v * .5); p.rect(x0, 149, w, 14, 'glow', (u, v, i, j) => .26 - v * .16 - (i % 8 === 7 ? .16 : 0), .5); p.rect(x0, 163, w, 1, 'ink', 0);
    const bowl = x => { p.rect(x - 4, 142, 9, 1, 'glow', 1); p.rect(x - 4, 143, 9, 2, 'small red', .7); p.rect(x - 2, 145, 5, 1, 'small red', .4); p.rect(x - 2, 141, 5, 1, 'glow', .8); };
    steam(p, px, 133, 9, 2); bowl(x0 + 60); steam(p, x0 + 60, 140, 7, 5);
    seated(p, 'man', x0 + 13, ['far', .75, .35, .1]); seated(p, 'bun', x0 + 36, ['ground', .85, .5, .25]); stool(p, x0 + 62); seated(p, 'eat', x0 + 89, ['rock', .75, .48, .24]); steam(p, x0 + 99, 142, 5, 7);
  }

  /* Seated in profile, facing right; mirrored for the friend across the table */
  const SIDE = ['...kkkkk.......', '..kkkkkkk......', '..kkkksss......', '..kkkssss......', '..kkkssss......', '...ksssss......', '....sss........', '...lccc........', '..lccccc.......', '..lcccccc......', '..lccdcccc.....', '..lcccddccccss.', '..lccccddddcss.', '..lccccc.......', '..lccccc.......', '..dccccccc.....', '..pppppppppp...', '..ppppppppppp..', '..dppppppppppp.', '..........ppp..', '..........ppp..', '..........ppp..', '..........ppp..', '..........ppp..', '..........oooo.'];
  const MAKER = ['....iiiiii....', '...iiiiiiii...', '...ksssssskii.', '...ssssssss.i.', '...ssssssss...', '....ssssss....', '.....tttt.....', '...iiwttwii...', '..iiiiwwiiii..', '.iiiiiiiiiiii.', '.iihiiiiiihii.', '.iihwwwwwwhii.', '.ss.wwwwww.ss.', '.ss.wwwwww.ss.'];

  /* The soba house: a maker rolling dough up front, a table for two inside */
  function sobaRoom(p, x0, x1, y0) {
    const w = x1 - x0, fl = 163;
    p.rect(x0, y0, w, fl - y0, 'glow', (u, v) => .4 - Math.abs(u - .62) * .26 - v * .1, .9); p.rect(x0, fl - 2, w, 3, 'wood', .35, .4);
    p.rect(x0, 148, w, 1, 'wood', .55); for (let x = x0 + 34; x < x1; x += 7) p.rect(x, 149, 1, 12, 'glow', .16);
    /* paper menus over the table */
    for (let k = 0; k < 2; k++) { const x = x0 + 46 + k * 6; p.rect(x, y0 + 10, 4, 9, 'glow', .95); for (let j = 1; j < 8; j += 2) p.dot(x + 1 + hash(k, j, 3) * 2, y0 + 10 + j, 'ink', 0); }
    /* the maker at the board */
    person(p, MAKER, x0 + 5, 132); p.rect(x0, 146, 29, 1, 'glow', 1); p.rect(x0, 147, 29, 2, 'wood', (u, v) => .95 - v * .5); p.rect(x0, 149, 29, 14, 'glow', (u, v, i) => .26 - v * .16 - (i % 8 === 7 ? .16 : 0), .5); p.rect(x0 + 28, 146, 1, 17, 'ink', 0);
    p.rect(x0 + 6, 145, 12, 1, 'glow', .95); p.rect(x0 + 2, 144, 20, 1, 'wood', .7); for (const x of [5, 16]) p.rect(x0 + x, 143, 3, 2, 'glow', .62); for (let j = 0; j < 3; j++) p.rect(x0 + 23, 145 - j * 2, 5, 1, 'wood', .8);
    /* two friends, one tray of noodles each */
    const sit = (x, coat, flip, old) => { const rows = SIDE.map(l => (flip ? [...l].reverse().join('') : l).replace(/k/g, old ? 'g' : 'k')); p.rect(x + (flip ? 5 : 1), 157, 9, 1, 'wood', .8); for (const s of [2, 8]) p.rect(x + s + (flip ? 4 : 0), 158, 1, 5, 'ink', 0); person(p, rows, x, 138, coat); };
    sit(x0 + 30, ['ground', .85, .55, .25], false); sit(x0 + 55, ['far', .75, .4, .12], true, true);
    p.rect(x0 + 43, 152, 14, 1, 'wood', 1); p.rect(x0 + 43, 153, 14, 1, 'wood', .4); p.rect(x0 + 49, 154, 2, 9, 'ink', 0);
    for (const x of [x0 + 45, x0 + 51]) { p.rect(x, 151, 5, 1, 'small red', .5); p.rect(x + 1, 150, 3, 1, 'stone', .9); }
  }

  /* Standing in profile, beer raised; mirrored for the friend. y beer */
  const TOAST = ['...kkkkk.......', '..kkkkkkk......', '..kkkksss......', '..kkkssss......', '..kkkssss......', '...ksssss......', '....sss.....www', '...lccc....syyy', '..lccccc..cdyyy', '..lcccccccdsyyy', '..lccdccccd....', '..lccdcccd.....', '..lccccc.......', '..lccccc.......', '..lcccccd......', '..lcccccd......', '..dccccdd......', '...pppppp......', '...pppppp......', '...pppppp......', '...pppppp......', '...pppppp......', '...pppppp......', '...pppppp......', '...ppp.pp......', '...ppp.pp......', '...ppp.pp......', '...ppp.pp......', '...ppp.pp......', '...ppp.pp......', '...ppp.pp......', '...ooo.ooo.....'];
  const GRILLER = ['....kkkkkk....', '...rrrrrrrr...', '...kssssssk...', '...ssssssss...', '...ssssssss...', '....ssssss....', '.....tttt.....', '...iiwttwii...', '..iiiiwwiiii..', '.iiiiiiiiiiii.', '.iihiiiiiihiis', '.iihwwwwwwh.ss', '.ss.wwwwww....', '.ss.wwwwww....'];

  /* The standing bar: oden simmering and skewers on the coals, beer at a barrel */
  function odenBar(p, x0, x1, y0) {
    const w = x1 - x0, fl = 163;
    p.rect(x0, y0, w, fl - y0, 'glow', (u, v) => .38 - Math.abs(u - .45) * .22 - v * .04, .9);
    /* sake bottles over the pot, menus by the grill */
    p.rect(x0, 135, 17, 1, 'wood', .6);
    for (let k = 0; k < 5; k++) { const x = x0 + 1 + k * 3; p.rect(x, 130, 2, 5, k % 3 === 1 ? 'glow' : k % 2 ? 'leaf' : 'wood', k % 3 === 1 ? .9 : .32); p.rect(x, 129, 1, 1, 'ink', 0); }
    for (let k = 0; k < 2; k++) { const x = x0 + 34 + k * 6; p.rect(x, y0 + 5, 4, 9, 'glow', .95); for (let j = 1; j < 8; j += 2) p.dot(x + 1 + hash(k, j, 8) * 2, y0 + 5 + j, 'ink', 0); }
    person(p, GRILLER, x0 + 18, 133);
    p.rect(x0, 146, w, 1, 'glow', 1); p.rect(x0, 147, w, 2, 'wood', (u, v) => .95 - v * .5); p.rect(x0, 149, w, 14, 'glow', (u, v, i) => .26 - v * .16 - (i % 8 === 7 ? .16 : 0), .5); p.rect(x0, fl, w, 1, 'ink', 0);
    /* oden: egg, radish, fishcake and tofu in a steel tray of broth */
    p.rect(x0 + 1, 142, 17, 4, 'stone', (u, v) => .95 - u * .4 - v * .2, .3); p.rect(x0 + 2, 142, 15, 1, 'wood', .35);
    for (const [x, n, q] of [[2, 'glow', 1], [3, 'glow', 1], [5, 'wood', .75], [6, 'wood', .75], [8, 'snow', .9], [9, 'snow', .9], [11, 'glow', .6], [12, 'glow', .6], [14, 'glow', 1], [15, 'glow', 1]]) p.rect(x0 + x, 141, 1, 2, n, q); p.rect(x0 + 6, 138, 1, 3, 'wood', 1); p.rect(x0 + 12, 138, 1, 3, 'wood', 1);
    steam(p, x0 + 9, 139, 5, 3);
    /* skewers over the coals */
    p.rect(x0 + 26, 143, 16, 3, 'ink', 0); for (let i = 0; i < 14; i++) p.rect(x0 + 27 + i, 144, 1, 1, 'glow', hash(i, 4, 6) > .5 ? .6 : .25);
    for (let k = 0; k < 5; k++) { const x = x0 + 27 + k * 3; p.rect(x, 141, 2, 2, 'glow', k % 2 ? .02 : .16); p.rect(x, 140, 1, 1, 'wood', 1); }
    steam(p, x0 + 33, 139, 5, 11);
    /* two friends, a barrel and a plate */
    for (const x of [x0 + 47, x0 + 66]) p.rect(x - 1, fl, 9, 1, 'ink', 0);
    p.rect(x0 + 55, 151, 9, 12, 'wood', (u, v, i, j) => j === 2 || j === 9 ? .1 : .75 - Math.abs(u - .35) * .6, .3); p.rect(x0 + 53, 150, 13, 1, 'wood', 1); p.rect(x0 + 56, 149, 7, 1, 'glow', 1); p.rect(x0 + 57, 148, 5, 1, 'glow', .1);
    person(p, TOAST, x0 + 44, 131, ['rock', .8, .5, .22]); person(p, TOAST.map(l => [...l].reverse().join('')), x0 + 60, 131, ['far', .75, .42, .12]);
  }

  function yokocho() {
    const p = new Pic(37), yw = 166; p.tone('small red', 144, 'red', true); p.tone('shop banners', 160, 'far'); /* four blues for the soba house, four greens for the oden bar */ p.signs[1].dye = ['#17381a', '#28602a', '#357f34', '#4c9c48']; p.tones['soba banner'] = [160, 8]; p.tones['oden banner'] = [164, 4]; p.signs.push({ lo: 152, name: 'steam', rate: 5, sign: ['#fff4cc', '#fff0bc', '#ffe2a0', '#f8c878', '#f0b060', '#f8c878', '#ffe2a0', '#fff0bc'] });
    p.sky(130); p.disc(300, 30, 12, (x, y) => p.set(x, y, 141)); p.cloud(292, 36, 44, 3, .5); p.cloud(100, 20, 70, 4, .42); p.cloud(200, 50, 60, 3, .6);
    p.ridge(x => 72 + fbm(x / 50, 3, 2) * 26, 'far', .15, .9, 4, 130); p.forest(x => 92 + noise(x / 40, 2, 4) * 10, 'mid', .1, .7, 15, 4);
    p.pagoda(203, 98, 1.5); p.rect(176, 122, 74, 45, 'mid', (u, v) => .35 - v * .3, 1); p.rect(180, 140, 66, 26, 'wood', (u, v, i, j) => (i % 6 === 0 || j === 0 ? .5 : .22) - v * .1, .6); p.rect(178, 137, 70, 3, 'stone', .45, .5); p.rect(188, 126, 9, 7, 'glow', .6, 1); p.rect(212, 124, 7, 9, 'glow', .5, 1); p.blob(236, 134, 13, 9, 'leaf', .03, .6); p.blob(186, 136, 9, 5, 'leaf', .03, .6); p.blob(184, 100, 16, 9, 'bloom', .05, .85); p.blob(222, 101, 16, 8, 'leaf', .05, .7);
    /* row of wooden townhouses */
    const house = (x, w, top, o) => {
      const eave = top + 19;
      p.rect(x, eave - 2, w, yw - eave + 2, 'wood', (u, v, i, j) => .2 + (i % 5 === 0 ? -.14 : 0) + (hash(i, j >> 3, x) - .5) * .14, .8);
      for (let j = 0; j < 20; j++) { const g = 5 - j * .25; for (let i = -g < 0 ? Math.floor(-j * .3) : 0; i < w + j * .3; i++) p.dot(x + i, top + j, 'stone', .5 - j * .012 + (i % 4 === 0 ? -.3 : i % 4 === 1 ? .16 : 0) + (j % 5 === 4 ? -.16 : 0) - i / w * .12, .5); }
      p.rect(x - 2, top - 2, w + 4, 3, 'stone', (u, v) => .8 - v * .5); p.rect(x - 7, eave, w + 14, 2, 'ink', 0);
      /* upper lattice windows */
      const n = o.win; for (let k = 0; k < n; k++) { const a = x + 6 + k * (w - 6) / n, ww = (w - 6) / n - 6; p.rect(a, eave + 6, ww, 13, 'glow', (u, v, i) => i % 3 === 0 ? 0 : o.dark === k ? .06 : .55 + (1 - v) * .3, .6); p.rect(a - 1, eave + 5, ww + 2, 1, 'wood', .7); p.rect(a - 1, eave + 19, ww + 2, 2, 'wood', .55); }
      const e2 = eave + 26; for (let j = 0; j < 7; j++) for (let i = -4 - j; i < w + 4 + j; i++) p.dot(x + i, e2 + j, 'stone', .55 - j * .05 + (i % 4 === 0 ? -.28 : i % 4 === 1 ? .16 : 0), .5);
      p.rect(x - 11, e2 + 7, w + 22, 2, 'ink', 0);
      const g0 = e2 + 9; /* open shopfront */
      p.rect(x + 5, g0 + 1, w - 10, yw - g0 - 4, 'glow', (u, v) => .82 - Math.abs(u - .5) * .5 - v * .4, 1.4);
      for (let i = 0; i <= o.posts; i++) p.rect(x + 4 + i * (w - 11) / o.posts, g0, 3, yw - g0, 'wood', u => .5 - u * .3);
      p.rect(x, yw - 5, w, 5, 'stone', .2, 1);
    };
    house(-14, 98, 62, { win: 4, posts: 3, dark: 2 }); house(97, 80, 66, { win: 3, posts: 3, dark: 0 }); house(246, 150, 54, { win: 6, posts: 5, dark: 4 });
    const cloth = (x, y, w, h, name, t, n) => p.rect(x, y, w, h, name, (u, v, i) => i % Math.floor(w / n) === 0 ? 0 : t - v * .12 + Math.sin(i * .9) * .06, .4);
    ramenBar(p, 253, 356); p.rect(356, 124, 3, 42, 'wood', .4); cloth(251, 109, 140, 15, 'red', .55, 7);
    ['ra', '-', 'me', 'n'].forEach((k, i) => { const x = 276 + i * 20; if (k === '-') p.rect(x, 115, 8, 1, 'glow', 1); else glyph(p, k, x, 112, (a, b) => p.dot(a, b, 'glow', 1, 0)); });
    sobaRoom(p, 101, 173, 124); cloth(101, 120, 72, 12, 'soba banner', .4, 5); glyph(p, 'so', 118, 122, (a, b) => p.dot(a, b, 'glow', 1, 0)); glyph(p, 'ba', 146, 122, (a, b) => p.dot(a, b, 'glow', 1, 0));
    odenBar(p, 0, 77, 124); cloth(-8, 116, 85, 12, 'oden banner', .62, 5); ['o', 'de', 'nn'].forEach((k, i) => glyph(p, k, 13 + i * 27, 118, (a, b) => p.dot(a, b, 'glow', 1, 0)));
    /* upright signs, lit */
    const sign = (x, y, ks, red) => { const h = ks.length * 9 + 4; p.rect(x - 2, y - 2, 13, h + 3, 'ink', 0); p.rect(x - 1, y - 1, 11, h + 1, 'glow', (u, v) => .95 - v * .12, .5); ks.forEach((k, i) => glyph(p, k, x + 1, y + 1 + i * 9, (a, b) => p.dot(a, b, red, .35, 0))); };
    sign(237, 82, ['ra', '|', 'me', 'n'], 'red'); sign(84, 98, ['sake'], 'small red');
    /* power pole */
    p.rect(224, 44, 3, yw - 44, 'wood', u => .4 - u * .3); p.rect(214, 50, 23, 2, 'wood', .4); p.rect(217, 58, 17, 2, 'wood', .35); p.rect(227, 62, 5, 9, 'stone', u => .6 - u * .4);
    for (const [x0, y0, x1, y1, d] of [[215, 50, -5, 36, 13], [235, 50, 390, 40, 10], [217, 58, -5, 50, 13], [233, 58, 390, 48, 9]]) for (let i = 0; i <= 230; i++) { const f = i / 230; p.set(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + Math.sin(f * 3.14) * d, 0); }
    const L = [[2, 122], [30, 122], [57, 122], [92, 126], [178, 126], [249, 138], [370, 131]];
    L.forEach(([x, y], i) => { p.line(x, y - 11, x, y - 6, 'ink', 0); p.lantern(x, y, i === 5 ? 6 : 4, i === 5 ? 9 : 6, i * 3); });
    /* a dry pavement under the eaves with a kerb, then the wet street, which mirrors everything above it */
    p.rect(0, yw, W, 4, 'stone', (u, v, i, j) => (j === 0 ? .5 : .4) - (i % 24 === 23 ? .15 : 0), .6); p.rect(0, yw + 4, W, 2, 'stone', (u, v, i, j) => j ? .12 : .62, .5);
    const K = yw + 6;
    for (let y = K; y < H; y++) for (let x = 0; x < W; x++) p.dot(x, y, 'rock', .2 + (noise(x / 5, y / 1.6, 3) - .5) * .24, .8);
    p.water((x, y) => y >= K && fbm(x / 30, y / 7, 12) > .47 && .8, 'shimmer', 7);
    p.reflect(K, H, () => true, .72);
    const curb = p.px.slice(0, K * W); for (let i = 0; i < 22; i++) { const y = 178 + p.r() * 36; p.ripples(p.r() * W, y, 5 + (y - 170) * .16, 'shimmer', .28, i, 1.5); } p.px.set(curb);
    /* the few lamp reflections share the lanterns' range, which frees one for the splashes */
    for (let i = K * W; i < p.px.length; i++) if (p.px[i] >= 208 && p.px[i] < 216) p.px[i] -= 8;
    /* a drop lands: a spark jumps, then one bright ring runs outward and fades. Eight colors do it,
       seven resting as dark water. Rings are bigger toward us, and no two neighbors land together */
    p.signs.push({ lo: 208, name: 'rain splashes', rate: 8, base: 184, a: .85, tail: .4 });
    for (let i = 0; i < 40; i++) { const row = i % 5, cx = Math.round((Math.floor(i / 5) + .5 + (row % 2 ? .25 : -.25) + (p.r() - .5) * .4) * W / 8), cy = K + 3 + row * 8 + Math.round(p.r() * 5), r = 3.6 + (cy - K) * .1, o = Math.floor(p.r() * 8), hit = (x, y, k) => y >= K && p.set(x, y, 208 + (k + o) % 8);
      for (let y = -Math.ceil(r * .36); y <= r * .36; y++) for (let x = -Math.ceil(r); x <= r; x++) { const d = Math.hypot(x, y / .36) / r; if (d <= 1 && d > .2 && hash(cx + x, cy + y, 9) > .12) hit(cx + x, cy + y, 1 + Math.floor(d * 5.99)); }
      hit(cx, cy, 0); hit(cx, cy - 1, 0); hit(cx - 1, cy - 2, 1); hit(cx + 1, cy - 2, 1); if (r > 5.5) { hit(cx, cy - 2, 0); hit(cx - 2, cy - 3, 2); hit(cx + 2, cy - 3, 2); } }
    for (let i = 0; i < 6; i++) p.mist(330 + i * 4, 60 - i * 8, 10 + i * 3, 9, .5, i);
    for (let i = 0; i < 150; i++) p.trail(p.r() * 420, -20 + p.r() * 60, -.6, 4, 0, 50, [[0, 0], [0, 1], [0, 2], [0, 3, -1]], p.r() * 30);
    return p.finish({ id: 'yokocho', ja: '雨', kana: 'Ame', en: 'Rain on the lane', season: 'spring', hour: 22, note: 'An oden bar, a soba house and a ramen counter stay open in the rain. Steam rises from the pots and bowls, and the wet lane carries the light.', over: { quiet: 'windows', slots: [...DROPS, 168], bases: [4, 11, 112, 102, 37, 28], swap: b => b > 60 && b < 69 ? 37 : b, name: 'rain', rate: 15, reach: 4, a: .42, tail: .5, dry: (x, y) => y >= yw + 4 || y > 114 && (x < 90 || x > 91 && x < 186 || x > 238) /* the eaves keep rain off the shops and pavement, and streaks over the street would spoil the mirror */ } });
  }

  function yuki() {
    const p = new Pic(51);
    p.sky(112); p.disc(92, 34, 13, (x, y) => p.set(x, y, 141)); p.cloud(120, 42, 50, 3, .6); p.cloud(300, 24, 70, 4, .5);
    /* snowy range */
    const f = x => 34 + fbm(x / 60, 5, 12) * 60 + Math.abs(x - 250) * .1;
    for (let x = 0; x < W; x++) for (let y = Math.floor(f(x)); y < 122; y++) { const d = y - f(x), n = noise((x + d * .9) / 9, d / 26, 5) - noise((x - d * .7) / 11, d / 20, 6); if (d < 34 + noise(x / 6, 1, 3) * 24) p.dot(x, y, 'snow', .52 + n * .9 - d * .004, 1); else p.dot(x, y, 'far', .3 + d / 120 + n * .3, 1); }
    p.fog(78, 118, 'far', .9, .9);
    p.forest(x => 96 + noise(x / 50, 3, 8) * 12, 'mid', .3, .95, 20, 5); p.fog(92, 122, 'mid', .9, .7, 6); p.forest(x => 110 + noise(x / 40, 4, 8) * 8, 'mid', .02, .6, 26, 6);
    const field = x => 116 + noise(x / 44, 2, 9) * 8;
    for (let x = 0; x < W; x++) for (let y = Math.floor(field(x)); y < H; y++) p.dot(x, y, 'snow', .66 + (fbm(x / 34, y / 9, 4) - .5) * .8 - (y - 116) * .0012, 1.1);
    const cedar = (x, y, h) => { p.cedar(x, y, h, 'leaf', .0, .6); const L = Math.max(3, h / 7); for (let j = 3; j < h; j++) { const k = j / h, l = (j % L) / L, w = h * .24 * Math.pow(k, .85) * (.6 + .5 * l); if (l > .5) for (let i = -w; i < w * .35; i++) if (hash(x + i, j, 7) > .3) p.dot(x + i, y - h + j - 1, 'snow', .9 - (i + w) / w * .25, .5); } };
    for (const [x, y, h] of [[20, 134, 46], [42, 130, 38], [366, 134, 50], [346, 130, 40], [204, 126, 34], [190, 124, 26], [220, 125, 26]]) cedar(x, y, h);
    /* steep thatched farmhouses */
    const farm = (cx, by, s) => {
      const w = 34 * s, rh = 42 * s, wh = 17 * s;
      p.rect(cx - w * .72, by - wh, w * 1.44, wh, 'wood', (u, v, i) => .3 - u * .15 + (i % 4 === 0 ? -.14 : 0), .7);
      for (let j = 0; j < rh; j++) { const k = j / rh, hw = 2 + k * w; for (let i = -hw; i <= hw; i++) { const edge = Math.abs(i) > hw - 5 * s; if (edge) p.dot(cx + i, by - wh - rh + j, 'snow', i < 0 ? 1 : .55, .5); else p.dot(cx + i, by - wh - rh + j, 'wood', (Math.floor(j / (7 * s)) % 2 ? .3 : .42) - i / hw * .1 + (hash(cx + i, j >> 1, 3) - .5) * .2, .8); } }
      for (let i = -w - 5 * s; i <= w + 5 * s; i++) for (let j = 0; j < 4 * s; j++) p.dot(cx + i, by - wh + j - 1 + Math.abs(i) / w * 1.5, 'snow', .95 - j * .16, .4);
      const win = (x, y, a, b) => { p.rect(cx + x * s - 1, by - y * s - 1, a * s + 2, b * s + 2, 'ink', 0); p.rect(cx + x * s, by - y * s, a * s, b * s, 'glow', (u, v, i, j) => i % 4 === 3 || j % 5 === 4 ? .15 : .95 - v * .2, .5); };
      win(-5, 45, 10, 6); win(-10, 33, 20, 7); win(-18, 12, 13, 9); win(3, 12, 13, 9);
      for (let y = 0; y < 13 * s; y++) for (let x = -20 * s; x < 20 * s; x++) if (hash(x, y, 4) > .3 + y / (13 * s) * .7 + Math.abs(x) / (60 * s)) p.dot(cx + x - y * .3, by + y, 'glow', .8 - y / (20 * s), 1);
      p.mist(cx + 8 * s, by - wh - rh - 9 * s, 7 * s, 12 * s, .75, cx); p.mist(cx + 15 * s, by - wh - rh - 22 * s, 11 * s, 9 * s, .55, cx + 2);
    };
    farm(286, 136, .72); farm(134, 142, .82);
    /* river winding to the viewer */
    const mid = y => 214 + Math.sin((y - 118) / 17) * 26 * cl((y - 118) / 50) - (y - 130) * .45, wid = y => 2 + Math.pow(cl((y - 122) / 94), 1.35) * 62;
    p.water((x, y) => y > 124 && Math.abs(x - mid(y) + (noise(y / 5, x / 30, 3) - .5) * 6) < wid(y) && .4 + (y - 118) / 90, 'shimmer', 8);
    p.water((x, y) => y > 128 && Math.abs(x - mid(y)) < wid(y) * (.25 + fbm(x / 22, y / 5, 3) * .7) && .4 + (y - 118) / 90, 'river', 9);
    for (let y = 124; y < H; y++) for (const s of [-1, 1]) { const x = mid(y) + s * wid(y) - (noise(y / 5, (mid(y) + s * wid(y)) / 30, 3) - .5) * 6; for (let k = 0; k < 3; k++) p.dot(x + s * k, y, 'snow', k ? .15 + k * .12 : .02, .6); }
    for (const [x, y, r] of [[186, 178, 9], [210, 198, 8], [165, 206, 7], [196, 160, 5]]) { const f = Math.round(y + r * .5); p.mirror(f, Math.ceil(r * .8), q => { q.boulder(x, y, r, r * .7, .03, .5, 0); }, undefined, .56); p.ripples(x, f, r * 1.4, 'river', .12, 3, .9); p.boulder(x, y, r, r * .7, .03, .5, 0); for (let i = -r * .8; i < r * .8; i++) for (let j = 0; j < r * .45; j++) p.dot(x + i, y - r * .72 + j + Math.pow(i / r, 2) * r * .6, 'snow', .98 - j / r * .7, .5); }
    /* red footbridge */
    const by = 151, bx = mid(151), river = (x, y) => Math.abs(x - mid(y) + (noise(y / 5, x / 30, 3) - .5) * 6) < wid(y) - 1;
    const bridge = q => { for (let i = -30; i <= 30; i++) { const y = by - Math.cos(i / 30 * 1.5) * 9; for (let j = 0; j < 4; j++) q.dot(bx + i, y + j, 'red', .7 - j * .17, .3); q.dot(bx + i, y - 7, 'red', .85, 0); q.dot(bx + i, y - 8, 'snow', 1, 0); q.dot(bx + i, y - 1, 'snow', .95, 0); if ((i + 30) % 10 === 0) { q.rect(bx + i, y - 9, 2, 9, 'red', .5); q.dot(bx + i, y - 10, 'snow', 1, 0); } } };
    p.mirror(by + 1, 24, bridge, river); bridge(p);
    farm(322, 184, 1.12); cedar(379, 206, 74); cedar(252, 164, 34);
    p.torii(56, 178, 40); for (let i = -28; i < 28; i++) for (let j = 0; j < 3; j++) p.dot(56 + i, 178 - 40 * .87 - Math.pow(Math.abs(i) / 26, 2.4) * 2.8 - 4 + j, 'snow', .98 - j * .15, .3);
    for (const [x, y, s] of [[88, 190, 1.2], [30, 190, 1.2], [250, 197, 1.2]]) { p.stoneLamp(x, y, s); p.rect(x - 5 * s, y - 22 * s, 11 * s, 4, 'snow', (u, v) => 1 - v * .3); for (let k = 0; k < 40; k++) p.dot(x + (p.r() - .5) * 26, y + p.r() * 6, 'glow', .85, 1); }
    cedar(4, 212, 84); cedar(112, 168, 28);
    /* snowed-over shrubs in front */
    p.blob(66, 216, 26, 9, 'leaf', 0, .5); p.blob(62, 210, 24, 6, 'snow', .45, 1); p.blob(360, 214, 22, 6, 'snow', .4, 1);
    for (let i = 0; i < 90; i++) p.trail(p.r() * 400 - 10, -10 + p.r() * 24, -.35 + p.r() * .5, 2.2 + p.r() * .5, 1.7, 110, i % 4 ? [[0, 0]] : [[0, 0], [1, 0], [0, 1], [1, 1]], p.r() * 30);
    return p.finish({ id: 'yuki', ja: '雪', kana: 'Yuki', en: 'Snow village', season: 'winter', hour: 21, note: 'Thatched farmhouses under steady snow. No flake moves. A white spot is passed along a path of matching blues.', over: { quiet: true, slots: DROPS.concat([]), name: 'snow', rate: 5, reach: 2 } });
  }

  N.SCENES = { taki, umi, yokocho, yuki };
  const cache = {}; N.scene = id => cache[id] || (cache[id] = N.SCENES[id]());
  N.ORDER = ['taki', 'umi', 'yokocho', 'yuki'];
})(globalThis);
