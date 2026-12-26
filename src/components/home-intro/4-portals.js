// SIX PORTALS. You fly through six rings, one per category, each opening on a
// differently coloured space. The page itself is inside the last one.
INTROS.portals = (c, w, h, o) => {
  const names = ['STORIES', 'HISTORY', 'CODE', 'TECH + AI', 'UNIVERSE', 'MYTHS'];
  const cx0 = w / 2;
  const cy0 = h * 0.47;
  const far = Math.hypot(w, h) / 2;
  const R0 = Math.min(w, h) * 0.4;
  // Every space has the same brightness, so moving between them never flashes.
  const level = o.mode === 'dark' ? 0.022 : o.mode === 'light' ? 0.72 : 0.2;
  const space = [o.bg].concat(o.col.map((col) => atLum(col === '#ffffff' ? o.rainbow[2] : col, level)));
  const rays = Array.from({ length: 80 }, () => ({ a: rnd(0, TAU), r: Math.random(), l: rnd(0.05, 0.16), n: Math.floor(rnd(0, 7)) }));

  return (s) => {
    const z = 6.32 * Math.pow(seg(s, 0, 2.95), 1.32) - 0.25;
    const cx = cx0 + Math.sin(s * 2.1) * w * 0.018;
    const cy = cy0 + Math.cos(s * 1.7) * h * 0.012;
    const size = (i) => (i - z > 0.02 ? R0 / (i - z) : Infinity);
    let near = 1;
    while (near <= 6 && size(near) > far * 1.24) near++;
    if (near > 6) return;

    c.fillStyle = space[near - 1];
    c.fillRect(0, 0, w, h);
    c.lineCap = 'round';
    for (const ray of rays) {
      const r = ((ray.r + z * 0.55 + s * 0.35) % 1) ** 2 * far * 1.15;
      c.strokeStyle = o.rainbow[ray.n];
      c.lineWidth = 1 + (r / far) * 4;
      c.globalAlpha = Math.min(1, r / (far * 0.3)) * 0.8;
      c.beginPath();
      c.moveTo(cx + Math.cos(ray.a) * r, cy + Math.sin(ray.a) * r);
      const r2 = r * (1 + ray.l * 1.8);
      c.lineTo(cx + Math.cos(ray.a) * r2, cy + Math.sin(ray.a) * r2);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.lineCap = 'butt';

    for (let i = near; i <= 6; i++) {
      const R = size(i);
      if (R < 3) break;
      const col = o.col[i - 1];
      const spin = s * (i % 2 ? 1.5 : -1.5) + i;
      // Rings thin out as they sweep past the edges of the screen.
      const soft = lerp(1, 0.25, seg(R, far * 0.38, far * 0.85));
      if (i < 6) {
        c.fillStyle = space[i];
        c.beginPath();
        c.arc(cx, cy, R, 0, TAU);
        c.fill();
      } else cutHole(c, cx, cy, R);

      const ring = (r, width, style, from, to) => {
        c.strokeStyle = style;
        c.lineWidth = width;
        c.beginPath();
        c.arc(cx, cy, r, from || 0, to || TAU);
        c.stroke();
      };
      c.globalAlpha = soft;
      ring(R * 1.045, R * 0.2, o.edge);
      ring(R * 1.045, R * 0.15, col);
      // Darker plates turning on the ring.
      const dark = mix(col, '#000000', 0.42);
      for (let k = 0; k < 8; k++) ring(R * 1.045, R * 0.075, dark, spin + (k * TAU) / 8, spin + (k * TAU) / 8 + 0.5);
      ring(R * 0.93, R * 0.022, '#ffffff');
      ring(R * 1.17, R * 0.03, col);
      c.globalAlpha = 1;
      if (R > 34 && R < far * 1.5) {
        const f = R * 0.125;
        c.font = `800 ${f}px ${FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const y = cy + R * 1.045;
        const half = (names[i - 1].length * 0.602 * f) / 2 + f * 0.6;
        c.fillStyle = '#000000';
        c.fillRect(cx - half, y - f * 0.85, half * 2, f * 1.7);
        c.strokeStyle = col;
        c.lineWidth = f * 0.13;
        c.strokeRect(cx - half, y - f * 0.85, half * 2, f * 1.7);
        c.fillStyle = '#ffffff';
        c.fillText(names[i - 1], cx, y + f * 0.05);
      }
    }
  };
};
