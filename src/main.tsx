import { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, MotionConfig } from 'framer-motion';
import Entrance, { type EntrancePose } from './Entrance';
import { entranceSession, getEntrancePhase } from './entranceSession';
import { projects } from './projects';
import { Icon } from './Icons';
import PartsInspector from './PartsInspector';
import ProjectLoadout from './ProjectLoadout';
import { createCorePreviews, type CoreOrientation } from './corePreview';
import CursorCompanion from './CursorCompanion';
import DeveloperProfile from './DeveloperProfile';
import { profile } from './profile';
import Wordmark, { type BrandTone } from './Wordmark';
import './style.css';
import OptionalContentBoundary from './OptionalContentBoundary';
import { readMotionPreference, saveMotionPreference } from './motionPreference';

const HeroScene = lazy(() => import('./scene/HeroScene'));
const ProjectDetails = lazy(() => import('./ProjectDetails'));

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
const sections = ['loadout', 'projects', 'about'];
function LandingNavigation({ entering, tone }: { entering: boolean; tone: BrandTone }) {
  const [active, setActive] = useState(location.hash.slice(1) || 'loadout');
  const [menuOpen, setMenuOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (entering) return;
    const update = () => {
      const current = sections.filter(id => document.getElementById(id)!.getBoundingClientRect().top <= innerHeight * .46).at(-1);
      setActive(window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2 ? 'about' : current || 'loadout');
    }; window.addEventListener('scroll', update, { passive: true }); update(); return () => window.removeEventListener('scroll', update);
  }, [entering]);
  useEffect(() => {
    if (!menuOpen) return;
    const breakpoint = matchMedia('(max-width: 760px)');
    const close = () => setMenuOpen(false);
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) close();
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault(); close(); menuButton.current?.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside, { passive: true });
    breakpoint.addEventListener('change', close);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      breakpoint.removeEventListener('change', close);
    };
  }, [menuOpen]);
  return <header className="site-header" ref={header} inert={entering} data-entering={entering}
    onBlur={event => {
      if (menuOpen && event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
    }}
    onKeyDown={event => {
      if (!menuOpen || event.key !== 'Escape') return;
      event.preventDefault();
      setMenuOpen(false);
      menuButton.current?.focus({ preventScroll: true });
    }}>
    <a className="brand-link nav-brand" href="#loadout" aria-label="Akshaj, home" onClick={() => setMenuOpen(false)}>
      <Wordmark variant="navigation" tone={tone} />
    </a>
    <button ref={menuButton} className="header-menu-toggle" type="button" aria-controls="site-navigation"
      aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>
      <Icon name={menuOpen ? 'close' : 'menu'} size={16} />Menu
    </button>
    <nav id="site-navigation" className="site-navigation" data-open={menuOpen} aria-label="Main navigation">
      {sections.map(id => <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined}
        onClick={event => {
          if (menuOpen && event.detail === 0) menuButton.current?.focus({ preventScroll: true });
          setMenuOpen(false);
        }}>{id[0].toUpperCase() + id.slice(1)}</a>)}
      <a className="menu-github" href={profile.github} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
        GitHub <Icon name="external" size={13} />
      </a>
    </nav>
    <a className="header-github" href={profile.github} target="_blank" rel="noreferrer">
      <Icon name="github" size={16} />GitHub <Icon name="external" size={12} />
    </a>
  </header>;
}
function LandingFooter({ entering, tone }: { entering: boolean; tone: BrandTone }) {
  return <footer className="site-footer" inert={entering}>
    <a className="brand-link footer-brand" href="#loadout" aria-label="Akshaj, back to top">
      <Wordmark tone={tone} loading="lazy" />
    </a>
    <a className="footer-source" href={profile.github} target="_blank" rel="noreferrer">GitHub <Icon name="external" size={13} /></a>
  </footer>;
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

function CoreInspector({ index, paused, layer, setLayer, onDetails, onClose }: { index: number; paused: boolean; layer: number; setLayer: (v: number) => void; onDetails: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), project = projects[index];
  const hotspot = project.layers[project.hotspotLayers[layer]];
  useLayoutEffect(() => { const dialog = ref.current!; dialog.showModal(); const old = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { dialog.close(); document.body.style.overflow = old; }; }, []);
  return <dialog ref={ref} className="core-dialog" aria-labelledby="inspector-title" onCancel={e => { e.preventDefault(); onClose(); }}>
    <div className="inspect-hotspots" aria-label="Core hotspots">{hotspotNames.map((name, i) => <button key={name} aria-pressed={layer === i} onClick={() => setLayer(i)}><span>0{i + 1}</span>{name}</button>)}</div>
    <motion.div className="inspection-card" initial={paused ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .25 }}>
      <div className="inspection-head"><span className="eyebrow"><i className="signal" />Core inspection</span><button autoFocus className="close" aria-label="Close inspection" onClick={onClose}><Icon name="close" /></button></div>
      <h2 id="inspector-title">{project.name}</h2><div className="layer-label">{hotspotNames[layer]} <span>/ 0{layer + 1}</span></div>
      <div className="layer-copy" aria-live="polite"><h3>{hotspot.title}</h3><p>{hotspot.body}</p></div>
      <button className="primary" onClick={onDetails}>Open project details <Icon name="arrow" /></button>
    </motion.div>
  </dialog>;
}
function DetailsUnavailable({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { const node = dialog.current!; node.showModal(); return () => node.close(); }, []);
  return <dialog ref={dialog} className="details-unavailable" aria-labelledby="details-unavailable-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <h2 id="details-unavailable-title">Project details couldn’t load</h2>
    <p>Check your connection and reload the page to try again. The project summaries are still available below.</p>
    <button className="primary" onClick={onClose} autoFocus>Return to projects</button>
  </dialog>;
}
function LandingPage() {
  const [paused, setPaused] = useState(() => readMotionPreference() || matchMedia('(prefers-reduced-motion: reduce)').matches);
  const phase = useSyncExternalStore(entranceSession.subscribe, getEntrancePhase);
  const entering = phase !== 'interactive';
  const entrancePose = useRef<EntrancePose>({ assembly: entering ? 1 : 0, pullback: entering ? 1 : 0, light: 0 });
  useLayoutEffect(() => {
    if (entering) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const html = document.documentElement;
    if (html.dataset.entrance === 'interactive') return;
    html.dataset.entrance = 'interactive';
    // A fragment is a destination after the reveal. The entrance always opens at the top.
    const fragment = location.hash.slice(1);
    if (fragment === 'projects' || fragment === 'about') {
      document.getElementById(fragment)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (entranceSession.focusAfterReveal) document.querySelector<HTMLElement>('.nav-brand')?.focus({ preventScroll: true });
  }, [entering]);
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
    // Wheel input on the gun stays with the inspector. Page navigation
    // outside the gesture surface gives the camera back to the story.
    const start=window.scrollY;
    const leaveOnScroll=()=>{if(Math.abs(window.scrollY-start)>24)exitGun();};
    window.addEventListener('scroll',leaveOnScroll,{passive:true});
    window.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('scroll',leaveOnScroll);
      window.removeEventListener('keydown', onEscape);
    };
}, [orbiting, parts, exitGun, returnFromParts]);
function openGun(button: HTMLButtonElement) {
  gunOpener.current = button;
  setOrbiting(true); setReset(value => value + 1);
}
const opener = useRef<HTMLElement | null>(null), scrollBefore = useRef(0), fromCore = useRef(false);
const [previews] = useState(createCorePreviews);
const detailOrigin = useRef<DOMRect | undefined>(undefined);
const detailOrientation = useRef<CoreOrientation | undefined>(undefined);
const fromCard = useRef<number | null>(null);
const loaded = useCallback(() => setReady(true), []);
const lost = useCallback(() => {
  setFailed(true); setOrbiting(false); setParts(false); setSelected(null);
}, []);
const retryScene = useCallback(() => {
  setFailed(false); setReady(false); setSceneAttempt(n => n + 1);
}, []);
useEffect(() => { const media = matchMedia('(prefers-reduced-motion: reduce)'); const change = () => setPaused(media.matches || readMotionPreference()); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
useEffect(() => { document.documentElement.dataset.motion = paused ? 'off' : 'on'; }, [paused]);
function openCore() { if (inspect || detail) return; opener.current = document.activeElement as HTMLElement; scrollBefore.current = scrollY; fromCore.current = true; fromCard.current = null; detailOrientation.current = undefined; setLayer(0); setInspect(true); }
function close(orientation?: CoreOrientation) {
  const index = fromCard.current;
  if (!paused && index !== null && orientation) {
    const { shown, target } = previews[index];
    const turn = orientation.yaw - target.yaw;
    Object.assign(shown, orientation, { yaw: target.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) });
  }
  fromCard.current = null;
  setInspect(false); setDetail(false);
  requestAnimationFrame(() => {
    if (fromCore.current) window.scrollTo({ top: scrollBefore.current, behavior: 'instant' });
    const target = opener.current;
    if (target && target !== document.body) target.focus({ preventScroll: true });
    else document.querySelector<HTMLButtonElement>('.secondary')?.focus({ preventScroll: true });
  });
}
function openProjectDetails(index: number, button: HTMLButtonElement, orientation?: CoreOrientation) {
  if (inspect || detail) return;
  fromCore.current = false;
  fromCard.current = index;
  detailOrientation.current = orientation;
  opener.current = button;
  detailOrigin.current = (previews[index].element ?? button).getBoundingClientRect();
  previews.forEach(preview => { preview.hovered = false; });
  setProject(index);
  setOrbiting(false); setParts(false); setSelected(null);
  setLayer(0); setDetail(true);
}
const scenePoster = <div className="scene"><div className="scene-poster" role="img" aria-label="Cinder-01 with its illuminated amber core above volcanic ground" /></div>;
const brandTone = projects[project].id === 'qravikon' ? 'violet' : 'amber';
return <MotionConfig reducedMotion={paused ? 'always' : 'never'}><a className="skip" href="#projects" inert={entering}>Skip to projects</a><LandingNavigation entering={entering} tone={brandTone} />
  <main inert={entering}><div id="loadout" className="loadout-journey" data-cinematic={!paused && !failed}><section id="loadout-scene" aria-label="Developer loadout" data-entering={entering} data-inspect={inspect} data-parts={parts} data-orbiting={orbiting}>
    <SceneBoundary key={sceneAttempt} fallback={scenePoster} onFailure={lost}><Suspense fallback={entering ? null : <>{scenePoster}<span className="loading" role="status">Loading collectible…</span></>}><HeroScene transitioning={phase === 'transition'} attempt={sceneAttempt} orbiting={orbiting} entering={entering} entrancePose={entrancePose} paused={paused} inspecting={inspect} partInspecting={parts} selectedPart={selected} onPartSelect={showParts} reset={reset} onInspect={openCore} onReady={loaded} onUnavailable={lost} hidden={detail} /></Suspense></SceneBoundary>
    <div className="scene-shade" /><div className="frame-corners" aria-hidden="true"><i /><i /><i /><i /></div>
    <div className="artifact-code"><i />Build <span>/</span> {projects[project].name}</div>
    <HeroIdentity orbiting={orbiting} disabled={failed || !ready} inspect={openGun} />
    {parts && <PartsInspector embedded={orbiting} selected={selected} onSelect={showParts} onClose={returnFromParts} onProject={() => { openCore(); opener.current = orbiting ? gunOpener.current : partOpener.current; setOrbiting(false); setParts(false); setSelected(null); }} />}
    <div className="artifact-caption"><div className="spec-rule" /><div><span className="micro">Equipped collectible</span><strong>Cinder–01</strong></div></div>
    <div className="hero-foot"><a className="scroll-link" href="#projects"><span><Icon name="down" size={13} /></span><span className="scroll-copy">Scroll<span> to explore</span></span></a>
      <SceneControls onParts={() => showParts(null)} paused={paused} onPause={() => { saveMotionPreference(!paused); setPaused(!paused); }} /></div>
    {orbiting && <GunInspectionControls parts={parts} onParts={() => {
      if (parts) { returnFromParts(); return; }
      showParts(null);
      requestAnimationFrame(() => document.querySelector<HTMLInputElement>('#gun-parts-panel input')?.focus({ preventScroll: true }));
    }} onReset={() => setReset(n => n + 1)} onExit={exitGun} />}
  </section></div>
    <ProjectLoadout index={project} previews={previews} paused={paused} covered={inspect || detail} onSelect={setProject} onInspect={openProjectDetails} />
    <DeveloperProfile entering={entering} paused={paused} tone={brandTone} /></main>
  <LandingFooter entering={entering} tone={brandTone} />
  {entering && <Entrance phase={phase} pose={entrancePose} ready={ready} failed={failed} paused={paused} onRetry={retryScene} />}
  {inspect && <CoreInspector index={project} paused={paused} layer={layer} setLayer={setLayer} onClose={close} onDetails={() => { detailOrigin.current = document.querySelector(".inspection-card")?.getBoundingClientRect(); setInspect(false); setLayer(projects[project].hotspotLayers[layer]); setDetail(true); }} />}
  {detail && <OptionalContentBoundary fallback={<DetailsUnavailable onClose={close} />}><Suspense fallback={<div className="loading" role="status">Loading project details…</div>}><ProjectDetails index={project} paused={paused} initialLayer={layer} origin={detailOrigin.current} initialOrientation={detailOrientation.current} onClose={close} /></Suspense></OptionalContentBoundary>}
  <CursorCompanion enabled={!entering} reduced={paused} />
</MotionConfig>;
}
createRoot(document.getElementById('root')!).render(<LandingPage />);
