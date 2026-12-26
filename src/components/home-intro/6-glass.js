// SHATTERED GLASS. A stained-glass wall builds from the centre, light passes
// over it, it is struck, and the pieces fall away from the page.
INTROS.glass = (c, w, h, o) => {
  const cx = w * 0.5;
  const cy = h * 0.42;
  const far = Math.hypot(w / 2, h * 0.58);
  const rings = [0, 0.085, 0.19, 0.32, 0.47, 0.64, 0.84, 1.12].map((r) => r * far);
  const n = w < 640 ? 12 : 16;
  const turn = rnd(0, TAU);
  const points = rings.map((r, i) =>
    Array.from({ length: n }, (_, k) => {
      const a = turn + ((k + (i % 2) * 0.5) * TAU) / n + rnd(-0.16, 0.16);
      const q = i ? r * rnd(0.9, 1.1) : 0;
      return [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
    })
  );
  const pieces = [];
  // On white and red, pieces are kept close to one brightness.
  const shade = o.mode === 'dark' ? 0.26 : 0.12;
  const add = (pts, ring, k) => {
    const mx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
    const my = pts.reduce((t, p) => t + p[1], 0) / pts.length;
    if (!pts.some((p) => p[0] > -40 && p[0] < w + 40 && p[1] > -40 && p[1] < h + 40)) return;
    const d = Math.hypot(mx - cx, my - cy) || 1;
    const base = o.rainbow[(k * 3 + ring * 2 + Math.floor(rnd(0, 2))) % 7];
    const col = mix(base, Math.random() < 0.5 ? '#ffffff' : '#000000', rnd(0, shade));
    pieces.push({
      pts: pts.map((p) => [p[0] - mx, p[1] - my]),
      x: mx,
      y: my,
      col,
      shine: mix(col, '#ffffff', 0.3),
      at: 0.03 + (d / far) * 0.5 + rnd(0, 0.1),
      go: 1.56 + (d / far) * 0.42 + rnd(0, 0.07),
      vx: ((mx - cx) / d) * rnd(90, 330) + rnd(-40, 40),
      vy: ((my - cy) / d) * rnd(60, 220) - rnd(60, 240),
      spin: rnd(-4, 4),
      flip: rnd(1.2, 3),
    });
  };
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      // Odd rings are turned half a step, so the strips divide into triangles.
      const [a, b] = [points[i], points[i + 1]];
      if (i % 2) {
        add([a[k], a[m], b[m]], i, k);
        add([a[k], b[m], b[k]], i, k + 1);
      } else {
        if (i) add([a[k], a[m], b[k]], i, k);
        add([a[m], b[m], b[k]], i, k + 1);
      }
    }
  }
  const lead = o.mode === 'light' ? '#1a1a1a' : '#000000';

  return (s) => {
    cover(c, w, h, o, s < 1.0 ? 1 : 0);
    c.lineJoin = 'round';
    const sweep = lerp(-0.35, 1.45, seg(s, 0.66, 1.4));
    const hit = seg(s, 1.34, 1.58);
    const shake = s > 1.34 && s < 1.68 ? (1.68 - s) * 9 : 0;
    const jx = Math.sin(s * 95) * shake;
    const jy = Math.cos(s * 80) * shake;
    for (const p of pieces) {
      const k = pop(seg(s, p.at, p.at + 0.26));
      if (s < p.at || k <= 0) continue;
      const u = Math.max(0, s - p.go);
      const y = p.y + p.vy * u + 1500 * u * u * (h / 844);
      if (y - 160 > h) continue;
      c.save();
      c.translate(p.x + p.vx * u + jx, y + jy);
      c.rotate(p.spin * u);
      // Pieces shrink as they drop, so they clear the page instead of strobing.
      const z = k * Math.max(0.2, 1 - u * 0.9);
      c.scale(z, z * (u ? Math.cos(p.flip * u) : 1));
      c.globalAlpha = 1 - seg(u, 0.4, 1.0);
      poly(c, p.pts);
      c.fillStyle = p.col;
      c.fill();
      c.strokeStyle = lead;
      c.lineWidth = 3;
      c.stroke();
      // A lighter facet on one side of every piece.
      const [a, b] = p.pts;
      c.fillStyle = p.shine;
      c.beginPath();
      c.moveTo(a[0] * 0.82, a[1] * 0.82);
      c.lineTo(b[0] * 0.82, b[1] * 0.82);
      c.lineTo(0, 0);
      c.closePath();
      c.fill();
      const pos = (p.x / w) * 0.55 + (p.y / h) * 0.45 - sweep;
      const light = Math.exp(-pos * pos * 60) * 0.2;
      if (light > 0.02) {
        c.globalAlpha = light;
        c.fillStyle = '#ffffff';
        poly(c, p.pts);
        c.fill();
      }
      c.restore();
    }
    // Cracks racing out from the point of impact.
    if (hit > 0 && s < 1.8) {
      const reach = easeOut(hit) * (rings.length - 1);
      c.strokeStyle = '#ffffff';
      c.globalAlpha = 1 - seg(s, 1.6, 1.8);
      c.lineWidth = 2.6;
      c.beginPath();
      for (let k = 0; k < n; k++) {
        c.moveTo(cx + jx, cy + jy);
        for (let i = 1; i < rings.length; i++) {
          const part = clamp(reach - i + 1);
          if (part <= 0) break;
          const from = points[i - 1][k];
          const to = points[i][k];
          c.lineTo(lerp(from[0], to[0], part) + jx, lerp(from[1], to[1], part) + jy);
        }
      }
      c.stroke();
      c.globalAlpha = 1;
    }
  };
};
