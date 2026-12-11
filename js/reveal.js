import { createHoldButton } from './holdbutton.js';
import { createLanyard } from './lanyard.js';

const avatarSlot = document.getElementById('avatar-slot');
const overlay = document.getElementById('reveal-overlay');
const mount = document.getElementById('lanyard-mount');
let lanyardInstance = null;
let openingFrame = 0;

const openReveal = () => {
  if (!overlay || !mount || !overlay.hidden) return;

  document.body.classList.add('revealing');
  document.documentElement.classList.add('revealing');
  overlay.hidden = false;
  overlay.classList.remove('reveal-overlay--visible');

  // Allow the overlay's initial hidden state to paint, then fade in the scene.
  openingFrame = requestAnimationFrame(() => {
    openingFrame = 0;
    if (overlay.hidden) return;
    overlay.classList.add('reveal-overlay--visible');
    try {
      lanyardInstance = createLanyard(mount, {
        frontImage: 'assets/profile-card.png',
        backImage: 'assets/profile-card.png',
        strapImage: 'assets/lanyard-strap.png',
        imageFit: 'cover',
        cardColor: '#2a2d35',
        finish: 'holographic',
        metal: 'silver',
        size: 0.62,
        anchor: 'center',
        breeze: 0.6
      });
      if (!lanyardInstance) throw new Error('WebGL non disponibile');
    } catch (err) {
      console.error('Lanyard non creato:', err);
      mount.innerHTML = '<img src="assets/profile-card.png" alt="NobodyTheKat" style="max-width:100%;max-height:100%;object-fit:contain">';
    }
  });
};

const closeReveal = () => {
  cancelAnimationFrame(openingFrame);
  openingFrame = 0;
  overlay.hidden = true;
  overlay.classList.remove('reveal-overlay--visible');
  document.body.classList.remove('revealing');
  document.documentElement.classList.remove('revealing');
  lanyardInstance?.destroy();
  lanyardInstance = null;
  mount.innerHTML = '';
};

if (avatarSlot) {
  const face = '<img src="assets/nobodyhead.png" alt="NobodyTheKat\'s face">';
  const button = createHoldButton({
    idleHTML: face,
    doneHTML: face,
    backgroundColor: 'transparent',
    fillColor: 'color-mix(in srgb, var(--diamond) 55%, transparent)',
    textColor: 'transparent',
    fillTextColor: 'transparent',
    radius: 0,
    holdTime: 850,
    resetAfter: 350,
    glow: false,
    wave: false,
    className: 'avatar-trigger',
    fillDirection: 'up',
    onHold: openReveal
  });
  avatarSlot.appendChild(button);
}
