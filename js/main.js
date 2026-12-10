// Split Text: spezza il titolo in span animati con delay scalare
const h1 = document.getElementById('name');
const chars = [...h1.textContent];
h1.textContent = '';
chars.forEach((ch, i) => {
  const span = document.createElement('span');
  span.className = 'letter';
  span.style.setProperty('--i', i);
  span.textContent = ch === ' ' ? '\u00A0' : ch;
  h1.appendChild(span);
});

// Spotlight Card: la posizione del mouse pilota il radial-gradient di ogni slot
document.querySelectorAll('.slot').forEach(slot => {
  slot.addEventListener('pointermove', e => {
    const r = slot.getBoundingClientRect();
    slot.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
    slot.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
  });
});

// Dot Grid: sfondo a puntini con leggero parallasse verso il cursore
const canvas = document.getElementById('grid');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (canvas && !reduced) {
  const ctx = canvas.getContext('2d');
  const SPACING = 28;
  let w, h, mx = innerWidth / 2, my = innerHeight / 2;

  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  addEventListener('resize', resize);
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
  resize();

  (function draw() {
    ctx.clearRect(0, 0, w, h);
    const ox = (mx - w / 2) / w * SPACING * 0.4;
    const oy = (my - h / 2) / h * SPACING * 0.4;
    ctx.fillStyle = 'rgba(78,238,212,0.08)';
    for (let x = -SPACING; x < w + SPACING; x += SPACING) {
      for (let y = -SPACING; y < h + SPACING; y += SPACING) {
        const dx = x + ox, dy = y + oy;
        const dist = Math.hypot(dx - mx, dy - my);
        const r = Math.max(0.6, 2.2 - dist / 260);
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(draw);
  })();
}
