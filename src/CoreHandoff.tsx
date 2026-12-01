import { useLayoutEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// The chamber and the equipped card supply both endpoints in viewport coordinates.
export default function CoreHandoff({ enabled, project }: { enabled: boolean; project: number }) {
  const dot = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!enabled) return;
    const pin = document.querySelector('.core-pin'), badge = document.querySelector('.project[aria-pressed=true] .equip-state'), orb = dot.current;
    if (!pin || !badge || !orb) return;
    function draw(progress: number) {
      if (!orb || !pin || !badge) return;
      if (progress <= 0 || progress >= 1) { orb.style.opacity = '0'; return; }
      const from = pin.getBoundingClientRect(), to = badge.getBoundingClientRect();
      const t = progress * progress * (3 - 2 * progress), startX = from.left + from.width / 2, startY = from.top + from.height / 2;
      const x = startX + (to.left + 3 - startX) * t, y = startY + (to.top + to.height / 2 - startY) * t - 55 * Math.sin(Math.PI * t);
      orb.style.opacity = String(Math.min(1, progress * 7, (1 - progress) * 8));
      orb.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (1 - .77 * t) + ')';
    }
    const track = ScrollTrigger.create({ trigger: '#loadout', start: () => ScrollTrigger.getById('cinder-story')?.end ?? 0, endTrigger: badge, end: 'center 65%', onUpdate: self => draw(self.progress), onRefresh: self => draw(self.progress) });
    return () => { track.kill(); orb.style.opacity = '0'; };
  }, [enabled, project]);
  return <span className="handoff-orb" ref={dot} aria-hidden="true" />;
}
