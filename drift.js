/* "Motion Without Movement" (Freeman, Adelson and Heeger, 1991), run on our own
   painted portrait of Einstein. Two filtered copies of a still picture, a quarter wave apart, are
   mixed in rotation. The ripples travel, so the eye says the picture does too. */
{
const N = Nagare, [W, H] = N.PORTRAIT, $ = id => document.getElementById(id);
const link = $('einstein'), card = $('card'), ctx = $('drift').getContext('2d'), img = ctx.createImageData(W, H);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let even, odd, raf = 0, timer = 0;

/* The paper's rightward filter pair: G2a and H2a, 9 taps, 0.67 apart */
function prepare() {
  const grey = N.portrait();
  const taps = f => Array.from({ length: 9 }, (_, i) => f((i - 4) * .67)), gauss = taps(t => Math.exp(-t * t));
  const G = taps(t => .9213 * (2 * t * t - 1) * Math.exp(-t * t)), Q = taps(t => .978 * (t ** 3 - 2.254 * t) * Math.exp(-t * t));
  const mean = G.reduce((a, b) => a + b) / 9; for (let i = 0; i < 9; i++) G[i] -= mean; /* flat areas stay flat */
  const run = (src, k, dx, dy) => { const out = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = 0; i < 9; i++) v += k[i] * src[N.cl(y - (i - 4) * dy, 0, H - 1) * W + N.cl(x - (i - 4) * dx, 0, W - 1)]; out[y * W + x] = v; } return out; };
  const soft = run(grey, gauss, 0, 1); even = run(soft, G, 1, 0); odd = run(soft, Q, 1, 0);
  /* The picture before filtering, in 12 dithered greys */
  const c = $('portrait').getContext('2d'), o = c.createImageData(W, H), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let i = 0; i < W * H; i++) { const x = i % W, y = i / W | 0, v = Math.floor(grey[i] / 255 * 11 + (B[(y & 3) * 4 + (x & 3)] + .5) / 16) / 11 * 255; o.data.set([v, v, v, 255], i * 4); }
  c.putImageData(o, 0, 0);
}
function draw(t) {
  if (!even) prepare(); const c = Math.cos(t), s = Math.sin(t), d = img.data;
  for (let i = 0; i < W * H; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 128 + (c * even[i] + s * odd[i]) * .62; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
}
function loop(now) { draw(now / 1000 * 7); raf = still ? 0 : requestAnimationFrame(loop); }
function show() {
  clearTimeout(timer); if (!card.hidden) return; card.hidden = false; place(); raf = requestAnimationFrame(loop);
}
function place() {
  const r = link.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
  card.style.left = N.cl(r.left + r.width / 2 - w / 2, 16, innerWidth - w - 16) + 'px';
  card.style.top = (r.top > h + 12 ? r.top - h - 6 : r.bottom + 6) + 'px';
}
const hide = () => { clearTimeout(timer); cancelAnimationFrame(raf); card.hidden = true; };
const later = () => { clearTimeout(timer); timer = setTimeout(hide, 250); };
for (const e of [link, card]) { e.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') show(); }); e.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') later(); }); e.addEventListener('focusin', show); e.addEventListener('focusout', later); }
/* On touch the first tap opens the picture. The link inside goes to the paper */
let touch = false; link.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; });
link.addEventListener('click', e => { if (touch) { e.preventDefault(); show(); } });
addEventListener('pointerdown', e => { if (!card.hidden && !card.contains(e.target) && e.target !== link) hide(); });
addEventListener('keydown', e => { if (e.key === 'Escape') hide(); }); addEventListener('scroll', () => { if (card.hidden) return; const r = link.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) hide(); else place(); }, { passive: true });
N._drift = { draw, get pair() { return [even, odd]; } };
}
