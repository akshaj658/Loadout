import { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, MotionConfig } from 'framer-motion';
import Entrance, { type EntrancePose } from './Entrance';
import { projects } from './projects';
import { Icon, Mark } from './Icons';
import PartsInspector from './PartsInspector';
import CoreHandoff from './CoreHandoff';
import './style.css';

const HeroScene = lazy(() => import('./scene/HeroScene'));
const ProjectDetails = lazy(() => import('./ProjectDetails'));

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
const sections = ['loadout', 'projects', 'about'];
function LandingNavigation({ entering }: { entering: boolean }) {
  const [active, setActive] = useState(location.hash.slice(1) || 'loadout');
  useEffect(() => {
    const update = () => {
      const current = sections.filter(id => document.getElementById(id)!.getBoundingClientRect().top <= innerHeight * .46).at(-1);
      setActive(window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2 ? 'about' : current || 'loadout');
    }; window.addEventListener('scroll', update, { passive: true }); update(); return () => window.removeEventListener('scroll', update);
  }, []);
  return <header inert={entering} data-entering={entering}><a className="brand" href="#loadout" aria-label="Akshaj, home"><Mark /><strong>AKSHAJ<span>.</span></strong></a>
    <nav aria-label="Main navigation">{sections.map(id => <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined}>{id[0].toUpperCase() + id.slice(1)}</a>)}</nav>
    <a className="github" href="https://github.com/akshaj658" target="_blank" rel="noreferrer"><Icon name="github" size={16} /><span>GitHub</span><Icon name="external" size={12} /></a></header>;
}
function HeroIdentity({ inspect, disabled, orbiting }: { inspect: (button: HTMLButtonElement) => void; disabled: boolean; orbiting: boolean }) {
  return <div className="identity">
    <div className="eyebrow"><i className="signal" />Interactive portfolio</div>
    <h1>Akshaj<span>.</span></h1>
    <h2>Developer. <em>Gamer.</em></h2>
    <p>I’m a CS student in Bengaluru building full-stack apps and AI tools between rounds of CODM.</p>
    <div className="actions"><a className="primary" href="#projects">Explore projects <Icon name="arrow" /></a><button className="secondary gun-inspect-launch" disabled={disabled || orbiting} onClick={event => inspect(event.currentTarget)}><Icon name="crosshair" />Inspect gun</button></div>
  </div>;
}
function SceneControls({ paused, onPause, onParts }: { onParts: () => void; paused: boolean; onPause: () => void }) {
  return <div className="controls"><button className="parts-launch" onClick={onParts}><Icon name="layers" size={14} />Parts index</button>
    <button aria-label={paused ? 'Enable motion' : 'Pause motion'} aria-pressed={paused} onClick={onPause}><Icon name={paused ? 'play' : 'pause'} size={13} />{paused ? 'Motion off' : 'Motion on'}</button>
  </div>;
}
function GunInspectionControls({ parts, onParts, onReset, onExit }: { parts: boolean; onParts: () => void; onReset: () => void; onExit: () => void }) {
  return <div className="gun-inspection-controls" role="group" aria-label="Gun inspection controls">
    <span className="gun-gesture-hint"><Icon name="drag" size={15} />Drag to rotate <span className="touch-hint"> · Pinch to zoom</span></span>
    <div className="gun-inspection-actions">
      <button aria-expanded={parts} aria-controls={parts ? 'gun-parts-panel' : undefined} onClick={onParts}><Icon name="layers" size={15} />Parts index</button>
      <button onClick={onReset}><Icon name="rotate" size={15} />Reset view</button>
      <button className="gun-exit" onClick={onExit}><Icon name="close" size={15} />Exit inspection</button>
    </div>
  </div>;
}
const hotspotNames = ['Interface', 'Logic', 'Data'];
// Indices refer to the original project's layers in projects.ts.
const hotspotLayers = [[0, 1, 2], [2, 0, 1], [2, 1, 0]];

