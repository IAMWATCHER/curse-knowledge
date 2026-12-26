// KNOWLEDGE TREE. Six coloured strands rise as one trunk, split into six
// branches (one per category), leaf out, then the wind takes the leaves.
INTROS.tree = (c, w, h, o) => {
  const cx = w / 2;
  const fork = h * 0.67;
  const g = Math.max(4, Math.min(w * 0.016, 11));
  const angles = [-1.3, -0.82, -0.28, 0.28, 0.82, 1.3];
  const DEPTH = 5;
  const segs = [];
  const leaves = [];

  const grow = (b, x, y, a, len, d, t) => {
    const x2 = x + Math.sin(a) * len;
    const y2 = y - Math.cos(a) * len;
    const bend = rnd(-0.22, 0.22) * len;
    segs.push({
      b,
      d,
      t,
      p: [x, y, (x + x2) / 2 + Math.cos(a) * bend, (y + y2) / 2 + Math.sin(a) * bend, x2, y2],
    });
    if (d >= 3) {
      for (let i = 0; i < (d === DEPTH ? 2 : 1); i++) {
        leaves.push({
          b,
          x: x2 + rnd(-6, 6),
          y: y2 + rnd(-6, 6),
          size: rnd(4.5, 8.5) * (w < 640 ? 1 : 1.35),
          at: t + 0.12 + rnd(0, 0.3),
          turn: rnd(0, TAU),
          go: 2.02 + clamp(x2 / w) * 0.22 + rnd(0, 0.16),
          k: rnd(0.7, 1.4),
        });
      }
    }
    if (d === DEPTH) return;
    const spread = rnd(0.24, 0.42);
    // Outer branches curl gently upwards instead of off the screen.
    const lift = -a * 0.13;
    grow(b, x2, y2, a - spread + lift, len * rnd(0.72, 0.84), d + 1, t + 0.19);
    grow(b, x2, y2, a + spread + lift, len * rnd(0.72, 0.84), d + 1, t + 0.19);
  };
  angles.forEach((a, b) => {
    const side = Math.min(w * 0.128, h * 0.2);
    const up = h * 0.15;
    grow(b, cx + (b - 2.5) * g * 0.62, fork, a, lerp(up, side, Math.abs(Math.sin(a))), 0, 0.36 + Math.abs(b - 2.5) * 0.03);
  });

  // One leaf shape per category, drawn around 0,0.
  const shapes = [
    () => c.arc(0, 0, 1, 0, TAU),
    () => (c.moveTo(0, -1.2), c.lineTo(1.1, 0.8), c.lineTo(-1.1, 0.8), c.closePath()),
    () => c.rect(-0.9, -0.9, 1.8, 1.8),
    () => (c.moveTo(0, 1.1), c.bezierCurveTo(-2.2, -0.4, -0.8, -1.6, 0, -0.5), c.bezierCurveTo(0.8, -1.6, 2.2, -0.4, 0, 1.1)),
    () => {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.5 : 1.25;
        c.lineTo(Math.sin((i * TAU) / 10) * r, -Math.cos((i * TAU) / 10) * r);
      }
      c.closePath();
    },
    () => (c.moveTo(0, -1.3), c.lineTo(0.95, 0), c.lineTo(0, 1.3), c.lineTo(-0.95, 0), c.closePath()),
  ];
  const wide = [1, 0.66, 0.46, 0.33, 0.24, 0.18];

  const strands = (s) => {
    const up = easeOut(seg(s, 0, 0.42));
    for (let b = 0; b < 6; b++) {
      const x0 = cx + (b - 2.5) * g * 1.25;
      const x1 = cx + (b - 2.5) * g * 0.62;
      c.strokeStyle = o.col[b];
      c.beginPath();
      for (let k = 0; k <= 14; k++) {
        const f = (k / 14) * up;
        const y = lerp(h + 12, fork, f);
        const x = lerp(x0, x1, f) + Math.sin(f * 7 + b * 1.05) * g * 0.9 * Math.sin(f * Math.PI);
        k ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
  };
  const boughs = (s) => {
    for (let b = 0; b < 6; b++) {
      c.strokeStyle = o.col[b];
      for (let d = 0; d <= DEPTH; d++) {
        c.lineWidth = g * wide[d] + widen;
        c.beginPath();
        for (const q of segs) {
          if (q.b !== b || q.d !== d) continue;
          const k = easeOut(seg(s, q.t, q.t + 0.24));
          if (k <= 0) continue;
          const [x, y, mx, my, ex, ey] = q.p;
          const ax = lerp(x, mx, k);
          const ay = lerp(y, my, k);
          c.moveTo(x, y);
          c.quadraticCurveTo(ax, ay, lerp(ax, lerp(mx, ex, k), k), lerp(ay, lerp(my, ey, k), k));
        }
        c.stroke();
      }
    }
  };
  let widen = 0;

  return (s) => {
    const fade = 1 - easeBoth(seg(s, 2.2, 2.85));
    cover(c, w, h, o, fade);
    c.lineCap = 'round';
    c.save();
    // A slight lean as the wind arrives.
    c.translate(cx, h);
    c.transform(1, 0, -0.05 * easeBoth(seg(s, 1.9, 2.5)), 1, 0, 0);
    c.translate(-cx, -h);
    widen = g * 1.5;
    c.globalAlpha = 0.17 * fade;
    c.lineWidth = g * 2.6;
    strands(s);
    boughs(s);
    widen = 0;
    c.globalAlpha = fade;
    c.lineWidth = g;
    strands(s);
    boughs(s);
    c.restore();

    for (const l of leaves) {
      const k = pop(seg(s, l.at, l.at + 0.3));
      if (s < l.at || k <= 0) continue;
      const u = Math.max(0, s - l.go);
      const x = l.x + w * 0.35 * u * l.k + w * 2.1 * u * u * l.k;
      const y = l.y - h * 0.16 * u * l.k + Math.sin(u * 9 + l.turn) * 16 * Math.min(1, u * 4);
      if (x > w + 20) continue;
      const z = l.size * k;
      const a = l.turn + Math.sin(s * 3 + l.turn) * 0.3 + u * 7;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(z, z);
      c.globalAlpha = 1 - seg(s, 2.75, 2.98);
      c.beginPath();
      shapes[l.b]();
      c.lineWidth = 0.42;
      c.strokeStyle = o.edge;
      c.stroke();
      c.fillStyle = o.col[l.b];
      c.fill();
      c.restore();
    }
    c.globalAlpha = 1;
  };
};
