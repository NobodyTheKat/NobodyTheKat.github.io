import { createFallingText } from './fallingtext.js';
import { state } from './state.js';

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
    if (state.fallen) return;
    const r = slot.getBoundingClientRect();
    slot.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
    slot.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
  });
});

// Easter egg: 3 click sul titolo -> tutto (faccia, lettere, parole, pulsanti)
// cade a pezzi, davvero trascinabile uno per uno, e i link smettono per
// sempre di portare ai siti.
let clicks = 0;
let clickTimer = 0;
h1.addEventListener('click', () => {
  if (state.fallen) return;
  clicks++;
  clearTimeout(clickTimer);
  clickTimer = setTimeout(() => { clicks = 0; }, 600);
  if (clicks < 3) return;
  clicks = 0;
  state.fallen = true;
  document.documentElement.classList.add('fallen');

  const paragraph = document.querySelector('main p');
  const words = paragraph.textContent.trim().split(/\s+/);
  paragraph.textContent = '';
  const wordPieces = words.map(w => {
    const span = document.createElement('span');
    span.textContent = w;
    span.style.display = 'inline-block';
    span.style.marginRight = '0.3em';
    paragraph.appendChild(span);
    return span;
  });

  const avatar = document.querySelector('#avatar-slot .hold-button');
  const letters = [...document.querySelectorAll('#name .letter')];
  const slots = [...document.querySelectorAll('.slot')];

  createFallingText([avatar, ...letters, ...wordPieces, ...slots]).catch(err =>
    console.error('FallingText non caricato:', err)
  );
});
