// Porting vanilla del componente "GradualBlur" di reactbits.dev.
// Props principali (passate come oggetto a createGradualBlur):
//   position: 'top'|'bottom'|'left'|'right'  -- bordo verso cui cresce la sfocatura
//   target:   'parent'|'page'                -- resta dentro il genitore o fissa alla finestra
//   height:   quanto si estende la sfocatura dal bordo (es. '8rem')
//   strength: quanto sfocato diventa il bordo (ogni unita' ~12px di blur)
//   layers:   quanti strati sovrapposti (piu' alto = sfumatura piu' morbida)
//   tint:     colore in cui il contenuto sfuma al bordo (di solito il colore di sfondo)
const CURVES = {
  linear: t => t,
  bezier: t => t * t * (3 - 2 * t),
  'ease-in': t => t * t,
  'ease-out': t => 1 - (1 - t) * (1 - t),
  'ease-in-out': t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
};
const DIRECTIONS = { top: 'to top', bottom: 'to bottom', left: 'to left', right: 'to right' };
const clamp01 = v => Math.min(Math.max(v, 0), 1);
const toLength = v => (typeof v === 'number' ? `${v}px` : v);
const toTime = v => (typeof v === 'number' ? `${v}s` : v);

function findScroller(container, root, target, vertical) {
  if (container) return typeof container === 'string' ? document.querySelector(container) : container;
  if (target === 'page') return window;
  const parent = root.parentElement;
  if (!parent) return null;
  const scrolls = node => {
    const style = getComputedStyle(node);
    return /(auto|scroll|overlay)/.test(vertical ? style.overflowY : style.overflowX);
  };
  const sibling = Array.from(parent.children).find(child => child !== root && scrolls(child));
  return sibling || (scrolls(parent) ? parent : null);
}

