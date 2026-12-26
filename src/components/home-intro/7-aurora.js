// AURORA. Curtains of coloured light rise behind dark hills, sway, then part
// down the middle like stage curtains and uncover the page.
INTROS.aurora = (c, w, h, o) => {
  const cx = w / 2;
  const step = w < 640 ? 5 : 9;
  const [rose, orange, yellow, green, cyan, blue, violet] = o.rainbow;
  const light = o.mode === 'light';

  // One thin vertical gradient per colour, stretched to draw each ray.
  const ray = (col) => {
    const k = document.createElement('canvas');
    k.width = 1;
    k.height = 160;
    const x = k.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 160);
    const core = mix(col, light ? '#000000' : '#ffffff', light ? 0.08 : 0.35);
    g.addColorStop(0, col + '00');
    g.addColorStop(0.4, col + (light ? '66' : '4d'));
    g.addColorStop(0.84, col + 'e6');
    g.addColorStop(0.95, core + 'ff');
    g.addColorStop(1, core + '00');
    x.fillStyle = g;
    x.fillRect(0, 0, 1, 160);
    return k;
  };
  const curtains = [violet, blue, cyan, green, yellow, rose].map((col, i) => ({
    ray: ray(col),
    y: 0.32 + i * 0.105,
    len: h * rnd(0.34, 0.46),
    amp: h * rnd(0.03, 0.055),
    f: (rnd(1.1, 1.9) * TAU) / Math.max(w, 700),
    p: rnd(0, TAU),
    at: i * 0.08,
  }));
  const stars = Array.from({ length: 80 }, () => [Math.random() * w, Math.random() * h * 0.7, rnd(0.8, 2.1), rnd(0, TAU)]);

  // Two ranges of hills, the nearer one lined with pines.
  const range = (base, rise, seed) => {
    const pts = [];
    for (let x = -20; x <= w + 20; x += 8) {
      pts.push([x, h * base - (Math.sin(x * 0.006 + seed) + 0.5 * Math.sin(x * 0.017 + seed * 2)) * h * rise]);
    }
    return pts;
  };
  const back = range(0.87, 0.028, rnd(0, 6));
  const front = range(0.94, 0.02, rnd(0, 6));
  const pines = front.filter((_, i) => i % 3 === 1).map((p) => [p[0] + rnd(-6, 6), p[1] + 4, rnd(0.028, 0.062) * h]);
  const far = light ? '#1f3a56' : o.mode === 'color' ? '#3a0000' : '#06161c';
  const near = light ? '#0b1a2b' : '#000000';

  const edgeAt = (y, s, k) => cx + Math.sin(y * 0.011 + s * 3.2) * 16 * k;

  return (s) => {
    const part = easeIn(seg(s, 2.05, 2.95));
    const open = part * (cx + 70);
    const wave = seg(s, 2.0, 2.4);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * open, 0);
      c.beginPath();
      c.moveTo(side < 0 ? -30 : w + 30, -10);
      for (let y = -10; y <= h + 20; y += 20) c.lineTo(edgeAt(y, s, wave) - side * 0.5, y);
      c.lineTo(side < 0 ? -30 : w + 30, h + 20);
      c.closePath();
      c.clip();
      c.fillStyle = o.bg;
      c.fillRect(-30, -10, w + 60, h + 30);
      c.fillStyle = o.ink;
      for (const d of stars) {
        c.globalAlpha = (0.35 + 0.2 * Math.sin(s * 2 + d[3])) * seg(s, 0, 0.4);
        c.fillRect(d[0], d[1], d[2], d[2]);
      }

      c.globalCompositeOperation = o.mode === 'dark' ? 'screen' : light ? 'multiply' : 'source-over';
      const from = side < 0 ? 0 : Math.floor((cx - 40) / step) * step;
      const to = side < 0 ? cx + 40 : w + step;
      for (const q of curtains) {
        const up = easeOut(seg(s, q.at, 0.85 + q.at));
        if (up <= 0) continue;
        for (let x = from; x < to; x += step) {
          const y =
            q.y * h + Math.sin(x * q.f + s * 1.5 + q.p) * q.amp + Math.sin(x * q.f * 2.3 - s * 1.1 + q.p) * q.amp * 0.5 + (1 - up) * h * 0.8;
          const len = q.len * up * (0.78 + 0.22 * Math.sin(x * 0.021 + s * 1.2 + q.p));
          c.globalAlpha = (0.58 + 0.2 * Math.sin(x * 0.09 + q.p + s * 1.4) + 0.2 * Math.sin(x * 0.037 - s * 0.9 + q.p)) * up * 0.92;
          c.drawImage(q.ray, x, y - len, step + 0.6, len);
        }
      }
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;

      const land = (pts, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(-20, h + 10);
        for (const p of pts) c.lineTo(p[0], p[1]);
        c.lineTo(w + 20, h + 10);
        c.closePath();
        c.fill();
      };
      land(back, far);
      land(front, near);
      c.beginPath();
      for (const [x, y, t] of pines) {
        for (let i = 0; i < 3; i++) {
          const top = y - t + i * t * 0.24;
          const half = t * (0.13 + i * 0.075);
          c.moveTo(x, top);
          c.lineTo(x + half, top + t * 0.42);
          c.lineTo(x - half, top + t * 0.42);
          c.closePath();
        }
      }
      c.fill();
      c.restore();

      if (open > 0) {
        [green, cyan, violet, rose].forEach((col, i) => {
          c.strokeStyle = col;
          c.lineWidth = 4;
          c.beginPath();
          for (let y = -10; y <= h + 20; y += 20) c.lineTo(edgeAt(y, s, wave) + side * (open + 2 + i * 4), y);
          c.stroke();
        });
      }
    }
  };
};
