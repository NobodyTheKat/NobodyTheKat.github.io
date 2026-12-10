import { createGradualBlur } from './gradualblur.js';
import { createAdminButton } from './adminbutton.js';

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

document.body.appendChild(
  createGradualBlur({
    position: 'bottom',
    target: 'page',
    height: '8rem',
    strength: 2,
    layers: 6,
    tint: 'rgba(27,29,34,0.9)',
    zIndex: 2
  })
);

document.body.appendChild(createAdminButton());
