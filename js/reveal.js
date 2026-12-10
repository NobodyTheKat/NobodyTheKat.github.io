import { createHoldButton } from './holdbutton.js';
import { createLanyard } from './lanyard.js';

const avatarSlot = document.getElementById('avatar-slot');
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
    // tieni premuto per mostrare la card; tieni premuto di nuovo per chiuderla
    // (niente "click fuori per chiudere", e niente doppia apertura)
    onHold: () => {
      if (lanyardInstance) closeReveal();
      else openReveal();
    }
  });
  avatarSlot.appendChild(button);
}
