import { createGradualBlur } from './gradualblur.js';

document.addEventListener('dragstart', event => {
  if (event.target instanceof HTMLImageElement) event.preventDefault();
});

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

// Assign a stagger based on each card's position, so adding .slot links in
// index.html needs no matching nth-child rule or other manual animation update.
document.querySelectorAll('.slot').forEach((slot, index) => {
  slot.style.animationDelay = slot.closest('#school-view')
    ? '0s'
    : `${0.45 + index * 0.07}s`;
});

const schoolFolder = document.getElementById('school-folder');
const schoolView = document.getElementById('school-view');
const schoolBack = document.getElementById('school-back');
const hotbar = schoolFolder?.closest('.hotbar');

schoolFolder?.addEventListener('click', () => {
  if (!schoolView || !hotbar || !schoolBack) return;
  hotbar.hidden = true;
  schoolView.hidden = false;
  schoolFolder.setAttribute('aria-expanded', 'true');
  schoolBack.focus();
});

schoolBack?.addEventListener('click', () => {
  if (!schoolView || !hotbar || !schoolFolder) return;
  hotbar.querySelectorAll('.slot').forEach(slot => {
    slot.style.animationDelay = '0s';
  });
  schoolView.hidden = true;
  hotbar.hidden = false;
  schoolFolder.setAttribute('aria-expanded', 'false');
  schoolFolder.focus();
});

// Show the age of the latest push to this repository.
const updated = document.getElementById('repo-updated');
const updatedTime = updated?.querySelector('time');
if (updated && updatedTime) {
  const formatAge = date => {
    const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (seconds < 60) return `${seconds} s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months} mo ago`;
    return `${Math.floor(months / 12)} y ago`;
  };

  // Keep the label visible even if GitHub's API is unavailable or rate-limited.
  updated.hidden = false;
  updatedTime.textContent = 'checking…';

  fetch('https://api.github.com/repos/NobodyTheKat/NobodyTheKat.github.io', {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store'
  })
    .then(response => {
      if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
      return response.json();
    })
    .then(repository => {
      const date = repository.pushed_at ? new Date(repository.pushed_at) : null;
      if (!date || Number.isNaN(date.getTime())) throw new Error('GitHub API did not return a valid pushed_at date');
      const renderAge = () => {
        updatedTime.textContent = formatAge(date);
        updatedTime.dateTime = date.toISOString();
        updatedTime.title = `Last repository push: ${date.toLocaleString()}`;
      };
      renderAge();
      window.setInterval(renderAge, 60_000);
    })
    .catch(error => {
      console.warn('Could not load repository update time:', error);
      updatedTime.textContent = 'time unavailable';
      updated.removeAttribute('hidden');
    });
}

const gradualBlurOptions = {
  target: 'page',
  height: '8rem',
  strength: 2,
  layers: 6,
  autoHide: true,
  tint: 'rgba(27,29,34,0.9)',
  zIndex: 2
};

if (!window.matchMedia('(hover: none), (pointer: coarse)').matches) {
  document.body.appendChild(createGradualBlur({
    ...gradualBlurOptions,
    position: 'top'
  }));

  document.body.appendChild(createGradualBlur({
    ...gradualBlurOptions,
    position: 'bottom'
  }));
}
