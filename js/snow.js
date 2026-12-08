// Ненав'язливі сніжинки на святковий період. Самі вимикаються після 10 січня, прибирати вручну не треба.
// Показуються лише в меню (не під час гри) і не з'являються, якщо в системі ввімкнено «менше анімації».
export function snowSeason(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  return m === 11 || (m === 0 && day <= 10); // 1 грудня … 10 січня
}

export function startSnow() {
  const q = new URLSearchParams(location.search);
  if (!q.has('snow') && (!snowSeason() || matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const cv = document.createElement('canvas');
  cv.className = 'snow';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const flakes = [];
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const want = Math.round(Math.min(70, (W * H) / 16000));
    while (flakes.length < want) flakes.push(mk(true));
    flakes.length = want;
  };
  const mk = (anyY) => ({
    x: Math.random() * W, y: anyY ? Math.random() * H : -10,
    r: 0.8 + Math.random() * 2.2, v: 12 + Math.random() * 28, sw: 0.4 + Math.random() * 1.2, ph: Math.random() * 6.3,
    a: 0.25 + Math.random() * 0.45,
  });
  addEventListener('resize', resize);
  resize();
  let last = performance.now();
  const game = document.getElementById('scr-game');
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const hidden = game && !game.hidden;
    cv.style.opacity = hidden ? '0' : '1';
    if (!hidden && !document.hidden) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.y += f.v * f.r * 0.45 * dt;
        f.ph += dt * f.sw;
        const x = f.x + Math.sin(f.ph) * 14 * f.sw;
        if (f.y > H + 6) Object.assign(f, mk(false));
        g.globalAlpha = f.a;
        g.fillStyle = f.r > 2.3 ? '#e3f6ff' : '#b8e6ff';
        g.beginPath(); g.arc(x, f.y, f.r, 0, 6.29); g.fill();
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
