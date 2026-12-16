const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Progressive-enhancement version of React Bits' StrokeText for this static,
 * vanilla-JavaScript site. It keeps the original heading as the accessible name.
 */
export function createStrokeText(heading) {
  const label = heading.textContent.trim();
  if (!label || !document.createElementNS) {
    heading.classList.add('stroke-text-ready');
    return;
  }

  const render = () => {
    if (!heading.isConnected) return;

    const computed = getComputedStyle(heading);
    const fontSize = Number.parseFloat(computed.fontSize) || 64;
    const paddingTop = Number.parseFloat(computed.paddingTop) || 0;
    const paddingBottom = Number.parseFloat(computed.paddingBottom) || 0;
    const width = Math.max(1, heading.clientWidth);
    const height = Math.max(1, heading.clientHeight - paddingTop - paddingBottom);
    const outerHeight = heading.getBoundingClientRect().height;
    heading.style.width = `${width}px`;
    heading.style.height = `${outerHeight}px`;
    const svg = document.createElementNS(SVG_NS, 'svg');
    const text = document.createElementNS(SVG_NS, 'text');

    svg.classList.add('stroke-text__svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    text.setAttribute('x', '0');
    text.setAttribute('y', String(fontSize));
    text.setAttribute('fill', 'currentColor');
    text.setAttribute('stroke', 'var(--diamond)');
    text.setAttribute('stroke-width', '1.4');
    text.setAttribute('stroke-linejoin', 'round');
    text.setAttribute('stroke-linecap', 'round');
    text.style.fontFamily = computed.fontFamily;
    text.style.fontSize = `${fontSize}px`;
    text.style.fontWeight = computed.fontWeight;
    text.style.letterSpacing = '-1px';

    Array.from(label).forEach((character, index) => {
      const tspan = document.createElementNS(SVG_NS, 'tspan');
      tspan.classList.add('stroke-text__char');
      tspan.style.setProperty('--char-index', index);
      tspan.textContent = character === ' ' ? '\u00a0' : character;
      text.appendChild(tspan);
    });

    svg.appendChild(text);
    heading.replaceChildren(svg);

    let bounds;
    try {
      bounds = text.getBBox();
    } catch {
      bounds = null;
    }

    if (!bounds?.width || !bounds.height) {
      heading.replaceChildren(document.createTextNode(label));
      heading.classList.add('stroke-text-ready');
      return;
    }

    const padding = Math.max(4, fontSize * 0.08);
    const measuredWidth = bounds.width + padding * 2;
    const measuredHeight = bounds.height + padding * 2;
    svg.setAttribute('viewBox', `${bounds.x - padding} ${bounds.y - padding} ${measuredWidth} ${measuredHeight}`);
    svg.setAttribute('width', String(measuredWidth));
    svg.setAttribute('height', String(measuredHeight));
    heading.style.width = `min(100%, ${measuredWidth}px)`;
    svg.classList.add('stroke-text__svg--ready');
    heading.classList.add('stroke-text-ready');
  };

  if (document.fonts?.ready) {
    document.fonts.ready.then(render, render);
  } else {
    requestAnimationFrame(render);
  }
}
