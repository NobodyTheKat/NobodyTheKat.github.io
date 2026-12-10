// Porting vanilla, adattato, del componente "FallingText" di reactbits.dev.
// Invece di spezzare del testo in parole/lettere generate, fa cadere elementi
// DOM gia' esistenti (lettere, parole, slot...). matter-js viene caricato da
// CDN solo quando serve davvero (al primo trigger), non al caricamento pagina.
const STEP = 1000 / 120;
const WALL = 400;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

let matterPromise = null;
function loadMatter() {
  if (window.Matter) return Promise.resolve(window.Matter);
  if (matterPromise) return matterPromise;
  matterPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/matter-js@0.19.0/build/matter.min.js';
    script.onload = () => resolve(window.Matter);
    script.onerror = () => reject(new Error('matter-js non caricato'));
    document.head.appendChild(script);
  });
  return matterPromise;
}

export async function createFallingText(elements, options = {}) {
  const o = {
    gravity: options.gravity ?? 1,
    bounciness: options.bounciness ?? 0.3,
    scatter: options.scatter ?? 0.6,
    stagger: options.stagger ?? 0.03,
    order: options.order ?? 'random',
    draggable: options.draggable ?? true,
    mouseConstraintStiffness: options.mouseConstraintStiffness ?? 0.2,
    cursorPush: options.cursorPush ?? 0.5
  };

  const valid = elements.filter(Boolean);

  // PASSO 1: misura TUTTI i rettangoli mentre tutto e' ancora nel flusso
  // normale della pagina (nessuna mutazione ancora) -- era il bug di prima:
  // misurare e mutare nello stesso ciclo falsava le misure successive
  // (reflow a meta' giro) causando dimensioni sbagliate e "teletrasporti".
  const rects = valid.map(el => el.getBoundingClientRect());

  // PASSO 2: ora congela ogni elemento esattamente dov'era.
  const pieces = valid.map((element, i) => {
    const r = rects[i];
    element.style.animation = 'none'; // stacca eventuali animazioni CSS residue (forwards)
    element.style.position = 'fixed';
    element.style.left = '0';
    element.style.top = '0';
    element.style.margin = '0';
    element.style.width = `${r.width}px`;
    element.style.height = `${r.height}px`;
    element.style.transition = 'none';
    element.style.transform = `translate3d(${r.left}px, ${r.top}px, 0)`;
    element.style.zIndex = '1000';
    if (element.tagName === 'A') element.addEventListener('click', e => e.preventDefault());
    return { element, w: r.width, h: r.height, left: r.left, top: r.top };
  });

  const Matter = await loadMatter();

  const engine = Matter.Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
  engine.gravity.y = clamp(o.gravity, -3, 4) * 1.4;

  let floor, left, right, ceiling;
  const makeWalls = () => {
    [floor, left, right, ceiling].forEach(body => body && Matter.Composite.remove(engine.world, body));
    floor = Matter.Bodies.rectangle(innerWidth / 2, innerHeight + WALL / 2, 10000, WALL, { isStatic: true, friction: 0.8 });
    left = Matter.Bodies.rectangle(-WALL / 2, innerHeight / 2, WALL, 10000, { isStatic: true, friction: 0.3 });
    right = Matter.Bodies.rectangle(innerWidth + WALL / 2, innerHeight / 2, WALL, 10000, { isStatic: true, friction: 0.3 });
    ceiling = Matter.Bodies.rectangle(innerWidth / 2, -WALL / 2, 10000, WALL, { isStatic: true, friction: 0.3 });
    Matter.Composite.add(engine.world, [floor, left, right, ceiling]);
  };
  makeWalls();

  const shuffled = pieces.map((_, i) => i).sort(() => Math.random() - 0.5);
  pieces.forEach((piece, index) => {
    const body = Matter.Bodies.rectangle(
      piece.left + piece.w / 2,
      piece.top + piece.h / 2,
      Math.max(2, piece.w - 1),
      Math.max(2, piece.h - 1),
      { restitution: clamp(o.bounciness, 0, 1), friction: 0.4, frictionStatic: 0.8, frictionAir: 0.012, density: 0.0015, slop: 0.02 }
    );
    Matter.Body.setStatic(body, true);
    piece.body = body;
    piece.px = body.position.x;
    piece.py = body.position.y;
    piece.pa = 0;
    piece.at = (o.order === 'random' ? shuffled.indexOf(index) : index) * Math.max(0, o.stagger);
    piece.released = false;
  });
  Matter.Composite.add(engine.world, pieces.map(p => p.body));

  const byBody = new Map(pieces.map(p => [p.body, p]));
  Matter.Events.on(engine, 'collisionStart', event => {
    const down = Math.sign(engine.gravity.y) || 1;
    for (const pair of event.pairs) {
      const a = byBody.get(pair.bodyA);
      const b = byBody.get(pair.bodyB);
      if (!a || !b || a.released === b.released) continue;
      const [moving, still] = a.released ? [a, b] : [b, a];
      if ((still.body.position.y - moving.body.position.y) * down > still.h * 0.25) still.knocked = true;
    }
  });

  let raf = 0;
  let last = 0;
  let clock = 0;
  let accumulator = 0;
  let drag = null;
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, time: 0 };

  const release = piece => {
    piece.released = true;
    Matter.Body.setStatic(piece.body, false);
    Matter.Sleeping.set(piece.body, false);
    const kick = clamp(o.scatter, 0, 1) * (piece.knocked ? 0.4 : 1);
    Matter.Body.setVelocity(piece.body, { x: (Math.random() - 0.5) * 6 * kick, y: -Math.random() * 2.5 * kick });
    Matter.Body.setAngularVelocity(piece.body, (Math.random() - 0.5) * 0.12 * kick);
  };

  // Rete di sicurezza: qualunque cosa succeda nessun pezzo puo' davvero
  // "sparire" fuori dalla pagina.
  const clampToViewport = () => {
    for (const piece of pieces) {
      const b = piece.body;
      const maxX = innerWidth + 300, minX = -300;
      const maxY = innerHeight + 300, minY = -300;
      let { x, y } = b.position;
      let changed = false;
      if (x > maxX) { x = maxX; changed = true; } else if (x < minX) { x = minX; changed = true; }
      if (y > maxY) { y = maxY; changed = true; } else if (y < minY) { y = minY; changed = true; }
      if (changed) {
        Matter.Body.setPosition(b, { x, y });
        Matter.Body.setVelocity(b, { x: 0, y: 0 });
      }
    }
  };

  const draw = alpha => {
    for (const piece of pieces) {
      const { body } = piece;
      const x = piece.px + (body.position.x - piece.px) * alpha;
      const y = piece.py + (body.position.y - piece.py) * alpha;
      const angle = piece.pa + (body.angle - piece.pa) * alpha;
      piece.element.style.transform = `translate3d(${(x - piece.w / 2).toFixed(2)}px, ${(y - piece.h / 2).toFixed(2)}px, 0) rotate(${angle.toFixed(4)}rad)`;
    }
  };

  const frame = now => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    clock += dt;
    for (const piece of pieces) if (!piece.released && (clock >= piece.at || piece.knocked)) release(piece);
    accumulator += dt * 1000;
    while (accumulator >= STEP) {
      for (const piece of pieces) {
        piece.px = piece.body.position.x;
        piece.py = piece.body.position.y;
        piece.pa = piece.body.angle;
      }
      Matter.Engine.update(engine, STEP);
      accumulator -= STEP;
    }
    clampToViewport();
    draw(accumulator / STEP);
    raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  const onDown = event => {
    event.preventDefault();
    if (!o.draggable) return;
    const point = { x: event.clientX, y: event.clientY };
    const bodies = pieces.filter(p => p.released).map(p => p.body);
    const hit = Matter.Query.point(bodies, point)[0];
    if (!hit) return;
    Matter.Sleeping.set(hit, false);
    const constraint = Matter.Constraint.create({
      pointA: point,
      bodyB: hit,
      pointB: { x: point.x - hit.position.x, y: point.y - hit.position.y },
      stiffness: clamp(o.mouseConstraintStiffness, 0.01, 1),
      damping: 0.08,
      length: 0
    });
    Matter.Composite.add(engine.world, constraint);
    drag = { constraint, id: event.pointerId };
    wake();
  };

  const onMove = event => {
    const point = { x: event.clientX, y: event.clientY };
    const now = performance.now();
    const dt = Math.max(1, now - pointer.time);
    if (pointer.time && dt < 120) {
      const blend = Math.min(1, dt / 40);
      pointer.vx += ((point.x - pointer.x) / dt - pointer.vx) * blend;
      pointer.vy += ((point.y - pointer.y) / dt - pointer.vy) * blend;
    } else {
      pointer.vx = 0;
      pointer.vy = 0;
    }
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.time = now;
    if (drag && event.pointerId === drag.id) {
      drag.constraint.pointA = point;
      return;
    }
    const push = clamp(o.cursorPush, 0, 2);
    const speed = Math.hypot(pointer.vx, pointer.vy);
    if (!push || speed < 0.35) return;
    let touched = false;
    for (const piece of pieces) {
      if (!piece.released) continue;
      const { body } = piece;
      const reach = Math.max(piece.w, piece.h) / 2 + 18;
      const distance = Math.hypot(body.position.x - point.x, body.position.y - point.y);
      if (distance > reach) continue;
      if (now - (piece.pushed || 0) < 60) continue;
      piece.pushed = now;
      const falloff = 1 - (distance / reach) ** 2;
      const kick = Math.min(20, speed * push * falloff * 16);
      Matter.Sleeping.set(body, false);
      Matter.Body.setVelocity(body, {
        x: body.velocity.x + (pointer.vx / speed) * kick,
        y: body.velocity.y + (pointer.vy / speed) * kick - kick * 0.7
      });
      Matter.Body.setAngularVelocity(body, body.angularVelocity + (Math.random() - 0.5) * 0.06 * push);
      touched = true;
    }
    if (touched) wake();
  };

  const onUp = event => {
    if (!drag || event.pointerId !== drag.id) return;
    Matter.Composite.remove(engine.world, drag.constraint);
    drag = null;
  };

  window.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('resize', makeWalls);

  wake();
}
