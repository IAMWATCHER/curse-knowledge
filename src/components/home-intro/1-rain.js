// COLOUR RAIN. A rainbow of code falls, the site name lands in it with a
// splash, then the whole curtain drops away and uncovers the page.
INTROS.rain = (c, w, h, o) => {
  const gap = w < 640 ? 17 : 23;
  const cols = Math.ceil(w / gap);
  const glyphs = Array.from('0123456789<>{}[]/\\=+*#%&$?ABCDEFKXYZ∑πΩ∞λ');
  const drops = [];
  for (let i = 0; i < cols; i++) {
    for (let n = 0; n < 2; n++) {
      drops.push({
        i,
        y: rnd(0, 1) * h * 1.3,
        v: h * rnd(0.55, 1.15),
        len: Math.round(rnd(10, 22)),
        col: o.rainbow[Math.floor(clamp((i + rnd(-1.5, 1.5)) / cols) * 6.99)],
      });
    }
  }
  const lag = Array.from({ length: cols }, () => rnd(0, 0.2));

  const lines = w < 900 ? ['CURSE_', 'KNOWLEDGE'] : ['CURSE_KNOWLEDGE'];
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min((w * 0.9) / (longest * 0.602), h * 0.17, 124);
  const letters = [];
  lines.forEach((line, row) => {
    Array.from(line).forEach((ch, i) => {
      letters.push({
        ch,
        x: w / 2 + (i - (line.length - 1) / 2) * size * 0.602,
        y: h * 0.47 + (row - (lines.length - 1) / 2) * size * 1.08,
        col: o.rainbow[letters.length % 7],
        at: 0,
        bits: Array.from({ length: 8 }, () => [rnd(-150, 150), rnd(-330, -110), rnd(2.5, 5.5)]),
      });
    });
  });
  letters
    .map((l) => [Math.random(), l])
    .sort((a, b) => a[0] - b[0])
    .forEach((p, i) => (p[1].at = 1.0 + (i / letters.length) * 0.62));

  const fall = (i, s) => easeIn(seg(s, 2.42 + lag[i], 2.8 + lag[i])) * (h + 60);

  return (s) => {
    // The cover is one strip per column, so its top edge falls like rain.
    c.fillStyle = o.bg;
    for (let i = 0; i < cols; i++) {
      const top = fall(i, s);
      if (top < h) c.fillRect(i * gap, top, gap + 1, h - top);
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${gap}px ${FONT}`;
    const dim = seg(s, 0, 0.22) * lerp(1, 0.42, seg(s, 1.0, 1.6));
    const tick = Math.floor(s * 11);
    for (const d of drops) {
      const top = fall(d.i, s);
      // Drops that leave the bottom come round again at the top.
      const head = Math.floor(((d.y + d.v * s) % (h * 1.3 + d.len * gap)) / gap);
      c.fillStyle = d.col;
      for (let k = 0; k < d.len; k++) {
        const y = (head - k) * gap;
        if (y < top - gap || y > h + gap) continue;
        if (k === 0) c.fillStyle = o.ink;
        c.globalAlpha = (k === 0 ? 1 : 1 - k / d.len) * dim;
        c.fillText(glyphs[(d.i * 7 + (head - k) * 13 + (k < 3 ? tick : 0)) % glyphs.length] || '0', d.i * gap + gap / 2, y);
        if (k === 0) c.fillStyle = d.col;
      }
    }
    // A bright lip on the falling edge.
    c.globalAlpha = 1;
    for (let i = 0; i < cols; i++) {
      const top = fall(i, s);
      if (top <= 0 || top > h) continue;
      c.fillStyle = o.rainbow[Math.floor((i / cols) * 6.99)];
      c.fillRect(i * gap, top - 4, gap - 2, 7);
    }

    c.font = `800 ${size}px ${FONT}`;
    c.lineJoin = 'round';
    for (const l of letters) {
      const u = s - l.at;
      if (u < -0.3) continue;
      const drop = easeIn(seg(u, -0.3, 0));
      const squash = u > 0 ? Math.exp(-u * 9) * Math.sin(u * 34) * 0.28 : 0;
      const off = fall(Math.min(cols - 1, Math.max(0, Math.floor(l.x / gap))), s);
      c.save();
      c.translate(l.x, lerp(-size, l.y, drop) + off + size * 0.4);
      c.scale(1 + squash, 1 - squash);
      c.lineWidth = size * 0.16;
      c.strokeStyle = o.edge;
      c.strokeText(l.ch, 0, -size * 0.4);
      c.fillStyle = l.col;
      c.fillText(l.ch, 0, -size * 0.4);
      c.restore();
      if (u > 0 && u < 0.62) {
        const base = l.y + size * 0.42;
        c.fillStyle = l.col;
        c.globalAlpha = 1 - u / 0.62;
        for (const b of l.bits) c.fillRect(l.x + b[0] * u, base + b[1] * u + 620 * u * u, b[2], b[2]);
        c.strokeStyle = l.col;
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(l.x, base, 10 + u * size * 1.5, 2 + u * size * 0.28, 0, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      }
    }
  };
};
