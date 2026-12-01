import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import gsap from 'gsap';
import { armShapes, armAngles, fissure } from './scene/flakeDesign';
import './entrance.css';

export type EntrancePose = { assembly: number; pullback: number; light: number };
export type EntranceState = 'animating' | 'holding' | 'waiting_assets' | 'asset_error' | 'transitioning' | 'done';
type Props = { pose: RefObject<EntrancePose>; ready: boolean; failed: boolean; paused: boolean; onDone: (focus: boolean) => void; onRetry: () => void };

const animationDuration = 5.95;
const holdDurationMs = 520;
const transitionDuration = 1.93;
const ambientFlakes = [
  [8, 21, 15, 0], [29, 12, 10, 1], [49, 26, 14, 3], [68, 13, 20, 2],
  [13, 64, 22, 4], [37, 58, 12, 2], [65, 55, 11, 0], [81, 47, 20, 5],
];

declare global {
  interface Window {
    __cinderEntrance?: {
      state: EntranceState;
      startedAt: number;
      holdAt?: number;
      transitionAt?: number;
      doneAt?: number;
      entranceMs?: number;
    };
  }
}

export default function Entrance({ pose, ready, failed, paused, onDone, onRetry }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const playback = useRef<gsap.core.Timeline | null>(null);
  const [state, setState] = useState<EntranceState>('animating');
  const [stageStep, setStageStep] = useState<0 | 1 | 2>(0);
  const [slowLoad, setSlowLoad] = useState(false);
  const [skip, setSkip] = useState(false);

  const started = useRef(false);
  const finished = useRef(false);
  const initialReduced = useRef(paused);
  const readyRef = useRef(ready); readyRef.current = ready;
  const failedRef = useRef(failed); failedRef.current = failed;
  const pausedRef = useRef(paused); pausedRef.current = paused;
  const onDoneRef = useRef(onDone); onDoneRef.current = onDone;

  const finish = useCallback((focus: boolean) => {
    if (finished.current) return;
    finished.current = true;
    Object.assign(pose.current, { assembly: 0, pullback: 0, light: 0 });
    if (window.__cinderEntrance) {
      const now = performance.now();
      window.__cinderEntrance.doneAt = now;
      window.__cinderEntrance.state = 'done';
    }
    setState('done');
    onDoneRef.current(focus);
  }, [pose]);

  // Run the deliberate entrance timeline once per mount; rerenders and asset progress cannot restart it.
  useLayoutEffect(() => {
    if (started.current) return;
    started.current = true;
    const node = root.current!;
    const startAt = performance.now();
    window.__cinderEntrance = { state: 'animating', startedAt: startAt };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      const $ = gsap.utils.selector(node);
      const motion = gsap.timeline({
        onComplete: () => {
          if (finished.current) return;
          setState(prev => prev === 'animating' ? 'holding' : prev);
        },
      });
      playback.current = motion;

      if (initialReduced.current) {
        motion
          .set($('.crystal-face'), { opacity: 1 })
          .set($('.crystal-stroke'), { strokeDashoffset: 0 })
          .set($('.crystal-pulse'), { opacity: .22, strokeDashoffset: 0 })
          .fromTo(node, { opacity: 0 }, { opacity: 1, duration: .18 });
        return;
      }

      const cluster = $('.entrance-crystal');
      const center = $('.crystal-center');
      const fragments = $('.crystal-fragment');
      const pulse = $('.crystal-pulse');

      motion
        .set($('.crystal-face'), { opacity: .04 })
        .set(fragments, { opacity: .24 })
        .fromTo(cluster, { opacity: 0, scale: .90 }, { opacity: 1, scale: 1, duration: .75, ease: 'power2.out' }, 0)
        .fromTo(center, { scale: .45, opacity: .2 }, { scale: 1.15, opacity: 1, duration: .70, ease: 'power2.out' }, .08);

      // Ignite each branch progressively around the crystal.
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

      motion
        .call(() => setStageStep(1), [], 2.15)
        .to(cluster, { rotationY: 36, rotationX: 7, rotationZ: -11, scale: 1.03, duration: 1.35, ease: 'sine.inOut' }, 2.15)
        .to(cluster, { rotationY: -24, rotationX: -5, rotationZ: 9, scale: 1.05, duration: 1.25, ease: 'sine.inOut' }, 3.50)
        .call(() => setStageStep(2), [], 4.55)
        .to(cluster, { rotationY: 0, rotationX: 0, rotationZ: 0, scale: 1, duration: 1.20, ease: 'power2.inOut' }, 4.75)
        .to(center, { scale: 1.38, duration: 1.10, ease: 'sine.inOut' }, 3.65)
        .to(center, { scale: 1, duration: 1.10, ease: 'power2.out' }, 4.75)
        .to(pulse, { opacity: .95, strokeDashoffset: 0, duration: .78, ease: 'power2.out' }, 4.35)
        .to(pulse, { opacity: .20, duration: .78, ease: 'sine.out' }, 5.17)
        .to({}, { duration: .02 }, animationDuration - .02);
    }, node);

    return () => {
      gsap.ticker.lagSmoothing(500, 33);
      document.body.style.overflow = previousOverflow;
      ctx.revert();
      playback.current = null;
      if (finished.current) Object.assign(pose.current, { assembly: 0, pullback: 0, light: 0 });
    };
  }, [pose]);

  // Coordinate state transitions between the animation clock and parallel asset loading.
  useEffect(() => {
    if (window.__cinderEntrance) window.__cinderEntrance.state = state;
  }, [state]);

  useEffect(() => {
    if (finished.current) return;
    if (skip && (ready || failed)) {
      finish(true);
      return;
    }
    if (failed && (state === 'animating' || state === 'holding' || state === 'waiting_assets')) {
      playback.current?.progress(1);
      setState('asset_error');
      return;
    }
    if (state === 'holding') {
      if (window.__cinderEntrance && !window.__cinderEntrance.holdAt) {
        window.__cinderEntrance.holdAt = performance.now();
      }
      const holdMs = pausedRef.current ? 120 : holdDurationMs;
      const timer = window.setTimeout(() => {
        if (finished.current) return;
        if (failedRef.current) setState('asset_error');
        else if (readyRef.current) setState('transitioning');
        else setState('waiting_assets');
      }, holdMs);
      return () => window.clearTimeout(timer);
    }
    if (state === 'waiting_assets') {
      if (ready) { setState('transitioning'); return; }
      const timer = window.setTimeout(() => setSlowLoad(true), 3500);
      return () => window.clearTimeout(timer);
    }
  }, [state, ready, failed, skip, finish]);

  // Subtle ongoing motion when asset loading runs longer than the choreography.
  useEffect(() => {
    if (state !== 'waiting_assets' || paused) return;
    const node = root.current;
    if (!node) return;
    const ctx = gsap.context(() => {
      const $ = gsap.utils.selector(node);
      gsap.to($('.crystal-center'), { scale: 1.28, opacity: .85, duration: 1.05, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to($('.crystal-pulse'), { opacity: .52, duration: 1.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }, node);
    return () => ctx.revert();
  }, [state, paused]);

  useLayoutEffect(() => {
    if (state !== 'transitioning') return;
    if (window.__cinderEntrance && !window.__cinderEntrance.transitionAt) {
      const now = performance.now();
      window.__cinderEntrance.transitionAt = now;
      window.__cinderEntrance.entranceMs = Math.round(now - window.__cinderEntrance.startedAt);
    }
    const node = root.current!;
    const ctx = gsap.context(() => {
      const $ = gsap.utils.selector(node);
      const motion = gsap.timeline({ onComplete: () => finish(false) });
      if (pausedRef.current) {
        Object.assign(pose.current, { assembly: 0, pullback: 0, light: 0 });
        motion.to(node, { opacity: 0, duration: .22 });
        return;
      }
      const cluster = $('.entrance-crystal'), fragments = $('.crystal-fragment'), front = $('.entrance-smoke'), back = $('.entrance-smoke-tail');
      motion.to(cluster, { scale: .88, duration: .19, ease: 'power2.in' }, 0)
        .to($('.crystal-pulse'), { opacity: 1, duration: .17 }, 0)
        .to($('.crystal-center'), { scale: 1.65, opacity: 0, duration: .32 }, .16);
      fragments.forEach((fragment, i) => {
        const angle = armAngles[i] * Math.PI / 180;
        motion.to(fragment, {
          x: Math.sin(angle) * innerWidth * .51, y: -Math.cos(angle) * innerHeight * .57,
          z: 240 + i % 3 * 80, rotationZ: (i % 2 ? 1 : -1) * 34, rotationX: 31 + i * 12, scale: 1.4 + i % 2 * .55,
          duration: .68, ease: 'power2.in',
        }, .18 + i % 3 * .023)
          .to(fragment, { opacity: 0, duration: .18, ease: 'sine.out' }, .62 + i % 3 * .028);
      });
      motion.fromTo(front, { xPercent: -39, scale: 1.15, opacity: 0 }, { xPercent: 0, scale: 1.28, opacity: 1, duration: .49, ease: 'power2.out' }, .16)
        .fromTo(back, { xPercent: -33, scale: 1.18, opacity: 0 }, { xPercent: 0, scale: 1.34, opacity: .77, duration: .54 }, .29)
        .to($('.entrance-veil'), { opacity: 0, duration: .28 }, .59)
        .to(pose.current, { assembly: 0, pullback: 0, duration: 1.12, ease: 'power2.out' }, .55)
        .to(pose.current, { light: 1, duration: .46, ease: 'sine.inOut' }, .76)
        .to(pose.current, { light: 0, duration: .60, ease: 'sine.out' }, 1.22)
        .to(front, { xPercent: 31, opacity: 0, duration: .83, ease: 'sine.inOut' }, .84)
        .to(back, { xPercent: 39, opacity: 0, duration: 1.01, ease: 'sine.inOut' }, .89)
        .to($('.entrance-controls'), { opacity: 0, duration: .20 }, .22)
        .to('body>#root>header', { opacity: 1, duration: .34, ease: 'sine.out' }, 1.16)
        .to('#loadout-scene .identity > *', { opacity: 1, y: 0, duration: .42, stagger: .06, ease: 'power2.out' }, 1.23)
        .to({}, { duration: .01 }, transitionDuration - .01);
    }, node);
    return () => {
      ctx.revert();
      if (finished.current) Object.assign(pose.current, { assembly: 0, pullback: 0, light: 0 });
    };
  }, [state, pose, finish]);

  // Changing reduced-motion preference settles an in-progress loader without replaying it.
  useLayoutEffect(() => {
    if (paused && !initialReduced.current && state === 'animating') playback.current?.progress(1);
  }, [paused, state]);

  const statusText = (() => {
    if (state === 'asset_error') return '3D scene failed to load';
    if (skip && !ready) return 'Skipping once scene is ready…';
    if (state === 'transitioning') return 'Scene ready';
    if (state === 'holding') return ready ? 'Scene ready' : 'Preparing 3D scene…';
    if (state === 'waiting_assets') return slowLoad ? 'Still loading 3D assets…' : 'Loading 3D scene…';
    if (stageStep === 0) return 'Igniting core lattice…';
    if (stageStep === 1) return 'Charging crystal veins…';
    return 'Composing Cinder–01…';
  })();

  return <div ref={root} className="entrance" data-phase={state} aria-label="Cinder–01 introduction">
    <div className="entrance-veil" />
    <div className="entrance-ambient" aria-hidden="true" hidden={state === 'transitioning' || paused}>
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
    <div className="entrance-controls">
      <p role="status">{statusText}</p>
      {state === 'asset_error' ? (
        <div className="entrance-error-actions">
          <button type="button" onClick={() => { setSlowLoad(false); setState('waiting_assets'); onRetry(); }}>Retry loading</button>
          <button type="button" className="entrance-fallback" onClick={() => finish(true)}>Artwork preview <span aria-hidden="true">↗</span></button>
        </div>
      ) : (
        state !== 'transitioning' && <button type="button" onClick={() => setSkip(true)} disabled={skip}>Skip intro <span aria-hidden="true">↗</span></button>
      )}
    </div>
  </div>;
}
