// Shared helpers for the homepage intros. These files are joined together and
// placed inside the page by HomeIntro.astro, so they share one scope.
//
// Every intro is a function (c, w, h, o) that prepares its shapes once and
// returns draw(s), called each frame with s = seconds since the start (0 to 3).
//   c  canvas context, already scaled to CSS pixels and cleared each frame
//   o  theme: mode, bg, ink, edge, col (six colours), rainbow (seven)
// Anything left transparent shows the real page. By s = 3 nothing may remain.
//
// FLASH SAFETY. A quarter of the screen must not change brightness back and
// forth more than three times in a second (WCAG 2.3.1); it can trigger
// seizures. That is why fast, large shapes here are kept soft. Re-check it if
// you raise speeds, opacities or contrast.

const TAU = Math.PI * 2;
const INTROS = {};
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (s, a, b) => clamp((s - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const easeIn = (x) => x * x * x;
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const easeBoth = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const pop = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
const rnd = (a, b) => a + Math.random() * (b - a);
const FONT = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';

const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, k) => {
  const x = rgbOf(a);
  const y = rgbOf(b);
  return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join('');
};
const lum = (hex) => {
  const [r, g, b] = rgbOf(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
// The same hue at a chosen brightness.
const atLum = (hex, target) => {
  const to = lum(hex) > target ? '#000000' : '#ffffff';
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 12; i++) {
    const m = (lo + hi) / 2;
    const v = lum(mix(hex, to, m));
    if (to === '#000000' ? v > target : v < target) lo = m;
    else hi = m;
  }
  return mix(hex, to, lo);
};
const cover = (c, w, h, o, alpha) => {
  if (alpha <= 0) return;
  c.globalAlpha = alpha;
  c.fillStyle = o.bg;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;
};
// Cuts a round window through everything drawn so far.
const cutHole = (c, x, y, r) => {
  if (r <= 0) return;
  c.globalCompositeOperation = 'destination-out';
  c.globalAlpha = 1;
  c.fillStyle = '#000000';
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.globalCompositeOperation = 'source-over';
};
const poly = (c, pts) => {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.closePath();
};
