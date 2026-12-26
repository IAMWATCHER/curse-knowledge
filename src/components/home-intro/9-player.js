// Picks one intro, plays it for three seconds, then removes itself.
(() => {
  const canvas = document.getElementById('ck-home-intro');
  const c = canvas && canvas.getContext('2d');
  const finish = () => {
    if (canvas) canvas.remove();
    // The background grid waits for this, so the two never compete for the CPU.
    window.dispatchEvent(new Event('ck:intro-end'));
  };
  if (!c || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finish();
    return;
  }

  const theme = document.documentElement.getAttribute('data-theme');
  const mode = theme === 'light' || theme === 'color' ? theme : 'dark';
  const o = Object.assign({ mode }, THEMES[mode]);
  const all = Object.keys(INTROS);
  // ?intro=galaxy plays a chosen one. Used by the preview page.
  const asked = new URLSearchParams(window.location.search).get('intro');
  const id = all.indexOf(asked) > -1 ? asked : all[Math.floor(Math.random() * all.length)];

  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, w > 1100 ? 1.5 : 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  canvas.style.display = 'block';
  canvas.dataset.intro = id;

  const draw = INTROS[id](c, w, h, o);
  const paint = (s) => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalAlpha = 1;
    c.clearRect(0, 0, w, h);
    draw(s);
  };

  let start = 0;
  let raf = 0;
  let over = false;
  const events = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  const stop = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    events.forEach((e) => window.removeEventListener(e, skip));
    finish();
  };
  // Any tap, key or scroll ends it early.
  const skip = () => {
    canvas.style.transition = 'opacity .18s';
    canvas.style.opacity = '0';
    setTimeout(stop, 190);
  };
  const frame = (now) => {
    if (!start) {
      start = now;
      // Backstop: if frames stop arriving, the page is still uncovered.
      setTimeout(stop, 4500);
    }
    const s = (now - start) / 1000;
    if (s >= 3) return stop();
    try {
      paint(s);
    } catch (err) {
      console.warn('[CURSE_KNOWLEDGE] intro stopped:', err);
      return stop();
    }
    raf = requestAnimationFrame(frame);
  };
  events.forEach((e) => window.addEventListener(e, skip, { passive: true }));
  paint(0);
  raf = requestAnimationFrame(frame);
})();
