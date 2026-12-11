import { createGradualBlur } from './gradualblur.js';
import { createStrokeText } from './stroketext.js';

// Draw the page title as animated SVG lettering.
const heading = document.getElementById('name');
if (heading) createStrokeText(heading);

// Spotlight Card: la posizione del mouse pilota il radial-gradient di ogni slot
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.slot').forEach(slot => {
    slot.addEventListener('pointermove', e => {
      const r = slot.getBoundingClientRect();
      slot.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
      slot.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
    });
  });
}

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

document.body.appendChild(
  createGradualBlur({
    position: 'top',
    target: 'page',
    height: '8rem',
    strength: 2,
    layers: 6,
    tint: 'rgba(27,29,34,0.9)',
    autoHide: true,
    zIndex: 2
  })
);

document.body.appendChild(
  createGradualBlur({
    position: 'bottom',
    target: 'page',
    height: '8rem',
    strength: 2,
    layers: 6,
    tint: 'rgba(27,29,34,0.9)',
    autoHide: true,
    zIndex: 2
  })
);
