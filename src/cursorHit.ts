// The DOM surface carries the scene's latest raycast hit for the shared cursor.
export function setCursorHit(surface: HTMLElement | null, hit: boolean) {
  if (!surface || surface.hasAttribute('data-cursor-hit') === hit) return;
  surface.toggleAttribute('data-cursor-hit', hit);
  surface.dispatchEvent(new Event('cursorhit', { bubbles: true }));
}
