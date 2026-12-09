// Porting vanilla JS del componente "HoldButton" di reactbits.dev (variante JS+CSS).
// Stessa logica dell'originale React: timer lineare pilotato da rAF che scrive
// --hb-p sul bottone, CSS fa il resto (vedi css/holdbutton.css).
const TAP_MS = 250;
const HIT_PAD = 10;
const LINEAR = t => t;
const EASE_OUT = t => 1 - Math.pow(1 - t, 3);

export function createHoldButton(options = {}) {
  const o = {
    idleHTML: options.idleHTML ?? 'Hold to delete',
    doneHTML: options.doneHTML ?? 'Deleted',
    backgroundColor: options.backgroundColor ?? '#27272a',
    fillColor: options.fillColor ?? '#5227FF',
    textColor: options.textColor ?? '#f5f5f5',
    fillTextColor: options.fillTextColor ?? '#ffffff',
    size: options.size ?? 'md',
    radius: options.radius ?? 14,
    fillDirection: options.fillDirection === 'up' ? 'up' : 'right',
    holdTime: options.holdTime ?? 2000,
    releaseTime: options.releaseTime ?? 200,
    pressScale: options.pressScale ?? 0.97,
    wave: options.wave ?? true,
    waveAmplitude: options.waveAmplitude ?? 6,
    glow: options.glow ?? true,
    resetAfter: options.resetAfter ?? 1200,
    disabled: options.disabled ?? false,
    onHold: options.onHold,
    onTap: options.onTap,
    className: options.className ?? ''
  };

  const hintId = `hb-hint-${Math.random().toString(36).slice(2, 9)}`;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `hold-button hold-button--${o.size}${o.className ? ` ${o.className}` : ''}`;
  button.disabled = o.disabled;
  button.dataset.phase = 'idle';
  button.dataset.direction = o.fillDirection;
  if (o.glow) button.dataset.glow = 'true';
  button.setAttribute('aria-describedby', hintId);
  button.style.setProperty('--hb-radius', `${o.radius}px`);
  button.style.setProperty('--hb-bg', o.backgroundColor);
  button.style.setProperty('--hb-fill', o.fillColor);
  button.style.setProperty('--hb-text', o.textColor);
  button.style.setProperty('--hb-fill-text', o.fillTextColor);
  button.style.setProperty('--hb-hold', `${o.holdTime}ms`);
  button.style.setProperty('--hb-cycles', String(o.holdTime / 1100));
  button.style.setProperty('--hb-release', `${o.releaseTime}ms`);
  button.style.setProperty('--hb-press', String(o.pressScale));
  button.style.setProperty('--hb-wave', `${o.wave ? o.waveAmplitude : 0}px`);

  const labelsHTML = `
    <span class="hold-button__idle">${o.idleHTML}</span>
    <span class="hold-button__done">${o.doneHTML}</span>
  `;
  button.innerHTML = `
    <span class="hold-button__pulse" aria-hidden="true"></span>
    <span class="hold-button__label">${labelsHTML}</span>
    <span class="hold-button__clip" aria-hidden="true">
      <span class="hold-button__fill">
        <span class="hold-button__label hold-button__label--fill">${labelsHTML}</span>
      </span>
      <span class="hold-button__crest" aria-hidden="true">
        <span class="hold-button__label hold-button__label--fill">${labelsHTML}</span>
      </span>
    </span>
    <span id="${hintId}" class="hold-button__sr">Press and hold for ${Math.round(o.holdTime / 100) / 10} seconds to confirm</span>
  `;

  let phase = 'idle';
  let input = null;
  const gesture = { pointerId: null, start: 0, rect: null };
  const timers = { complete: 0, reset: 0 };
  const motion = { raf: 0, p: 0, from: 0, to: 0, start: 0 };

  const setPhase = (next, kind = null) => {
    phase = next;
    input = kind;
    button.dataset.phase = next;
    if (kind) button.dataset.input = kind;
    else delete button.dataset.input;
  };

  const clearTimers = () => {
    clearTimeout(timers.complete);
    clearTimeout(timers.reset);
  };

  const drive = (to, duration, ease) => {
    cancelAnimationFrame(motion.raf);
    motion.from = motion.p;
    motion.to = to;
    motion.start = performance.now();
    const step = now => {
      const t = duration > 0 ? Math.min(1, (now - motion.start) / duration) : 1;
      motion.p = motion.from + (motion.to - motion.from) * ease(t);
      button.style.setProperty('--hb-p', motion.p.toFixed(4));
      if (t < 1) {
        motion.raf = requestAnimationFrame(step);
        return;
      }
      motion.raf = 0;
      if (motion.to === 1) complete();
    };
    motion.raf = requestAnimationFrame(step);
  };

  const complete = () => {
    if (phase !== 'holding') return;
    if (performance.now() - gesture.start < o.holdTime - 50) return;
    clearTimers();
    setPhase('done', input);
    o.onHold?.();
    if (o.resetAfter > 0) {
      timers.reset = setTimeout(() => {
        setPhase('idle');
        drive(0, o.releaseTime, EASE_OUT);
      }, o.resetAfter);
    }
  };

  const begin = kind => {
    if (o.disabled || phase !== 'idle') return false;
    gesture.start = performance.now();
    gesture.rect = button.getBoundingClientRect();
    setPhase('holding', kind);
    drive(1, o.holdTime, LINEAR);
    timers.complete = setTimeout(complete, o.holdTime + 100);
    return true;
  };

  const release = ({ drifted = false } = {}) => {
    if (phase !== 'holding') return;
    clearTimers();
    const held = performance.now() - gesture.start;
    setPhase('idle');
    drive(0, o.releaseTime, EASE_OUT);
    if (!drifted && held < TAP_MS) o.onTap?.();
  };

  const handlePointerDown = e => {
    if (e.button !== 0 || !e.isPrimary || gesture.pointerId !== null) return;
    if (!begin('pointer')) return;
    gesture.pointerId = e.pointerId;
    try {
      button.setPointerCapture(e.pointerId);
    } catch {}
  };

  const endPointer = (e, opts) => {
    if (e.pointerId !== gesture.pointerId) return;
    gesture.pointerId = null;
    try {
      if (button.hasPointerCapture(e.pointerId)) button.releasePointerCapture(e.pointerId);
    } catch {}
    release(opts);
  };

  const handlePointerMove = e => {
    if (e.pointerId !== gesture.pointerId) return;
    const r = gesture.rect;
    if (!r) return;
    const out =
      e.clientX < r.left - HIT_PAD ||
      e.clientX > r.right + HIT_PAD ||
      e.clientY < r.top - HIT_PAD ||
      e.clientY > r.bottom + HIT_PAD;
    if (out) endPointer(e, { drifted: true });
  };

  const handlePointerLeave = e => {
    if (e.pointerType !== 'touch') endPointer(e, { drifted: true });
  };

  const handleKeyDown = e => {
    if (e.key === 'Escape') {
      if (input === 'key') release({ drifted: true });
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) begin('key');
    }
  };

  const handleKeyUp = e => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (input === 'key') release();
    }
  };

  const measure = () => {
    button.style.setProperty('--hb-w', `${button.offsetWidth}px`);
    button.style.setProperty('--hb-h', `${button.offsetHeight}px`);
  };
  measure();
  const resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(button);

  const cancelOnBlur = () => endPointer({ pointerId: gesture.pointerId }, { drifted: true });
  const onVisibility = () => {
    if (document.hidden && phase === 'holding') cancelOnBlur();
  };

  button.addEventListener('pointerdown', handlePointerDown);
  button.addEventListener('pointermove', handlePointerMove);
  button.addEventListener('pointerup', e => endPointer(e));
  button.addEventListener('pointercancel', e => endPointer(e, { drifted: true }));
  button.addEventListener('lostpointercapture', e => endPointer(e, { drifted: true }));
  button.addEventListener('pointerleave', handlePointerLeave);
  button.addEventListener('keydown', handleKeyDown);
  button.addEventListener('keyup', handleKeyUp);
  button.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('blur', cancelOnBlur);
  document.addEventListener('visibilitychange', onVisibility);

  button.destroy = () => {
    clearTimers();
    cancelAnimationFrame(motion.raf);
    resizeObserver.disconnect();
    window.removeEventListener('blur', cancelOnBlur);
    document.removeEventListener('visibilitychange', onVisibility);
  };

  return button;
}
