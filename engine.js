/* Nagare engine: an 8-bit indexed picture plus a 256-slot palette.
   The pixels are painted once and never change. Only the palette moves. */
(function (G) {
  const W = 384, H = 216;

  /* Palette layout shared by every built-in scene: name -> [first slot, count] */
  const SLOT = {
    ink: [0, 1], sky: [1, 24], far: [25, 8], mid: [33, 12], rock: [45, 16],
    leaf: [61, 16], bloom: [77, 16], red: [93, 8], wood: [101, 8], stone: [109, 8],
    snow: [117, 8], ground: [125, 8], glow: [133, 8], orb: [141, 3],
    fall: [144, 16], river: [160, 16], shimmer: [176, 16],
    mist: [192, 8], flame: [200, 8], glint: [208, 8],
  };
  const STATIC_END = 144;

  /* Steps per second for the moving ranges */
  const RATE = { fall: 13, river: 6, shimmer: 4, mist: 1.6, flame: 3.2, glint: 4.5 };

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
  const lum = c => (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255;
  const grad = (stops, t) => {
    const p = Math.min(.9999, Math.max(0, t)) * (stops.length - 1), i = p | 0;
    return mix(stops[i], stops[i + 1], p - i);
  };
  const S = s => s.split(' ').map(hex);

  /* Object colours in plain daylight, dark to light */
  const ALBEDO = {
    rock: S('#17161f #38353f #655f62 #978d7e #cdc1a2'),
    leaf: S('#0b1f1e #17423a #357040 #7da548 #d9dc7c'),
    red: S('#3d0c14 #8f1d1a #d93a22 #ff8052'),
    wood: S('#170e0d #40241a #7a4b2e #c08d58'),
    stone: S('#1a1f2d #414a5e #7d8696 #c9cccb'),
    snow: S('#5a6f9a #9db2d3 #dbe6f3 #ffffff'),
    ground: S('#191e17 #45472b #837846 #c8b674'),
  };
  const SEASONS = {
    spring: { ja: '春', en: 'Spring', bloom: S('#4c1f3d #a1466f #e88bab #ffc3d3 #fff2f2') },
    summer: { ja: '夏', en: 'Summer', bloom: S('#0f2d22 #246036 #58973e #a5c956 #e8f09c') },
    autumn: { ja: '秋', en: 'Autumn', bloom: S('#400d18 #931e1c #d8451f #f78b2c #ffd76e') },
    winter: { ja: '冬', en: 'Winter', bloom: S('#33415c #6d82a3 #a9bcd3 #dfe8f1 #ffffff'),
      leaf: S('#0f2230 #1f4148 #51757a #b4c8cc #ffffff') },
  };

  /* A theme is the light falling on those colours, plus sky, water and glow */
  const THEMES = {
    dawn: { ja: '曙', en: 'Dawn', ui: ['#40284c', '#ffeadd', '#ffa58c'],
      sky: S('#4a4a86 #8a6aa0 #d98aa0 #ffb99a #ffe3b8'), far: S('#7a6596 #c48fa4 #f2b8a8'), mid: S('#33304f #594a70 #96708a'),
      water: S('#3a3a68 #7a6a9c #e0a0ac #fff0e0'), mist: S('#c795a8 #ffdcc8'), glow: S('#8a3a2c #ff9d4c #fff0b8'), orb: '#fff3cf',
      light: [1, .82, .84], shade: '#34265a', k: .5, drop: '#fff0ea' },
    noon: { ja: '昼', en: 'Noon', ui: ['#fffcf0', '#17334c', '#cf3018'],
      sky: S('#2a72b8 #4c9ad0 #86c4e0 #c4e6e8 #f2f7e4'), far: S('#6a9cc0 #94bfd2 #c6dfe0'), mid: S('#1c4a56 #35706a #74a588'),
      water: S('#175a7c #2f8fa8 #84cdd2 #ffffff'), mist: S('#a9d3d8 #f4fbf6'), glow: S('#a8542a #f2b04a #fff6c4'), orb: '#fffbe0',
      light: [1.02, 1.01, .97], shade: '#0c2448', k: .3, drop: '#ffffff' },
    dusk: { ja: '夕', en: 'Dusk', ui: ['#571c36', '#ffe8d2', '#ffb45e'],
      sky: S('#2c2358 #6c2f6c #c2455e #f57c46 #ffd06a'), far: S('#5a2c5e #96405e #de7050'), mid: S('#2a1838 #4c2446 #863c50'),
      water: S('#351f50 #7c3460 #ee7c50 #ffe8a8'), mist: S('#a84c60 #ffb27c'), glow: S('#8a2818 #ff8c30 #fff0a0'), orb: '#fff0a8',
      light: [1.04, .7, .56], shade: '#34124a', k: .55, drop: '#ffe0c0' },
    night: { ja: '夜', en: 'Night', ui: ['#0c1836', '#dfe9ff', '#ff7d64'],
      sky: S('#050a22 #0a1638 #142a58 #234476 #41689a'), far: S('#14274e #203c68 #365a86'), mid: S('#060f24 #0d1d3a #1b3658'),
      water: S('#07152f #17396a #4a80b4 #dcf0ff'), mist: S('#23456f #6f9cc0'), glow: S('#7a2c14 #ffa03c #fff3b0'), orb: '#f6f6e0',
      light: [.36, .48, .74], shade: '#060c2a', k: .6, drop: '#cfe2ff' },
    ai: { ja: '藍', en: 'Indigo print', ui: ['#123a66', '#f1efe2', '#ffd9a8'], map: S('#0a1c3c #14406e #2f74a6 #86b8c8 #e4e2cc #f8f4e4'),
      sky: S('#1a4a7c #5a96b8 #bcd4cc #ece6d0 #f4ecd8'), far: S('#5a90b0 #86b0c0 #b8d0cc'), mid: S('#12305a #1f5484 #4a86ac'),
      water: S('#133a6c #2f70a4 #9cc4cc #faf6e6'), mist: S('#a4c4c8 #ece8d4'), glow: S('#2f6090 #d8d4bc #fffbe8'), orb: '#f8f2dc', drop: '#fbf8ea' },
    sumi: { ja: '墨', en: 'Ink wash', ui: ['#f0ece0', '#1d1c1a', '#bb2d1b'], map: S('#121212 #35332f #6c6962 #aaa598 #dcd7c8 #f6f2e6'), red: true,
      sky: S('#b0aa9c #d2ccbe #e8e2d4 #f2eee2 #f6f2e6'), far: S('#a8a396 #bfb9ac #d6d0c2'), mid: S('#4a4742 #78746a #a8a295'),
      water: S('#55524c #8e897e #d4cebf #fffcf2'), mist: S('#cdc7b9 #f4f0e4'), glow: S('#6c2018 #d04a30 #fff6e4'), orb: '#c8371f', drop: '#ffffff' },
    matcha: { ja: '抹茶', en: 'Matcha', ui: ['#1d3212', '#e6f2b4', '#bcd954'], map: S('#14260e #2c4c1a #55782a #8fae3c #c4d668 #ecf4b0'),
      sky: S('#55782a #8fae3c #b4ca58 #d2e080 #ecf4b0'), far: S('#6c8c30 #8fae3c #aac250'), mid: S('#20380f #2c4c1a #55782a'),
      water: S('#2c4c1a #55782a #b4ca58 #f4fac4'), mist: S('#8fae3c #dcea94'), glow: S('#55782a #c4d668 #fbffd8'), orb: '#f6fcc8', drop: '#f4fac4' },
    mono: { ja: '白黒', en: 'Grayscale', ui: ['#e9e9e9', '#141414', '#505050'], map: S('#060606 #2a2a2a #5c5c5c #989898 #cfcfcf #fafafa'),
      sky: S('#7c7c7c #9c9c9c #b8b8b8 #d2d2d2 #e6e6e6'), far: S('#8a8a8a #a2a2a2 #bababa'), mid: S('#262626 #484848 #6e6e6e'),
      water: S('#262626 #626262 #b4b4b4 #ffffff'), mist: S('#a8a8a8 #ececec'), glow: S('#505050 #c4c4c4 #ffffff'), orb: '#ffffff', drop: '#ffffff' },
  };
  /* Hour of day -> theme, blended between neighbours */
  const HOURS = [[0, 'night'], [4.5, 'night'], [6.5, 'dawn'], [9.5, 'noon'], [15, 'noon'], [18, 'dusk'], [20.5, 'night'], [24, 'night']];

  /* How bright each step of a moving range is, 0 to 1 */
  const PATTERN = {
    fall: [1, .86, .62, .38, .2, .3, .56, .9, 1, .72, .46, .24, .12, .28, .6, .84],
    river: [.3, .36, .46, .66, .92, .62, .42, .3, .22, .26, .36, .5, .74, .5, .34, .28],
    shimmer: [.08, .1, .16, .26, .42, .3, .18, .1, .06, .08, .14, .22, .34, .22, .14, .08],
    mist: [.1, .3, .6, .9, 1, .8, .5, .2],
    flame: [.62, .7, .85, 1, .9, .72, .8, .66],
    glint: [.05, .2, .55, 1, .7, .3, .1, 0],
  };

  /* Build the 256 resting colours for one theme and season */
  function basePalette(themeId, seasonId, overlays) {
    const T = THEMES[themeId], Z = SEASONS[seasonId], out = new Float32Array(768);
    const put = (i, c) => { for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.min(255, Math.max(0, c[k])); };
    const get = i => [out[i * 3], out[i * 3 + 1], out[i * 3 + 2]];
    const lit = (c, name) => {
      if (T.map && !(T.red && name === 'red')) return grad(T.map, lum(c) * .98);
      if (T.map) return c;
      const s = hex(T.shade), l = lum(c);
      const g = name === 'snow' && themeId === 'night' ? 1.3 : name === 'red' && themeId === 'night' ? 1.35 : 1;
      return c.map((v, i) => v * T.light[i] * (g > 1 && i < 2 ? g : 1) + s[i] * (1 - l) * T.k);
    };
    const run = (name, f) => { const [lo, n] = SLOT[name]; for (let i = 0; i < n; i++) put(lo + i, f(n > 1 ? i / (n - 1) : 0, i)); };
    put(0, T.map ? T.map[0] : lit([10, 8, 16]));
    /* Lamplight carries the red of an ink wash too, unless the scene asks for quiet
       lamps, or for quiet windows only, which leaves the lanterns red */
    const hush = T.red && ((overlays || []).find(o => o.quiet) || {}).quiet, pale = S('#4a4742 #aaa598 #f6f2e6');
    const lamp = hush && hush !== 'windows' ? pale : T.glow;
    for (const k of ['sky', 'far', 'mid']) run(k, t => grad(T[k], t)); run('glow', t => grad(hush ? pale : lamp, t));
    for (const k in ALBEDO) { const a = k === 'leaf' && Z.leaf || ALBEDO[k]; run(k, t => lit(grad(a, t), k)); }
    run('bloom', t => lit(grad(Z.bloom, t)));
    const orb = hex(T.orb);
    run('orb', (t, i) => mix(orb, T.sky[3], .1 - i * .05));
    for (const k of ['fall', 'river', 'shimmer']) run(k, (t, i) => grad(T.water, PATTERN[k][i]));
    run('mist', (t, i) => grad(T.mist, PATTERN.mist[i]));
    run('flame', (t, i) => grad(lamp, PATTERN.flame[i]));
    run('glint', (t, i) => mix(T.water[0], grad(lamp, .62 + PATTERN.glint[i] * .38), PATTERN.glint[i] * .9 + .06));
    const drop = hex(T.drop);
    /* Signs bring their own eight colours. They glow, so the hour barely dims them */
    const sign = h => { const c = hex(h); return T.map ? grad(T.map, .08 + lum(c) * .9) : themeId === 'noon' ? mix(c, [205, 222, 226], .16) : themeId === 'dawn' ? mix(c, [255, 190, 180], .1) : c; };
    /* Ink wash is black with one red, like a painter's seal. A scene picks what earns it:
       "seal" lists sign colours, and a "like" range copies a ramp everywhere else */
    const seal = t => grad(ALBEDO.red, t);
    /* Drops copy the paint under them, so they come after the signs they may cross */
    const still = o => o.like || o.sign ? 0 : 1;
    for (const o of [...overlays || []].sort((a, b) => still(a) - still(b))) if (o.wave) { const [lo, n] = SLOT[o.like]; o.wave.forEach((t, i) => put(o.lo + i, get(lo + Math.round(t * (n - 1))))); } /* a moving highlight in a ramp's own colours */
    else if (o.like) { const [lo, n] = SLOT[o.like]; for (let i = 0; i < 8; i++) put(o.lo + i, T.red ? o.ink ? grad(T.map, lum(grad(ALBEDO[o.like], i / 7))) : seal(.1 + i / 7 * .85) : get(lo + Math.round(i / 7 * (n - 1)))); }
    else if (o.sign) o.sign.forEach((h, i) => put(o.lo + i, T.red && o.seal && o.seal.includes(i) ? seal(.3 + lum(hex(h)) * .75) : o.day ? lit(hex(h)) : sign(h))); /* day: takes the light of the hour, like paint */
    else for (let i = 0; i < 8; i++) {
      const b = get(o.base), d = o.ink ? get(o.ink) : drop;
      put(o.lo + i, i === 0 ? mix(b, d, o.a) : i === 7 && o.tail ? mix(b, d, o.a * o.tail) : b);
    }
    return out;
  }
  function paletteAt(hour, season, overlays) {
    let i = 0; while (i < HOURS.length - 2 && hour >= HOURS[i + 1][0]) i++;
    const [h0, a] = HOURS[i], [h1, b] = HOURS[i + 1], t = (hour - h0) / (h1 - h0);
    const A = basePalette(a, season, overlays); if (a === b) return { base: A, theme: a, from: a, to: a, t: 0 };
    const B = basePalette(b, season, overlays);
    for (let j = 0; j < 768; j++) A[j] += (B[j] - A[j]) * t;
    return { base: A, theme: t < .5 ? a : b, from: a, to: b, t };
  }

  /* Turn resting colours into this instant's colours. Each range rotates by
     rate * time; "blend" crossfades between steps instead of snapping. */
  function cycle(base, cycles, time, blend, out) {
    out.set(base);
    for (const c of cycles) {
      if (!c.rate || c.n < 2) continue;
      let p = time * c.rate % c.n; if (p < 0) p += c.n;
      if (c.rev) p = (c.n - p) % c.n;
      const s = Math.floor(p), f = blend ? p - s : 0;
      for (let i = 0; i < c.n; i++) {
        const a = (c.lo + (i - s + 2 * c.n) % c.n) * 3, b = (c.lo + (i - s - 1 + 2 * c.n) % c.n) * 3, o = (c.lo + i) * 3;
        for (let k = 0; k < 3; k++) out[o + k] = base[a + k] + (base[b + k] - base[a + k]) * f;
      }
    }
    return out;
  }
  function sceneCycles(scene) {
    const used = new Uint8Array(256); for (const v of scene.px) used[v] = 1;
    const list = [];
    for (const k in RATE) {
      const [lo, n] = SLOT[k]; if (scene.overlays.some(o => o.lo >= lo && o.lo < lo + n)) continue;
      let any = false; for (let i = lo; i < lo + n; i++) any = any || used[i];
      if (any) list.push({ name: k, lo, n, rate: RATE[k] * (scene.rates && scene.rates[k] || 1) });
    }
    scene.overlays.forEach((o, i) => list.push(o.like ? { name: o.name, lo: o.lo, n: 8, rate: o.rate || 0, like: o.like, ink: o.ink, ...(o.wave ? { wave: o.wave } : {}) } : o.sign ? { name: o.name, lo: o.lo, n: 8, rate: o.rate, sign: o.sign, day: o.day, seal: o.seal, quiet: o.quiet } : { name: o.name + ' ' + (i + 1), lo: o.lo, n: 8, rate: o.rate, quiet: o.quiet }));
    return list;
  }
  /* Draw indexes through the palette into an ImageData */
  function blit(px, pal, img, lut) {
    lut = lut || new Uint32Array(256);
    for (let i = 0; i < 256; i++) lut[i] = 0xff000000 | (pal[i * 3 + 2] << 16) | (pal[i * 3 + 1] << 8) | pal[i * 3];
    const d = new Uint32Array(img.data.buffer, img.data.byteOffset, px.length);
    for (let i = 0; i < px.length; i++) d[i] = lut[px[i]];
  }
  G.Nagare = { W, H, SLOT, STATIC_END, THEMES, SEASONS, RATE, basePalette, paletteAt, cycle, sceneCycles, blit, hex, mix, grad };
})(globalThis);
