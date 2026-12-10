import { createHoldButton } from './holdbutton.js';
import { createLanyard } from './lanyard.js';

const avatarSlot = document.getElementById('avatar-slot');
const overlay = document.getElementById('reveal-overlay');
const mount = document.getElementById('lanyard-mount');
let lanyardInstance = null;

const openReveal = () => {
  document.body.classList.add('revealing');
  overlay.hidden = false;
  // aspetta un frame perche' l'overlay sia davvero layoutato/visibile prima
  // di misurare il contenitore e creare il canvas three.js: era questa la
  // causa piu' probabile per cui la card non si vedeva.
  requestAnimationFrame(() => {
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
  overlay.hidden = true;
  document.body.classList.remove('revealing');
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
    onHold: () => {
      if (!overlay.hidden) closeReveal();
      else openReveal();
    }
  });
  avatarSlot.appendChild(button);
}