function CoreInspector({ index, paused, layer, setLayer, onDetails, onClose }: { index: number; paused: boolean; layer: number; setLayer: (v: number) => void; onDetails: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), project = projects[index];
  useLayoutEffect(() => { const dialog = ref.current!; dialog.showModal(); const old = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { dialog.close(); document.body.style.overflow = old; }; }, []);
  return <dialog ref={ref} className="core-dialog" aria-labelledby="inspector-title" onCancel={e => { e.preventDefault(); onClose(); }}>
    <div className="inspect-hotspots" aria-label="Core hotspots">{hotspotNames.map((name, i) => <button key={name} aria-pressed={layer === i} onClick={() => setLayer(i)}><span>0{i + 1}</span>{name}</button>)}</div>
    <motion.div className="inspection-card" initial={paused ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .25 }}>
      <div className="inspection-head"><span className="eyebrow"><i className="signal" />Core inspection</span><button autoFocus className="close" aria-label="Close inspection" onClick={onClose}><Icon name="close" /></button></div>
      <h2 id="inspector-title">{project.name}</h2><div className="layer-label">{hotspotNames[layer]} <span>/ 0{layer + 1}</span></div>
      <div className="layer-copy" aria-live="polite"><h3>{project.layers[hotspotLayers[index][layer]].title}</h3><p>{project.layers[hotspotLayers[index][layer]].body}</p></div>
      <button className="primary" onClick={onDetails}>Open project details <Icon name="arrow" /></button>
    </motion.div>
  </dialog>;
}
function LandingPage() {
  const [paused, setPaused] = useState(() => localStorage.getItem('ak-motion') === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [restoredScroll] = useState(() => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type !== 'reload' && navigation?.type !== 'back_forward') return 0;
    const saved = Number(sessionStorage.getItem('cinder-scroll:' + location.pathname + location.hash));
    return Number.isFinite(saved) ? Math.max(0, saved) : 0;
  });
  useLayoutEffect(() => {
    if (restoredScroll <= 0) return;
    // The journey has its full CSS height before the heavy scene mounts.
    const restore = () => window.scrollTo({ top: restoredScroll, behavior: 'instant' });
    restore();
    // Native restoration may run after React's first commit.
    const frame = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(frame);
  }, [restoredScroll]);
  useEffect(() => {
    function rememberPosition() {
      sessionStorage.setItem('cinder-scroll:' + location.pathname + location.hash, String(window.scrollY));
    }
    function onVisibility() { if (document.visibilityState === 'hidden') rememberPosition(); }
    window.addEventListener('pagehide', rememberPosition);
    document.addEventListener('visibilitychange', onVisibility);
    return () => { window.removeEventListener('pagehide', rememberPosition); document.removeEventListener('visibilitychange', onVisibility); };
  }, []);
  const [entering, setEntering] = useState(() => !location.hash && window.scrollY < 10 && restoredScroll < 10);
  const entrancePose = useRef<EntrancePose>({ assembly: entering ? 1 : 0, pullback: entering ? 1 : 0, light: 0 });
  const finishEntrance = useCallback((focus: boolean) => {
    entrancePose.current.assembly = entrancePose.current.pullback = entrancePose.current.light = 0;
    setEntering(false);
    if (focus) requestAnimationFrame(() => document.querySelector<HTMLElement>('.brand')?.focus({ preventScroll: true }));
  }, []);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [reset, setReset] = useState(0), [sceneAttempt, setSceneAttempt] = useState(0);
  const [inspect, setInspect] = useState(false), [detail, setDetail] = useState(false), [project, setProject] = useState(0), [layer, setLayer] = useState(0);
  const [parts, setParts] = useState(false), [selected, setSelected] = useState<string | null>(null);
  const [orbiting, setOrbiting] = useState(false);
  const gunOpener = useRef<HTMLButtonElement | null>(null);
  const exitGun = useCallback(() => {
    setOrbiting(false); setParts(false); setSelected(null);
    requestAnimationFrame(() => gunOpener.current?.focus({ preventScroll: true }));
  }, []);
  const partOpener = useRef<HTMLElement | null>(null);
  function showParts(id: string | null) { if (!parts) partOpener.current = document.activeElement as HTMLElement; setSelected(id); setParts(true); }
  const returnFromParts = useCallback(() => {
    setParts(false); setSelected(null);
    requestAnimationFrame(() => {
      const el = orbiting ? document.getElementById('gun-inspection-view') : partOpener.current;
      (el && el !== document.body ? el : document.querySelector<HTMLElement>('.parts-launch'))?.focus({ preventScroll: true });
    });
  }, [orbiting]);
  useEffect(() => {
    if (!orbiting) return;
    function onEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (parts) returnFromParts();
      else exitGun();
    }
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
}, [orbiting, parts, exitGun, returnFromParts]);
function openGun(button: HTMLButtonElement) {
  gunOpener.current = button;
  setOrbiting(true); setReset(value => value + 1);
}
const opener = useRef<HTMLElement | null>(null), scrollBefore = useRef(0), fromCore = useRef(false);
const loaded = useCallback(() => setReady(true), []);
const lost = useCallback(() => {
  setFailed(true); setOrbiting(false); setParts(false); setSelected(null);
}, []);
const retryScene = useCallback(() => {
  setFailed(false); setReady(false); setSceneAttempt(n => n + 1);
}, []);
useEffect(() => { const media = matchMedia('(prefers-reduced-motion: reduce)'); const change = () => setPaused(media.matches || localStorage.getItem('ak-motion') === 'off'); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
useEffect(() => { document.documentElement.dataset.motion = paused ? 'off' : 'on'; }, [paused]);
function openCore() { if (inspect || detail) return; opener.current = document.activeElement as HTMLElement; scrollBefore.current = scrollY; fromCore.current = true; setLayer(0); setInspect(true); }
function close() { setInspect(false); setDetail(false); requestAnimationFrame(() => { if (fromCore.current) window.scrollTo({ top: scrollBefore.current, behavior: 'instant' }); const target = opener.current; if (target && target !== document.body) target.focus({ preventScroll: true }); else document.querySelector<HTMLButtonElement>('.secondary')?.focus({ preventScroll: true }); }); }
function equip(i: number, button: HTMLButtonElement) {
  if (project !== i) { setProject(i); return; }
  fromCore.current = false; opener.current = button;
  setOrbiting(false); setParts(false); setSelected(null);
  setLayer(0); setDetail(true);
}
const scenePoster = <div className="scene"><div className="scene-poster" role="img" aria-label="Cinder-01 with its illuminated amber core above volcanic ground" /></div>;
return <MotionConfig reducedMotion={paused ? 'always' : 'never'}><a className="skip" href="#projects" inert={entering}>Skip to projects</a><LandingNavigation entering={entering} />
  <main inert={entering}><div id="loadout" className="loadout-journey" data-cinematic={!paused && !failed}><section id="loadout-scene" aria-label="Developer loadout" data-entering={entering} data-inspect={inspect} data-parts={parts} data-orbiting={orbiting}>
    <SceneBoundary key={sceneAttempt} fallback={scenePoster} onFailure={lost}><Suspense fallback={!entering ? <span className="loading" role="status">Loading collectible…</span> : null}><HeroScene attempt={sceneAttempt} orbiting={orbiting} entering={entering} entrancePose={entrancePose} paused={paused} inspecting={inspect} partInspecting={parts} selectedPart={selected} onPartSelect={showParts} reset={reset} onInspect={openCore} onReady={loaded} onUnavailable={lost} hidden={detail} /></Suspense></SceneBoundary>
    <div className="scene-shade" /><div className="frame-corners" aria-hidden="true"><i /><i /><i /><i /></div>
    <div className="artifact-code"><i />Build <span>/</span> {projects[project].name}</div>
    <HeroIdentity orbiting={orbiting} disabled={failed || !ready} inspect={openGun} />
    {parts && <PartsInspector embedded={orbiting} selected={selected} onSelect={showParts} onClose={returnFromParts} onProject={() => { openCore(); opener.current = orbiting ? gunOpener.current : partOpener.current; setOrbiting(false); setParts(false); setSelected(null); }} />}
    <div className="artifact-caption"><div className="spec-rule" /><div><span className="micro">Equipped collectible</span><strong>Cinder–01</strong></div></div>
    <div className="hero-foot"><a className="scroll-link" href="#projects"><span><Icon name="down" size={13} /></span><span className="scroll-copy">Scroll<span> to explore</span></span></a>
      <SceneControls onParts={() => showParts(null)} paused={paused} onPause={() => { localStorage.setItem('ak-motion', paused ? 'on' : 'off'); setPaused(!paused); }} /></div>
    {orbiting && <GunInspectionControls parts={parts} onParts={() => {
      if (parts) { returnFromParts(); return; }
      showParts(null);
      requestAnimationFrame(() => document.querySelector<HTMLInputElement>('#gun-parts-panel input')?.focus({ preventScroll: true }));
    }} onReset={() => setReset(n => n + 1)} onExit={exitGun} />}
  </section></div>
    <section id="projects" className="content-section"><div className="section-heading"><div><span className="eyebrow"><i className="signal" />Build archive</span><h2>Project loadout<span>.</span></h2></div><p>Select a build to equip and inspect.</p></div>
      <div className="project-grid">{projects.map((p, i) => <button key={p.id} aria-pressed={i === project} className="project" onClick={e => equip(i, e.currentTarget)} style={{ '--project-color': p.color } as CSSProperties}>
        <div className="project-art"><span className="equip-state">{i === project ? 'Equipped' : 'Equip build'}</span><img src={'/assets/' + p.id + '.webp'} alt="" width="248" height="248" loading="lazy" /></div>
        <div className="project-info"><div><span className="micro">{p.kind}</span><h3>{p.name}</h3></div><Icon name={i === project ? 'crosshair' : 'arrow'} /></div>
      </button>)}</div><p aria-live="polite" className="sr-only">{projects[project].name} equipped. Select it to inspect its project details.</p></section>
    <section id="about" className="content-section about"><div><span className="eyebrow"><i className="signal" />Player profile</span><h2>About Akshaj<span>.</span></h2></div><div><p>I study computer science at <strong>Scaler School of Technology</strong> in Bengaluru. I like the part of a build where an API, a data model, and an interface finally work together. My usual toolkit is Java, Python, and TypeScript.</p><a href="https://github.com/akshaj658" target="_blank" rel="noreferrer"><Icon name="github" />github.com/akshaj658 <Icon name="external" size={14} /></a></div></section></main>
  {entering && <Entrance pose={entrancePose} ready={ready} failed={failed} paused={paused} onDone={finishEntrance} onRetry={retryScene} />}
  <CoreHandoff enabled={!entering && ready && !failed && !paused && !inspect && !detail && !parts && !orbiting} project={project} />
  {inspect && <CoreInspector index={project} paused={paused} layer={layer} setLayer={setLayer} onClose={close} onDetails={() => { setInspect(false); setLayer(hotspotLayers[project][layer]); setDetail(true); }} />}
  {detail && <Suspense fallback={<div className="loading" role="status">Loading project details…</div>}><ProjectDetails index={project} paused={paused} initialLayer={layer} onClose={close} /></Suspense>}
</MotionConfig>;
}
createRoot(document.getElementById('root')!).render(<LandingPage />);