export function createGradualBlur(options = {}) {
  const o = {
    position: options.position ?? 'bottom',
    target: options.target ?? 'parent',
    height: options.height ?? '6rem',
    width: options.width,
    strength: options.strength ?? 2,
    layers: options.layers ?? 8,
    curve: options.curve ?? 'linear',
    exponential: options.exponential ?? true,
    opacity: options.opacity ?? 1,
    saturation: options.saturation ?? 1,
    tint: options.tint ?? 'transparent',
    autoHide: options.autoHide ?? false,
    container: options.container,
    hoverIntensity: options.hoverIntensity ?? 1,
    duration: options.duration ?? 0.3,
    easing: options.easing ?? 'ease-out',
    zIndex: options.zIndex ?? 1000,
    className: options.className ?? ''
  };

  const edge = DIRECTIONS[o.position] ? o.position : 'bottom';
  const vertical = edge === 'top' || edge === 'bottom';
  const direction = DIRECTIONS[edge];

  const root = document.createElement('div');
  root.className = `gradual-blur ${o.className}`.trim();
  root.setAttribute('aria-hidden', 'true');
  root.style.pointerEvents = 'none';
  root.style.position = o.target === 'page' ? 'fixed' : 'absolute';
  root.style.zIndex = String(o.zIndex);
  if (edge !== 'bottom') root.style.top = '0';
  if (edge !== 'top') root.style.bottom = '0';
  if (edge !== 'right') root.style.left = '0';
  if (edge !== 'left') root.style.right = '0';
  const depth = toLength(vertical ? o.height : (o.width ?? o.height));
  const span = vertical && o.width != null ? toLength(o.width) : null;
  if (vertical) root.style.height = depth; else root.style.width = depth;
  if (vertical && span) { root.style.width = span; root.style.marginInline = 'auto'; }
  if (o.target !== 'page' && !span) root.style.borderRadius = 'inherit';

  const count = Math.min(Math.max(Math.round(o.layers) || 1, 1), 16);
  const shape = CURVES[o.curve] || CURVES.linear;
  const maxBlur = Math.max(o.strength, 0) * 12;
  const level = u => {
    const t = shape(clamp01(u));
    return maxBlur * (o.exponential ? (Math.pow(2, 4 * t) - 1) / 15 : t);
  };
  const boost = Math.pow(Math.max(o.saturation, 0), 1 / count);
  const fade = `${toTime(o.duration)} ${o.easing}`;

  for (let i = 0; i < count; i++) {
    const from = level(i / count);
    const to = level((i + 1) / count);
    const radius = Math.sqrt(Math.max(to * to - from * from, 0));
    const filter = [
      `blur(calc(${radius.toFixed(3)}px * var(--gradual-blur-reveal, 1) * var(--gradual-blur-hover, 1)))`,
      boost !== 1 ? `saturate(calc(1 + ${(boost - 1).toFixed(4)} * var(--gradual-blur-reveal, 1)))` : ''
    ].filter(Boolean).join(' ');
    const mask = `linear-gradient(${direction}, transparent ${((i / count) * 100).toFixed(2)}%, #000 ${(((i + 1) / count) * 100).toFixed(2)}%)`;
    const layer = document.createElement('div');
    Object.assign(layer.style, {
      position: 'absolute', inset: '0', borderRadius: 'inherit',
      backdropFilter: filter, WebkitBackdropFilter: filter,
      maskImage: mask, WebkitMaskImage: mask,
      opacity: String(o.opacity), transition: `backdrop-filter ${fade}, -webkit-backdrop-filter ${fade}`
    });
    root.appendChild(layer);
  }

  if (o.tint && o.tint !== 'transparent') {
    const stops = Array.from({ length: 9 }, (_, k) => {
      const u = k / 8; const t = shape(u);
      const alpha = t * t * t * (t * (t * 6 - 15) + 10);
      return `rgba(0,0,0,${alpha.toFixed(3)}) ${(u * 100).toFixed(1)}%`;
    }).join(', ');
    const wash = document.createElement('div');
    Object.assign(wash.style, {
      position: 'absolute', inset: '0', borderRadius: 'inherit',
      background: o.tint,
      maskImage: `linear-gradient(${direction}, ${stops})`,
      WebkitMaskImage: `linear-gradient(${direction}, ${stops})`,
      opacity: 'calc(var(--gradual-blur-reveal, 1) * min(var(--gradual-blur-hover, 1), 1))',
      transition: `opacity ${fade}`
    });
    root.appendChild(wash);
  }

  if (o.autoHide) {
    const scroller = findScroller(o.container, root, o.target, vertical);
    if (scroller) {
      const element = scroller instanceof Element ? scroller : null;
      const start = edge === 'top' || edge === 'left';
      const update = () => {
        const page = document.documentElement;
        const offset = element ? (vertical ? element.scrollTop : element.scrollLeft) : (vertical ? window.scrollY : window.scrollX);
        const limit = element ? (vertical ? element.scrollHeight - element.clientHeight : element.scrollWidth - element.clientWidth) : (vertical ? page.scrollHeight - window.innerHeight : page.scrollWidth - window.innerWidth);
        const box = root.getBoundingClientRect();
        const reach = Math.max(vertical ? box.height : box.width, 1);
        const room = start ? offset : limit - offset;
        root.style.setProperty('--gradual-blur-reveal', clamp01(room / reach).toFixed(3));
      };
      update();
      const source = element ?? window;
      source.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
    }
  }

  if (o.hoverIntensity !== 1) {
    let frame = 0, inside = false, point = null;
    const check = () => {
      frame = 0;
      if (!point) return;
      const box = root.getBoundingClientRect();
      const now = point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
      if (now === inside) return;
      inside = now;
      root.style.setProperty('--gradual-blur-hover', inside ? String(Math.max(o.hoverIntensity, 0)) : '1');
    };
    window.addEventListener('pointermove', e => {
      point = { x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(check);
    }, { passive: true });
  }

  return root;
}
