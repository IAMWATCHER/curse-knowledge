// TIME MACHINE. A pyramid, temple, ship, engine wheel, rocket and chip rush
// past while the year counter runs from 3000 BC to today.
INTROS.time = (c, w, h, o) => {
  const cx = w / 2;
  const cy = h * 0.44;
  const far = Math.hypot(w, h);
  const tall = h > w;
  const unit = Math.min(w, h) * (tall ? 0.21 : 0.19);
  const edge = o.mode === 'light' ? '#111111' : '#000000';
  const year = new Date().getFullYear();
  const keys = [
    [0, -3000],
    [0.6, -2560],
    [0.93, -432],
    [1.26, 1492],
    [1.59, 1769],
    [1.92, 1969],
    [2.16, 1971],
    [2.4, year],
    [3, year],
  ];
  const yearAt = (s) => {
    let i = 0;
    while (i < keys.length - 2 && s > keys[i + 1][0]) i++;
    // Eased, so the counter lingers on each date as its object passes.
    return Math.round(lerp(keys[i][1], keys[i + 1][1], easeBoth(seg(s, keys[i][0], keys[i + 1][0])))) || 1;
  };
  const paint = (fill) => {
    c.fillStyle = fill;
    c.fill();
    c.stroke();
  };
  const shape = (fill, pts) => (poly(c, pts), paint(fill));
  const dk = (col, k) => mix(col, '#000000', k);
  const lt = (col, k) => mix(col, '#ffffff', k);
  const [rose, orange, yellow, green, cyan, blue, violet] = o.rainbow;

  // Each object is drawn in a box from -1 to 1.
  const things = [
    () => {
      c.beginPath();
      c.arc(0.55, -0.62, 0.26, 0, TAU);
      paint(yellow);
      shape(orange, [[-1.05, 0.75], [-0.05, -0.8], [0.3, 0.75]]);
      shape(dk(orange, 0.42), [[-0.05, -0.8], [1.05, 0.5], [0.3, 0.75]]);
      c.beginPath();
      for (let i = 1; i < 5; i++) {
        const k = i / 5;
        c.moveTo(lerp(-0.05, -1.05, k), lerp(-0.8, 0.75, k));
        c.lineTo(lerp(-0.05, 0.3, k), lerp(-0.8, 0.75, k));
        c.lineTo(lerp(-0.05, 1.05, k), lerp(-0.8, 0.5, k));
      }
      c.stroke();
    },
    () => {
      shape(violet, [[-1.05, -0.35], [0, -0.9], [1.05, -0.35]]);
      shape(lt(violet, 0.35), [[-0.98, -0.35], [0.98, -0.35], [0.98, -0.16], [-0.98, -0.16]]);
      for (let i = 0; i < 5; i++) {
        const x = -0.8 + i * 0.4;
        shape(i % 2 ? rose : lt(rose, 0.35), [[x - 0.11, -0.16], [x + 0.11, -0.16], [x + 0.11, 0.6], [x - 0.11, 0.6]]);
      }
      shape(violet, [[-1, 0.6], [1, 0.6], [1, 0.74], [-1, 0.74]]);
      shape(dk(violet, 0.35), [[-1.12, 0.74], [1.12, 0.74], [1.12, 0.9], [-1.12, 0.9]]);
    },
    () => {
      shape('#ffffff', [[-0.14, -1.02], [-0.05, -1.02], [-0.05, 0.4], [-0.14, 0.4]]);
      shape('#ffffff', [[0.52, -0.72], [0.6, -0.72], [0.6, 0.4], [0.52, 0.4]]);
      const sail = (x, y, a, b, col) => {
        c.beginPath();
        c.moveTo(x + a * 0.62, y);
        c.quadraticCurveTo(x + a * 1.3, y + b * 0.55, x + a * 0.8, y + b);
        c.lineTo(x - a * 0.85, y + b);
        c.quadraticCurveTo(x - a * 0.35, y + b * 0.55, x - a * 0.65, y);
        c.closePath();
        paint(col);
      };
      sail(-0.12, -0.84, 0.36, 0.42, yellow);
      sail(-0.12, -0.38, 0.5, 0.58, cyan);
      sail(0.55, -0.55, 0.3, 0.72, rose);
      shape(green, [[-0.1, -1.24], [-0.5, -1.13], [-0.1, -1.02]]);
      c.beginPath();
      c.moveTo(-1.05, 0.12);
      c.quadraticCurveTo(-0.75, 0.88, -0.35, 0.88);
      c.lineTo(0.6, 0.88);
      c.quadraticCurveTo(0.95, 0.75, 1.02, 0.18);
      c.lineTo(0.72, 0.36);
      c.lineTo(-0.7, 0.36);
      c.closePath();
      paint(orange);
    },
    (s) => {
      c.save();
      c.rotate(s * 2.4);
      c.beginPath();
      for (let i = 0; i < 40; i++) {
        const r = i % 4 < 2 ? 1 : 0.78;
        c.lineTo(Math.cos((i * TAU) / 40) * r, Math.sin((i * TAU) / 40) * r);
      }
      c.closePath();
      paint(green);
      c.beginPath();
      c.arc(0, 0, 0.58, 0, TAU);
      paint(dk(green, 0.55));
      for (let i = 0; i < 6; i++) {
        c.save();
        c.rotate((i * TAU) / 6);
        shape(yellow, [[-0.07, 0], [0.07, 0], [0.07, 0.6], [-0.07, 0.6]]);
        c.restore();
      }
      c.beginPath();
      c.arc(0, 0, 0.2, 0, TAU);
      paint(orange);
      c.restore();
    },
    (s) => {
      c.save();
      c.rotate(0.32);
      const f = 0.32 + 0.12 * Math.sin(s * 60);
      shape(orange, [[-0.24, 0.62], [0.24, 0.62], [0, 0.95 + f]]);
      shape(yellow, [[-0.13, 0.62], [0.13, 0.62], [0, 0.78 + f * 0.6]]);
      shape(rose, [[-0.3, 0.12], [-0.68, 0.72], [-0.26, 0.6]]);
      shape(rose, [[0.3, 0.12], [0.68, 0.72], [0.26, 0.6]]);
      c.beginPath();
      c.moveTo(0, -1.1);
      c.bezierCurveTo(0.5, -0.6, 0.38, 0.2, 0.26, 0.62);
      c.lineTo(-0.26, 0.62);
      c.bezierCurveTo(-0.38, 0.2, -0.5, -0.6, 0, -1.1);
      paint('#ffffff');
      c.beginPath();
      c.moveTo(0, -1.1);
      c.bezierCurveTo(0.25, -0.86, 0.32, -0.7, 0.34, -0.52);
      c.lineTo(-0.34, -0.52);
      c.bezierCurveTo(-0.32, -0.7, -0.25, -0.86, 0, -1.1);
      paint(blue);
      c.beginPath();
      c.arc(0, -0.18, 0.17, 0, TAU);
      paint(cyan);
      c.restore();
    },
    () => {
      for (let i = 0; i < 5; i++) {
        const p = -0.56 + i * 0.28;
        shape(yellow, [[p - 0.06, -1], [p + 0.06, -1], [p + 0.06, 1], [p - 0.06, 1]]);
        shape(yellow, [[-1, p - 0.06], [1, p - 0.06], [1, p + 0.06], [-1, p + 0.06]]);
      }
      shape(blue, [[-0.78, -0.78], [0.78, -0.78], [0.78, 0.78], [-0.78, 0.78]]);
      shape(cyan, [[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]]);
      c.beginPath();
      for (const q of [-0.2, 0, 0.2]) {
        c.moveTo(-0.42, q);
        c.lineTo(-0.78, q * 2.4);
        c.moveTo(0.42, q);
        c.lineTo(0.78, q * 2.4);
      }
      c.stroke();
      shape(violet, [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]]);
    },
  ];
  const dirs = (tall ? [[-0.19, 0.16], [0.2, -0.17], [-0.19, -0.1], [0.2, 0.15], [-0.16, -0.2], [0.17, 0.1]] : [[-0.3, 0.12], [0.3, -0.12], [-0.3, -0.06], [0.3, 0.12], [-0.26, -0.14], [0.27, 0.06]]);
  const streaks = Array.from({ length: 90 }, () => ({ a: rnd(0, TAU), r: Math.random(), n: Math.floor(rnd(0, 7)), l: rnd(0.08, 0.26) }));

  return (s) => {
    cover(c, w, h, o, 1);
    c.lineCap = 'round';
    const rush = s * 0.55 + s * s * 0.16;
    for (const q of streaks) {
      const r = ((q.r + rush) % 1) ** 2 * far * 0.6;
      c.strokeStyle = o.rainbow[q.n];
      c.lineWidth = 1 + (r / far) * 6;
      c.globalAlpha = Math.min(1, r / (far * 0.12)) * 0.75;
      c.beginPath();
      c.moveTo(cx + Math.cos(q.a) * r, cy + Math.sin(q.a) * r);
      c.lineTo(cx + Math.cos(q.a) * r * (1 + q.l), cy + Math.sin(q.a) * r * (1 + q.l));
      c.stroke();
    }
    // Clock dials spinning at different speeds.
    for (let i = 0; i < 3; i++) {
      const r = unit * (0.85 + i * 0.75);
      c.globalAlpha = 0.6 - i * 0.12;
      c.strokeStyle = [cyan, violet, green][i];
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy, r, 0, TAU);
      const n = 12 + i * 12;
      for (let k = 0; k < n; k++) {
        const a = (k * TAU) / n + s * (i % 2 ? -2.4 : 3.2) * (1 + s * 0.4);
        const inner = r - (k % 3 ? 6 : 13);
        c.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      c.stroke();
    }
    c.globalAlpha = 1;

    for (let i = 5; i >= 0; i--) {
      const u = (s - 0.02 - i * 0.33) / 0.85;
      if (u <= 0 || u >= 1) continue;
      const f = 0.2 / (1.06 - u * 1.02);
      const size = unit * f * 2.7;
      c.save();
      c.translate(cx + dirs[i][0] * w * f * 1.75, cy + dirs[i][1] * h * f * 1.6);
      c.rotate(Math.sin(u * 3 + i) * 0.12);
      c.scale(size, size);
      c.globalAlpha = seg(u, 0, 0.12) * (1 - seg(u, 0.93, 1));
      c.lineWidth = 0.055;
      c.lineJoin = 'round';
      c.strokeStyle = edge;
      things[i](s);
      c.restore();
    }

    const y = yearAt(s);
    const f = Math.min(w * 0.17, 104);
    const label = `${Math.abs(y)} ${y < 0 ? 'BC' : 'AD'}`;
    c.font = `800 ${f}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = f * 0.2;
    c.strokeStyle = o.bg;
    c.strokeText(label, cx, h * 0.84);
    c.fillStyle = o.ink;
    c.fillText(label, cx, h * 0.84);
    const bar = Math.min(w * 0.72, 620);
    c.fillStyle = o.ink;
    c.globalAlpha = 0.25;
    c.fillRect(cx - bar / 2, h * 0.84 + f * 0.62, bar, 5);
    c.globalAlpha = 1;
    const done = seg(s, 0, 2.36);
    for (let i = 0; i < 7; i++) {
      const part = clamp(done * 7 - i);
      c.fillStyle = o.rainbow[i];
      c.fillRect(cx - bar / 2 + (i * bar) / 7, h * 0.84 + f * 0.62, (part * bar) / 7, 5);
    }

    const open = easeIn(seg(s, 2.32, 2.95)) * far * 0.68;
    if (open > 0) {
      cutHole(c, cx, cy, open);
      [cyan, violet, green, yellow].forEach((col, i) => {
        c.strokeStyle = col;
        c.lineWidth = 6;
        c.beginPath();
        c.arc(cx, cy, open + 3 + i * 6, 0, TAU);
        c.stroke();
      });
    }
  };
};
