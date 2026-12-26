// Chooses an intro, plays it for three seconds, then removes it. Runs on every
// arrival at the homepage: a link, the logo, a reload or the Back button.
(() => {
  const all = Object.keys(INTROS);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // THE ORDER. Works like a bag of cards: each visit takes one out at random,
  // and the bag refills only when it is empty, so every intro plays before
  // any repeats. A new round never starts with the one just seen.
  // The names already played are kept in the reader's own browser.
  const KEY = 'ck-intros';
  const playedSoFar = () => {
    try {
      return (localStorage.getItem(KEY) || '').split(',').filter((id) => all.includes(id));
    } catch (e) {
      return [];
    }
  };
  const choose = () => {
    const played = playedSoFar();
    let left = all.filter((id) => !played.includes(id));
    if (!left.length) left = all.filter((id) => id !== played[played.length - 1]);
    return left[Math.floor(Math.random() * left.length)];
  };
  const remember = (id) => {
    const played = playedSoFar();
    const round = played.length >= all.length ? [] : played;
    try {
      localStorage.setItem(KEY, round.concat(id).join(','));
    } catch (e) {
      // Storage is blocked: the order is then simply random.
    }
  };

  let stopCurrent = null;

  const play = () => {
    if (stopCurrent) stopCurrent();
    if (calm.matches) return;

    const theme = document.documentElement.getAttribute('data-theme');
    const mode = theme === 'light' || theme === 'color' ? theme : 'dark';
    const o = Object.assign({ mode }, THEMES[mode]);
    // ?intro=galaxy plays a chosen one, outside the order. For the preview page.
    const asked = new URLSearchParams(window.location.search).get('intro');
    const forced = all.includes(asked);
    const id = forced ? asked : choose();

    const canvas = document.createElement('canvas');
    const c = canvas.getContext('2d');
    if (!c) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, w > 1100 ? 1.5 : 2);
    canvas.id = 'ck-home-intro';
    canvas.dataset.intro = id;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.cssText = `position:fixed;top:0;left:0;z-index:70;width:${w}px;height:${h}px`;
    document.body.prepend(canvas);

    const draw = INTROS[id](c, w, h, o);
    const paint = (s) => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, w, h);
      draw(s);
    };

    let start = 0;
    let raf = 0;
    let backstop = 0;
    let over = false;
    const stop = () => {
      if (over) return;
      over = true;
      stopCurrent = null;
      cancelAnimationFrame(raf);
      clearTimeout(backstop);
      window.removeEventListener('pointerdown', onPress);
      window.removeEventListener('keydown', onPress);
      window.removeEventListener('wheel', onWheel);
      canvas.remove();
      // The background grid waits for this, so the two never compete.
      window.dispatchEvent(new Event('ck:intro-end'));
    };
    stopCurrent = stop;
    // If the graphics chip gives up, uncover the page at once.
    canvas.addEventListener('contextlost', stop);

    // SKIPPING. A press, a key or a scroll ends it early, but only one made
    // here. The tail of a trackpad scroll, or the second half of a
    // double-click, carries over from the page before and must not count.
    const skip = () => {
      canvas.style.transition = 'opacity .18s';
      canvas.style.opacity = '0';
      setTimeout(stop, 190);
    };
    const born = performance.now();
    let lastWheel = born;
    const onPress = (e) => {
      if (performance.now() - born > 450 && !e.repeat) skip();
    };
    const onWheel = () => {
      const now = performance.now();
      // A new scroll starts after a pause. A leftover one never pauses.
      if (now - born > 700 && now - lastWheel > 250) skip();
      lastWheel = now;
    };
    window.addEventListener('pointerdown', onPress, { passive: true });
    window.addEventListener('keydown', onPress);
    window.addEventListener('wheel', onWheel, { passive: true });

    const frame = (now) => {
      if (over) return;
      if (!start) {
        start = now;
        // Counted only once it is really on screen, not in a background tab.
        if (!forced) remember(id);
        // Backstop: if frames stop arriving, the page is still uncovered.
        backstop = setTimeout(stop, 4500);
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
    paint(0);
    raf = requestAnimationFrame(frame);
  };

  play();
  // Browsers may bring this page back from memory on Back or Forward without
  // running it again. This is the only sign of that.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) play();
  });
})();
