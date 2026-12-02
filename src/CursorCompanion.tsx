import { useEffect } from 'react';
import './cursor.css';

const targets = 'a[href],button:not(:disabled),[role=tab],[role=button],[data-cursor-hit]';
const eligibility = '(any-hover: hover) and (any-pointer: fine)';

export default function CursorCompanion({ enabled, reduced }: { enabled: boolean; reduced: boolean }) {
  useEffect(() => {
    if (!enabled) return;
    const device = matchMedia(eligibility);
    let stop: (() => void) | undefined;
    function sync() {
      stop?.();
      stop = device.matches ? mountCompanion(reduced) : undefined;
    }
    sync();
    device.addEventListener('change', sync);
    return () => { device.removeEventListener('change', sync); stop?.(); };
  }, [enabled, reduced]);
  return null;
}

function mountCompanion(reduced: boolean) {
  const overlay = document.createElement('div');
  overlay.className = 'cursor-companion';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.inert = true;
  overlay.dataset.reduced = String(reduced);
  overlay.dataset.target = 'false';
  overlay.dataset.visible = 'false';
  overlay.dataset.pressed = 'false';
  const projectile = document.createElement('i');
  projectile.className = 'cursor-projectile';
  const ring = document.createElement('i');
  ring.className = 'cursor-ring';
  overlay.append(projectile, ring);
  const particles = reduced ? [] : Array.from({ length: 12 }, () => {
    const node = document.createElement('i');
    node.className = 'cursor-ember';
    overlay.append(node);
    return { node, x: 0, y: 0, life: 0 };
  });
  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  let active = false, targeted = false, pressed = false;
  let pressedPreview: Element | null = null;
  let x = 0, y = 0, bodyX = 0, bodyY = 0, angle = 0, spacing = 0;
  let frame = 0, lastTime = 0, particleIndex = 0, pulse = 0;

  function attach() {
    const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
    const parent = dialogs.length ? dialogs[dialogs.length - 1] : document.body;
    if (overlay.parentElement !== parent) parent.append(overlay);
  }
  attach();
  const observer = new MutationObserver(records => {
    if (!records.some(record => record.type === 'attributes' ||
      [...record.addedNodes, ...record.removedNodes].some(node =>
        node instanceof Element && (node.matches('dialog') || node.querySelector('dialog'))))) return;
    attach();
    refreshTarget();
  });
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });

  function wake() {
    if (!frame && active) frame = requestAnimationFrame(draw);
  }
  function place(node: HTMLElement, px: number, py: number) {
    node.style.transform = 'translate3d(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px,0)';
  }
  function refreshTarget() {
    if (!active) return;
    const hit = document.elementFromPoint(x, y)?.closest(targets);
    const rotating = pressedPreview?.hasAttribute('data-core-rotating') ?? false;
    overlay.toggleAttribute('data-rotating', rotating);
    const next = (rotating || (!!hit && !hit.closest('[aria-disabled=true],[inert]'))) &&
      !(pressed && document.getSelection()?.type === 'Range');
    if (next !== targeted) {
      targeted = next;
      overlay.dataset.target = String(targeted);
      spacing = 0;
    }
    place(ring, x, y);
    wake();
  }
  function move(event: PointerEvent) {
    if (event.pointerType === 'touch') { hide(); return; }
    x = event.clientX;
    y = event.clientY;
    if (!active) {
      active = true;
      bodyX = x;
      bodyY = y;
      lastTime = 0;
      overlay.dataset.visible = 'true';
    }
    refreshTarget();
  }
  function down(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    move(event);
    pressed = true;
    pressedPreview = event.target instanceof Element ? event.target.closest('.core-preview') : null;
    clearTimeout(pulse);
    overlay.dataset.pressed = 'true';
    pulse = window.setTimeout(() => { overlay.dataset.pressed = 'false'; }, 120);
  }
  function up() {
    pressed = false;
    pressedPreview = null;
    refreshTarget();
  }
  function hide() {
    active = false; targeted = false; pressed = false; spacing = 0;
    pressedPreview = null;
    overlay.removeAttribute('data-rotating');
    overlay.dataset.visible = 'false';
    overlay.dataset.target = 'false';
    overlay.dataset.pressed = 'false';
    clearTimeout(pulse);
    cancelAnimationFrame(frame);
    frame = 0;
    for (const particle of particles) { particle.life = 0; particle.node.style.opacity = '0'; }
  }
  function draw(time: number) {
    frame = 0;
    const dt = lastTime ? Math.min(.05, (time - lastTime) / 1000) : 1 / 60;
    lastTime = time;
    const oldX = bodyX, oldY = bodyY;
    const smoothing = reduced || targeted ? 1 : 1 - Math.exp(-dt * 21);
    bodyX += (x - bodyX) * smoothing;
    bodyY += (y - bodyY) * smoothing;
    const dx = bodyX - oldX, dy = bodyY - oldY, distance = Math.hypot(dx, dy);
    if (!reduced && !targeted && distance > .4) {
      const turn = Math.atan2(dy, dx) - angle;
      angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 25));
      const step = 7;
      const first = step - spacing;
      for (let offset = first, i = 0; offset <= distance && i < 6; offset += step, i++) {
        const particle = particles[particleIndex];
        particleIndex = (particleIndex + 1) % particles.length;
        particle.x = oldX + dx * offset / distance - 11;
        particle.y = oldY + dy * offset / distance + 9;
        particle.life = .23;
      }
      spacing = (spacing + distance) % step;
    }
    projectile.style.transform = 'translate3d(' + (bodyX - 11).toFixed(2) + 'px,' + (bodyY + 9).toFixed(2) + 'px,0) rotate(' + angle.toFixed(3) + 'rad)';
    let remaining = false;
    for (const particle of particles) {
      if (particle.life <= 0) continue;
      particle.life = Math.max(0, particle.life - dt);
      particle.y -= dt * 5;
      place(particle.node, particle.x, particle.y);
      particle.node.style.opacity = String((particle.life / .23) ** 1.5 * (targeted ? .18 : .7));
      if (particle.life > 0) remaining = true;
    }
    if (remaining || Math.hypot(x - bodyX, y - bodyY) > .16) wake();
    else lastTime = 0;
  }

  window.addEventListener('pointermove', move, options);
  window.addEventListener('pointerdown', down, options);
  window.addEventListener('pointerup', up, options);
  window.addEventListener('pointercancel', hide, options);
  window.addEventListener('blur', hide, options);
  window.addEventListener('scroll', refreshTarget, { ...options, capture: true });
  window.addEventListener('resize', refreshTarget, options);
  document.addEventListener('cursorhit', refreshTarget, options);
  document.addEventListener('selectionchange', refreshTarget, options);
  document.documentElement.addEventListener('pointerleave', hide, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); }, options);
  return () => { hide(); observer.disconnect(); listeners.abort(); overlay.remove(); };
}
