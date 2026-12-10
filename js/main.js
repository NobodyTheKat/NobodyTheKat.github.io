import { createFallingText } from './fallingtext.js';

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

// Easter egg: 3 click sul titolo -> tutto il contenuto cade a pezzi (fisico, trascinabile)
// e i link smettono definitivamente di portare ai siti.
let clicks = 0;
let clickTimer = 0;
let fallen = false;
h1.addEventListener('click', () => {
  if (fallen) return;
  clicks++;
  clearTimeout(clickTimer);
  clickTimer = setTimeout(() => { clicks = 0; }, 600);
  if (clicks >= 3) {
    fallen = true;
    const pieces = [document.querySelector('.id'), document.querySelector('main p'), ...document.querySelectorAll('.slot')];
    createFallingText(pieces).catch(err => console.error('FallingText non caricato:', err));
  }
});
