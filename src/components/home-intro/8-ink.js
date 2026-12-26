// INK DROPS. Coloured drops hit water, bloom and mix until they fill the
// screen, then each bloom clears from its own centre and the page is beneath.
INTROS.ink = (c, w, h, o) => {
  const size = Math.sqrt(w * h);
  const spin = rnd(0, TAU);
  const cols = o.rainbow.concat(o.rainbow[2]);
  const order = [3, 0, 5, 2, 6, 1, 4, 7];
  const drops = Array.from({ length: 8 }, (_, i) => {
    const a = spin + ((i - 1) * TAU) / 7 + rnd(-0.12, 0.12);
    return {
      x: i ? w * (0.5 + Math.cos(a) * 0.37) : w * 0.5,
      y: i ? h * (0.48 + Math.sin(a) * 0.37) : h * 0.47,
      col: cols[order[i]],
      at: 0.3 + i * 0.125,
      r: size * (i ? rnd(0.3, 0.37) : 0.36),
      p: [rnd(0, TAU), rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)],
    };
  });

  // A soft-edged cloud outline that keeps changing as it spreads.
  const N = 44;
  const cloud = (d, r, u, k) => {
    const pt = (i) => {
      const a = (i / N) * TAU;
      const q =
        r *
        (1 +
          0.13 * Math.sin(a * 3 + d.p[0] + u * 0.9 + k) +
          0.09 * Math.sin(a * 5 + d.p[1] - u * 1.2 + k * 1.7) +
          0.06 * Math.sin(a * 9 + d.p[2] + u * 0.8 + k * 2.3) +
          0.035 * Math.sin(a * 15 + d.p[3] - u));
      return [d.x + Math.cos(a) * q, d.y + Math.sin(a) * q];
    };
    c.beginPath();
    let prev = pt(N - 1);
    let cur = pt(0);
    c.moveTo((prev[0] + cur[0]) / 2, (prev[1] + cur[1]) / 2);
    for (let i = 0; i < N; i++) {
      const next = pt((i + 1) % N);
      c.quadraticCurveTo(cur[0], cur[1], (cur[0] + next[0]) / 2, (cur[1] + next[1]) / 2);
      cur = next;
    }
    c.closePath();
  };
  // Plain see-through layers. Real light or pigment mixing (screen, multiply)
  // ends in white or mud once eight colours overlap; this keeps them vivid.
  const rim = drops.map((d) => mix(d.col, '#000000', 0.3));

  return (s) => {
    cover(c, w, h, o, 1);
    drops.forEach((d, i) => {
      const u = s - d.at;
      if (u <= 0) return;
      const r = d.r * (1 - Math.exp(-2.7 * u)) * (1 + u * 0.1);
      c.fillStyle = d.col;
      for (let k = 0; k < 4; k++) {
        c.globalAlpha = 0.46;
        cloud(d, r * (1 - k * 0.2), u, k);
        c.fill();
        // Ink dries darker at its edge.
        c.globalAlpha = 0.28;
        c.strokeStyle = rim[i];
        c.lineWidth = 1.6;
        c.stroke();
      }
    });

    for (const d of drops) {
      const u = s - d.at;
      // The falling drop, stretched by its speed.
      if (u < 0 && u > -0.28) {
        const k = 1 + u / 0.28;
        const y = lerp(-30, d.y, k * k);
        const z = Math.max(7, size * 0.014);
        c.globalAlpha = 1;
        c.fillStyle = d.col;
        c.beginPath();
        c.moveTo(d.x, y - z * (2 + k * 2.6));
        c.quadraticCurveTo(d.x + z * 1.1, y - z * 0.6, d.x + z, y);
        c.arc(d.x, y, z, 0, Math.PI);
        c.quadraticCurveTo(d.x - z * 1.1, y - z * 0.6, d.x, y - z * (2 + k * 2.6));
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = o.edge;
        c.stroke();
      }
      // Rings and beads thrown up where it lands.
      if (u > 0 && u < 0.7) {
        c.globalAlpha = (1 - u / 0.7) * 0.85;
        c.strokeStyle = o.ink;
        c.lineWidth = 1.8;
        for (let k = 0; k < 2; k++) {
          const r = (u - k * 0.1) * size * 0.34;
          if (r <= 0) continue;
          c.beginPath();
          c.ellipse(d.x, d.y, r, r * 0.42, 0, 0, TAU);
          c.stroke();
        }
        c.fillStyle = d.col;
        for (let k = 0; k < 7; k++) {
          const vx = Math.cos(d.p[0] + k * 0.9) * size * 0.26;
          c.beginPath();
          c.arc(d.x + vx * u, d.y - size * (0.42 + 0.05 * (k % 3)) * u + size * 0.95 * u * u, 3.4 * (1 - u), 0, TAU);
          c.fill();
        }
      }
    }
    c.globalAlpha = 1;

    drops.forEach((d, i) => {
      const k = easeIn(seg(s, 1.98 + i * 0.035, 2.94));
      if (k <= 0) return;
      const r = d.r * 2.1 * k;
      cloud(d, r, s, 0);
      c.globalAlpha = 1 - seg(k, 0.12, 0.5);
      c.strokeStyle = d.col;
      c.lineWidth = 9;
      c.stroke();
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = '#000000';
      c.fill();
      c.globalCompositeOperation = 'source-over';
    });
    // Whatever is left in the corners dissolves.
    const last = seg(s, 2.7, 2.97);
    if (last > 0) {
      c.globalCompositeOperation = 'destination-out';
      c.globalAlpha = last;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }
  };
};
