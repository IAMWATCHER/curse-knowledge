// GALAXY. Coloured stars spiral in from outside the screen, form a turning
// galaxy, then its core bursts open and the page is inside.
INTROS.galaxy = (c, w, h, o) => {
  const tall = h > w;
  const cx = w / 2;
  const cy = h * 0.47;
  const R = Math.max(w, h) * (tall ? 0.47 : 0.43);
  // Lean the disc along the longer side of the screen.
  const lean = tall ? -1.08 : -0.34;
  const ca = Math.cos(lean);
  const sa = Math.sin(lean);
  const far = Math.hypot(w, h);
  const [rose, orange, yellow, green, cyan, blue, violet] = o.rainbow;
  const bands = [yellow, orange, rose, violet, blue, cyan, green];
  const groups = bands.map(() => []);
  const count = Math.round(clamp((w * h) / 1500000) * 1200 + 1500);
  for (let i = 0; i < count; i++) {
    const r = Math.pow(Math.random(), 0.72);
    const arm = i % 3;
    const spread = (Math.random() + Math.random() - 1) * (1.25 - r * 0.6);
    groups[Math.floor(clamp(r + rnd(-0.09, 0.09)) * 6.99)].push({
      r: r * R,
      a: (arm * TAU) / 3 + r * 4.6 + spread,
      z: rnd(-1, 1) * R * 0.055 * (1.2 - r),
      in: 1.6 + Math.random() * 1.6,
      out: rnd(0.75, 1.35),
    });
  }
  const dots = Array.from({ length: 70 }, () => [Math.random() * w, Math.random() * h, rnd(0.8, 2), Math.random() * 6]);

  const place = (p, s, out) => {
    const gather = easeOut(seg(s, 0, 1.05));
    const burst = easeIn(seg(s, 2.05, 2.95));
    const r = p.r * lerp(p.in + 0.6, 1, gather) + burst * far * 1.25 * p.out;
    const a = p.a - (1 - gather) * 2.6 + s * 1.75 + burst * 0.5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * lerp(0.46, 1, burst) + p.z;
    out[0] = cx + x * ca - y * sa;
    out[1] = cy + x * sa + y * ca;
  };
  const now = [0, 0];
  const was = [0, 0];

  return (s) => {
    cover(c, w, h, o, 1);
    c.fillStyle = o.ink;
    for (const d of dots) {
      c.globalAlpha = (0.25 + 0.25 * Math.sin(s * 5 + d[3])) * (1 - seg(s, 2, 2.4));
      c.fillRect(d[0], d[1], d[2], d[2]);
    }
    c.globalAlpha = 1;

    const swell = 0.6 + 0.4 * easeOut(seg(s, 0.3, 1.2)) + 0.55 * easeIn(seg(s, 1.7, 2.15));
    const cr = R * 0.36 * swell * seg(s, 0.1, 0.8);
    if (cr > 1) {
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, cr);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.22, yellow);
      g.addColorStop(0.5, orange + 'aa');
      g.addColorStop(0.78, rose + '44');
      g.addColorStop(1, rose + '00');
      c.fillStyle = g;
      c.beginPath();
      c.arc(cx, cy, cr, 0, TAU);
      c.fill();
    }

    c.lineCap = 'round';
    // Softer while the stars are moving fastest.
    const calm = o.mode === 'dark' ? 1 : (o.mode === 'light' ? 0.86 : 0.72) * lerp(0.45, 1, seg(s, 0.2, 1)) * lerp(1, 0.3, seg(s, 1.95, 2.35));
    c.globalAlpha = calm;
    const lag = s > 2.05 ? 0.05 : 0.028;
    const strokeAll = (widen) => {
      groups.forEach((list, i) => {
        if (!widen) c.strokeStyle = bands[i];
        c.lineWidth = (i < 2 ? 2.6 : 2.2) + widen;
        c.beginPath();
        for (const p of list) {
          place(p, s, now);
          place(p, Math.max(0, s - lag), was);
          c.moveTo(was[0], was[1]);
          c.lineTo(now[0], now[1] + 0.01);
        }
        c.stroke();
      });
    };
    if (o.mode === 'color') {
      c.strokeStyle = 'rgb(0 0 0 / .4)';
      strokeAll(1.2);
    }
    strokeAll(0);
    c.globalAlpha = 1;

    const open = easeIn(seg(s, 2.1, 2.92)) * far * 0.62;
    if (open > 0) {
      cutHole(c, cx, cy, open);
      o.rainbow.forEach((col, i) => {
        c.strokeStyle = col;
        c.lineWidth = 5;
        c.beginPath();
        c.arc(cx, cy, open + 3 + i * 5, 0, TAU);
        c.stroke();
      });
    }
  };
};
