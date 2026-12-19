import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import gsap from 'gsap';
import { assetUrl } from './assets';
import { entranceSession, type EntrancePhase } from './entranceSession';
import { armShapes, armAngles, fissure } from './scene/flakeDesign';
import Wordmark from './Wordmark';
import './entrance.css';

export type EntrancePose = { assembly: number; pullback: number; light: number };
type Props = {
  phase: EntrancePhase;
  pose: RefObject<EntrancePose>;
  ready: boolean;
  failed: boolean;
  paused: boolean;
  onRetry: () => void;
};

const loaderComplete = 5.95;
const revealStart = 6.47;
const revealDuration = 1.93;
const ambientFlakes = [
  [8, 21, 15, 0], [29, 12, 10, 1], [49, 26, 14, 3], [68, 13, 20, 2],
  [13, 64, 22, 4], [37, 58, 12, 2], [65, 55, 11, 0], [81, 47, 20, 5],
];

export default function Entrance({ phase, pose, ready, failed, paused, onRetry }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const playback = useRef<gsap.core.Timeline | null>(null);
  const [smokeReady, setSmokeReady] = useState(false);
  const [stageStep, setStageStep] = useState(() => entranceSession.time >= 4.55 ? 2 : entranceSession.time >= 2.15 ? 1 : 0);
  const reduceMotion = useRef(paused);
  const assetsReady = useRef(false);
  assetsReady.current = ready && smokeReady;

  useEffect(() => {
    const smoke = new Image();
    // The existing gradient covers the reveal if the decorative image fails.
    smoke.onload = smoke.onerror = () => setSmokeReady(true);
    smoke.src = assetUrl('smoke-front.webp');
    return () => { smoke.onload = smoke.onerror = null; };
  }, []);

  const startReveal = useCallback(() => {
    const motion = playback.current;
    if (!motion || entranceSession.state !== 'completed' || motion.time() < revealStart) return;
    if (!assetsReady.current && !entranceSession.useArtwork) return;
    entranceSession.setPhase('transition');
    motion.play();
  }, []);

  const finishEntrance = useCallback(() => {
    Object.assign(pose.current, { assembly: 0, pullback: 0, light: 0 });
    entranceSession.setPhase('interactive');
  }, [pose]);

  useLayoutEffect(() => {
    if (reduceMotion.current) { finishEntrance(); return; }
    const node = root.current!;
    const reduced = reduceMotion.current;
    const resumeTime = entranceSession.time;
    entranceSession.startedAt ??= performance.now();

    const ctx = gsap.context(() => {
      const $ = gsap.utils.selector(node);
      const cluster = $('.entrance-crystal');
      const center = $('.crystal-center');
      const fragments = $('.crystal-fragment');
      const pulse = $('.crystal-pulse');
      const wordmark = $('.entrance-wordmark');
      const wordmarkLight = $('.entrance-wordmark-light');
      const motion = gsap.timeline({
        paused: true,
        onUpdate: () => { entranceSession.time = motion.time(); },
        onComplete: finishEntrance,
      });
      playback.current = motion;

      if (reduced) {
        motion.set($('.crystal-face'), { opacity: 1 })
          .set($('.crystal-stroke'), { strokeDashoffset: 0 })
          .set(pulse, { opacity: .22, strokeDashoffset: 0 })
          .set(wordmark, { opacity: 1 }, loaderComplete);
      } else {
        motion.set($('.crystal-face'), { opacity: .04 })
          .set(fragments, { opacity: .24 })
          .fromTo(cluster, { opacity: .34, scale: .90 }, { opacity: 1, scale: 1, duration: .75, ease: 'power2.out' }, 0)
          .fromTo(center, { scale: .65, opacity: .65 }, { scale: 1.15, opacity: 1, duration: .70, ease: 'power2.out' }, .08);

        fragments.forEach((fragment, i) => {
          const face = fragment.querySelector('.crystal-face');
          const edge = fragment.querySelector('.crystal-edge');
          const vein = fragment.querySelector('.crystal-vein');
          const start = .42 + i * .32;
          motion.to(fragment, { opacity: 1, duration: .45, ease: 'power2.out' }, start);
          if (face) motion.to(face, { opacity: 1, duration: .75, ease: 'sine.inOut' }, start);
          if (edge) motion.to(edge, { strokeDashoffset: 0, duration: .90, ease: 'power2.out' }, start + .05);
          if (vein) motion.to(vein, { strokeDashoffset: 0, duration: .95, ease: 'sine.inOut' }, start + .18);
        });

        motion.to(cluster, { rotationY: 36, rotationX: 7, rotationZ: -11, scale: 1.03, duration: 1.35, ease: 'sine.inOut' }, 2.15)
          .to(cluster, { rotationY: -24, rotationX: -5, rotationZ: 9, scale: 1.05, duration: 1.25, ease: 'sine.inOut' }, 3.50)
          .to(cluster, { rotationY: 0, rotationX: 0, rotationZ: 0, scale: 1, duration: 1.20, ease: 'power2.inOut' }, 4.75)
          .to(center, { scale: 1.38, duration: 1.10, ease: 'sine.inOut' }, 3.65)
          .to(center, { scale: 1, duration: 1.10, ease: 'power2.out' }, 4.75)
          .to(pulse, { opacity: .95, strokeDashoffset: 0, duration: .78, ease: 'power2.out' }, 4.35)
          .to(pulse, { opacity: .20, duration: .78, ease: 'sine.out' }, 5.17)
          .to(wordmark, { opacity: 1, duration: .68, ease: 'sine.out' }, 4.72)
          .fromTo(wordmarkLight, { backgroundPosition: '100% 0' },
            { backgroundPosition: '0% 0', duration: 1.10, ease: 'sine.inOut' }, 4.90);
      }

      motion.call(() => setStageStep(1), [], 2.15)
        .call(() => setStageStep(2), [], 4.55)
        .call(() => entranceSession.setPhase('completed'), [], loaderComplete)
        .addPause(revealStart, startReveal)
        .addLabel('reveal', revealStart);

      if (reduced) {
        motion.to(node, { opacity: 0, duration: .22 }, 'reveal');
      } else {
        const front = $('.entrance-smoke');
        const back = $('.entrance-smoke-tail');
        motion.to(cluster, { scale: .88, duration: .19, ease: 'power2.in' }, 'reveal')
          .to(pulse, { opacity: 1, duration: .17 }, 'reveal')
          .to(center, { scale: 1.65, opacity: 0, duration: .32 }, 'reveal+=0.16');
        fragments.forEach((fragment, i) => {
          const angle = armAngles[i] * Math.PI / 180;
          motion.to(fragment, {
            x: () => Math.sin(angle) * innerWidth * .51, y: () => -Math.cos(angle) * innerHeight * .57,
            z: 240 + i % 3 * 80, rotationZ: (i % 2 ? 1 : -1) * 34, rotationX: 31 + i * 12, scale: 1.4 + i % 2 * .55,
            duration: .68, ease: 'power2.in',
          }, revealStart + .18 + i % 3 * .023)
            .to(fragment, { opacity: 0, duration: .18, ease: 'sine.out' }, revealStart + .62 + i % 3 * .028);
        });
        motion.fromTo(front, { xPercent: -39, scale: 1.15, opacity: 0 }, { xPercent: 0, scale: 1.28, opacity: 1, duration: .49, ease: 'power2.out' }, 'reveal+=0.16')
          .fromTo(back, { xPercent: -33, scale: 1.18, opacity: 0 }, { xPercent: 0, scale: 1.34, opacity: .77, duration: .54 }, 'reveal+=0.29')
          .to($('.entrance-veil'), { opacity: 0, duration: .28 }, 'reveal+=0.59')
          .to(pose.current, { assembly: 0, pullback: 0, duration: 1.12, ease: 'power2.out' }, 'reveal+=0.55')
          .to(pose.current, { light: 1, duration: .46, ease: 'sine.inOut' }, 'reveal+=0.76')
          .to(pose.current, { light: 0, duration: .60, ease: 'sine.out' }, 'reveal+=1.22')
          .to(front, { xPercent: 31, opacity: 0, duration: .83, ease: 'sine.inOut' }, 'reveal+=0.84')
          .to(back, { xPercent: 39, opacity: 0, duration: 1.01, ease: 'sine.inOut' }, 'reveal+=0.89')
          .to($('.entrance-controls'), { opacity: 0, duration: .20 }, 'reveal+=0.22')
          .to(wordmark, { opacity: 0, duration: .44, ease: 'sine.inOut' }, 'reveal+=0.74')
          .to('body>#root>header', { opacity: 1, duration: .34, ease: 'sine.out' }, 'reveal+=1.16')
          .to('#loadout-scene .identity > *', { opacity: 1, y: 0, duration: .42, stagger: .06, ease: 'power2.out' }, 'reveal+=1.23')
          .to({}, { duration: .01 }, revealStart + revealDuration - .01);
      }

      motion.seek(resumeTime, true);
      if (resumeTime < revealStart || entranceSession.state === 'transition') motion.play();
      else startReveal();
    }, node);

    return () => {
      ctx.revert();
      playback.current = null;
      if (entranceSession.state === 'interactive') Object.assign(pose.current, { assembly: 0, pullback: 0, light: 0 });
    };
  }, [pose, startReveal, finishEntrance]);

  useLayoutEffect(() => { startReveal(); }, [ready, smokeReady, startReveal]);

  const assetError = phase === 'completed' && failed && !entranceSession.useArtwork;
  const statusText = phase === 'transition' ? 'Scene ready'
    : assetError ? '3D scene failed to load'
    : phase === 'completed' ? ready ? 'Scene ready' : 'Loading 3D scene…'
    : ['Igniting core lattice…', 'Charging crystal veins…', 'Composing Cinder–01…'][stageStep];

  return <div ref={root} className="entrance" data-phase={phase} aria-label="Cinder–01 introduction">
    <div className="entrance-veil" />
    <div className="entrance-ambient" aria-hidden="true" hidden={phase === 'transition' || paused}>
      {ambientFlakes.map(([left, top, size, delay], i) => <svg key={i} viewBox="0 0 256 256" style={{
        left: left + '%', top: top + '%', width: size, '--drift-delay': -delay + 's',
      } as CSSProperties}>
        {armAngles.map(angle => <polygon key={angle} points={armShapes[i % 3]} transform={`rotate(${angle} 128 128)`} />)}
      </svg>)}
    </div>
    <div className="entrance-smoke entrance-smoke-tail" aria-hidden="true" />
    <div className="entrance-smoke" aria-hidden="true" />
    <div className="entrance-crystal" aria-hidden="true">
      <svg className="crystal-defs" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="molten-face" x2="1" y2="1"><stop stopColor="#ed9a53" /><stop offset=".21" stopColor="#782719" /><stop offset=".41" stopColor="#c65a29" /><stop offset=".57" stopColor="#3d160e" /><stop offset=".81" stopColor="#b6421c" /><stop offset="1" stopColor="#ec8b40" /></linearGradient>
        </defs>
      </svg>
      <div className="crystal-center" />
      {armAngles.map((angle) => <div className="crystal-fragment" key={angle}><svg viewBox="0 0 256 256">
        <g transform={`rotate(${angle} 128 128)`}>
          <polygon points={armShapes[0]} fill="#5a2514" stroke="#824424" strokeWidth="2" transform="translate(2 4)" />
          <polygon className="crystal-face" points={armShapes[0]} fill="url(#molten-face)" stroke="#f58e48" strokeWidth="1.2" />
          <path d="M128 128 128 11" className="crystal-edge crystal-stroke" pathLength="1" />
          <path d={fissure} className="crystal-vein crystal-stroke" pathLength="1" />
          <path d="M128 128 128 12" className="crystal-pulse" pathLength="1" />
        </g>
      </svg></div>)}
    </div>
    <div className="entrance-wordmark" aria-hidden="true">
      <Wordmark />
      <span className="entrance-wordmark-light" />
    </div>
    <div className="entrance-controls">
      <p role="status">{statusText}</p>

      {assetError ? <div className="entrance-error-actions">
        <button type="button" onClick={() => { entranceSession.focusAfterReveal = true; onRetry(); }}>Retry loading</button>
        <button type="button" className="entrance-fallback" onClick={() => {
          entranceSession.useArtwork = true;
          entranceSession.focusAfterReveal = true;
          startReveal();
        }}>Artwork preview <span aria-hidden="true">↗</span></button>
      </div> : phase !== 'transition' && <button type="button" className="entrance-skip" onClick={() => {
        entranceSession.focusAfterReveal = true;
        finishEntrance();
      }}>Skip intro <span aria-hidden="true">↗</span></button>}
    </div>
  </div>;
}
