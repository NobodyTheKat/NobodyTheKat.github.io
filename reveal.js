import { createHoldButton } from './holdbutton.js';
import { createLanyard } from './lanyard.js';

const heheSlot = document.getElementById('hehe-slot');
const overlay = document.getElementById('reveal-overlay');
const mount = document.getElementById('lanyard-mount');
let lanyardInstance = null;

const openReveal = () => {
  document.body.classList.add('revealing');
  overlay.hidden = false;
  lanyardInstance = createLanyard(mount, {
    frontImage: 'assets/profile-card.png',
    backImage: 'assets/profile-card.png',
    strapImage: 'assets/lanyard-strap.png',
    imageFit: 'cover',
    cardColor: '#2a2d35',
    finish: 'glossy',
    metal: 'silver',
    size: 0.62,
    anchor: 'center',
    breeze: 0.6
  });
};

const closeReveal = () => {
  overlay.hidden = true;
  document.body.classList.remove('revealing');
  lanyardInstance?.destroy();
  lanyardInstance = null;
};

// Chiude solo se si clicca lo sfondo dell'overlay, non la card (che e' trascinabile)
overlay.addEventListener('click', e => {
  if (e.target === overlay) closeReveal();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !overlay.hidden) closeReveal();
});

if (heheSlot) {
  const button = createHoldButton({
    idleHTML: '<b>hehe</b><span>secret</span>',
    doneHTML: '<b>hehe</b><span>shown!</span>',
    backgroundColor: 'var(--slot)',
    fillColor: 'var(--diamond)',
    textColor: 'var(--text)',
    fillTextColor: 'var(--bg)',
    radius: 0,
    holdTime: 1400,
    resetAfter: 1400,
    onHold: openReveal
  });
  heheSlot.appendChild(button);
}
