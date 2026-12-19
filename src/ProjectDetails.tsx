import {
  Component, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { motion, useAnimationControls } from 'framer-motion';
import * as T from 'three';
import { projects, type Project } from './projects';
import { acquireCoreGeometry } from './scene/projectModel';
import type { CoreOrientation } from './corePreview';
import { Icon } from './Icons';
import { setCursorHit } from './cursorHit';
import './details.css';
import { usePageVisible } from './usePageVisible';

type DetailProps = {
  index: number;
  onClose: (orientation: CoreOrientation) => void;
  paused: boolean;
  initialLayer?: number;
  origin?: DOMRect;
  initialOrientation?: CoreOrientation;
};
type Orientation = CoreOrientation & { manual: boolean };
const home = (): Orientation => ({ yaw: -.55, pitch: .28, roll: -.23, manual: false });

class ModelBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

type ModelProps = {
  project: Project;
  layer: number;
  selectLayer: (index: number) => void;
  orientation: RefObject<Orientation>;
  dragMoved: RefObject<boolean>;
  requestFrame: RefObject<(() => void) | null>;
  paused: boolean;
  onFailure: () => void;
  onHover: (hit: boolean) => void;
};
function LayerModel({ project, layer, selectLayer, orientation, dragMoved, requestFrame, paused, onFailure, onHover }: ModelProps) {
  const group = useRef<T.Group>(null);
  const [geometries, setGeometries] = useState<T.BufferGeometry[]>([]);
  const { gl, invalidate } = useThree();
  useLayoutEffect(() => {
    const geometry = acquireCoreGeometry(project);
    setGeometries(geometry.geometries);
    return geometry.release;
  }, [project]);
  useLayoutEffect(() => {
    requestFrame.current = invalidate;
    const canvas = gl.domElement;
    const onLost = (event: Event) => { event.preventDefault(); onFailure(); };
    canvas.addEventListener('webglcontextlost', onLost);
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      requestFrame.current = null;
    };
  }, [gl, invalidate, onFailure, requestFrame]);
  useEffect(() => { invalidate(); }, [paused, invalidate]);
  useFrame((_, dt) => {
    const pose = orientation.current;
    if (!paused && !pose.manual) {
      pose.yaw += Math.min(dt, .06) * .14;
      invalidate();
    }
    group.current?.rotation.set(pose.pitch, pose.yaw, pose.roll, 'XYZ');
  });
  return <>
    <hemisphereLight args={['#f1eefc', '#65534b', 1.55]} />
    <directionalLight position={[-3, 5, 3]} intensity={3.6} color="#ffefdc" />
    <directionalLight position={[2, 1, -3]} intensity={3} color={project.color} />
    <group ref={group} name={'Inspector core ' + project.id}>
      {geometries.map((geometry, i) =>
        <mesh key={i} geometry={geometry} dispose={null} position-y={(i - 1) * .37}
          onPointerOver={event => { event.stopPropagation(); if (!dragMoved.current) onHover(true); }}
          onPointerOut={() => onHover(false)}
          onClick={event => {
            event.stopPropagation();
            if (!dragMoved.current && event.delta <= 6) selectLayer(i);
          }}>
          <meshPhongMaterial vertexColors color={layer === i ? '#ffffff' : '#a9a6a5'}
            specular={layer === i ? '#777479' : '#48474e'} shininess={50} />
        </mesh>)}
    </group>
  </>;
}

function ModelViewer({ project, layer, selectLayer, paused, orientation: pose }: Pick<ModelProps, 'project' | 'layer' | 'selectLayer' | 'paused' | 'orientation'>) {
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; yaw: number; pitch: number } | null>(null);
  const dragMoved = useRef(false), frame = useRef<(() => void) | null>(null);
  const [failed, setFailed] = useState(false);
  const [localPause, setLocalPause] = useState(pose.current.manual);
  const [visible, setVisible] = useState(false);
  const pageVisible = usePageVisible();
  const animate = visible && pageVisible && !paused && !localPause;
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const hint = useId();
  const reset = () => { pose.current = home(); setLocalPause(false); frame.current?.(); };
  const onFailure = useMemo(() => () => setFailed(true), []);
  function down(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ...pose.current };
    dragMoved.current = false;
    if (event.target instanceof Element) event.target.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!dragMoved.current && Math.hypot(dx, dy) < 6) return;
    dragMoved.current = true;
    setLocalPause(true);
    setCursorHit(stage.current, false);
    Object.assign(pose.current, { manual: true, yaw: start.yaw + dx * .012, pitch: T.MathUtils.clamp(start.pitch + dy * .009, -1.2, 1.2) });
    frame.current?.();
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (/^[1-3]$/.test(event.key)) { event.preventDefault(); selectLayer(Number(event.key) - 1); return; }
    if (event.key === 'Home') { event.preventDefault(); reset(); return; }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectLayer((layer + 1) % 3); return; }
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    pose.current.manual = true;
    setLocalPause(true);
    if (event.key === 'ArrowLeft') pose.current.yaw -= .16;
    if (event.key === 'ArrowRight') pose.current.yaw += .16;
    if (event.key === 'ArrowUp') pose.current.pitch = Math.max(-1.2, pose.current.pitch - .14);
    if (event.key === 'ArrowDown') pose.current.pitch = Math.min(1.2, pose.current.pitch + .14);
    frame.current?.();
  }
  return <div className="pd-viewer">
    <div className="pd-stage-title">{project.form}</div>
    <div className="pd-stage" ref={stage} onPointerLeave={() => setCursorHit(stage.current, false)} tabIndex={failed ? -1 : 0} role="group"
      aria-label={project.name + ' exploded 3D model'} aria-describedby={hint}
      onKeyDown={key} onPointerDown={failed ? undefined : down} onPointerMove={move}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; setCursorHit(stage.current, false); }}>
      {failed ? <img src={project.preview} className="pd-poster" alt={project.form} /> :
        <ModelBoundary onFailure={onFailure}>
          <Canvas dpr={[1, 1.4]} camera={{ position: [0, .08, 5.5], fov: 35 }} frameloop="demand"
            fallback={<img src={project.preview} className="pd-poster" alt={project.form} />}
            gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}>
            <LayerModel project={project} layer={layer} selectLayer={selectLayer} orientation={pose}
              dragMoved={dragMoved} requestFrame={frame} paused={!animate} onFailure={onFailure} onHover={hit => setCursorHit(stage.current, hit)} />
          </Canvas>
        </ModelBoundary>}
    </div>
    <p id={hint} className="pd-sr">Drag or press arrow keys to rotate. Press keys 1 through 3 to inspect a layer, or Home to reset the view.</p>
    {!failed && <div className="pd-stage-controls">
      <button type="button" onClick={reset} aria-label="Reset project model view">↺ Reset view</button>
      {!paused && <button type="button" aria-pressed={localPause} onClick={() => { pose.current.manual = false; setLocalPause(!localPause); frame.current?.(); }}>
        {localPause ? 'Resume motion' : 'Pause motion'}
      </button>}
    </div>}
  </div>;
}

export default function ProjectDetails({ index, onClose, paused, initialLayer = 0, origin, initialOrientation }: DetailProps) {
  const project = projects[index] || projects[0];
  const [layer, setLayer] = useState(T.MathUtils.clamp(initialLayer, 0, project.layers.length - 1));
  const current = project.layers[layer];
  const dialog = useRef<HTMLDialogElement>(null);
  const orientation = useRef<Orientation>(initialOrientation ? { ...initialOrientation, manual: true } : home());
  const dismiss = () => onClose(orientation.current);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const uid = useId();
  const opening = useAnimationControls();
  useLayoutEffect(() => {
    const node = dialog.current!;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      node.close();
      document.body.style.overflow = prevOverflow;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  useLayoutEffect(() => {
    const rect = dialog.current!.getBoundingClientRect();
    const anchorInView = origin && origin.bottom > 0 && origin.top < innerHeight;
    const x = anchorInView ? T.MathUtils.clamp(origin.left + origin.width / 2 - rect.left - rect.width / 2, -75, 75) : 0;
    const y = anchorInView ? T.MathUtils.clamp(origin.top + origin.height / 2 - rect.top - rect.height / 2, -55, 55) : 8;
    if (paused) opening.set({ opacity: 1, x: 0, y: 0, scale: 1 });
    else {
      opening.set({ opacity: 0, x, y, scale: .97 });
      void opening.start({ opacity: 1, x: 0, y: 0, scale: 1, transition: { duration: .32, ease: [.2,.7,.24,1] } });
    }
    return () => opening.stop();
  }, [opening, origin, paused]);
  function changeTab(event: KeyboardEvent<HTMLButtonElement>) {
    const positions: Record<string, number> = { ArrowLeft: (layer + 2) % 3, ArrowRight: (layer + 1) % 3, Home: 0, End: 2 };
    if (!(event.key in positions)) return;
    event.preventDefault(); const next = positions[event.key];
    setLayer(next); buttons.current[next]?.focus();
  }
  return <dialog ref={dialog} className="pd-dialog" aria-labelledby={uid + '-title'} aria-describedby={uid + '-summary'}
    style={{ '--pd-accent': project.color } as CSSProperties}
    onCancel={event => { event.preventDefault(); dismiss(); }} onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
    <motion.div className="pd-inner" animate={opening}>
      <header className="pd-head"><span className="pd-kicker">Project inspection</span>
        <button type="button" className="pd-close" onClick={dismiss} autoFocus><Icon name="close" size={16} />Close</button>
      </header>
      <div className="pd-grid">
        <div className="pd-info">
          <p className="pd-kicker">{project.kind}</p><h2 id={uid + '-title'}>{project.name}</h2>
          <p id={uid + '-summary'} className="pd-summary">{project.summary}</p>
          {project.contribution && <div className="pd-contribution"><h3 className="pd-kicker">My contribution</h3><p>{project.contribution}</p></div>}
          <ul className="pd-stack" aria-label="Technologies">{project.stack.map(t => <li key={t}>{t}</li>)}</ul>
          <div className="pd-layers">
            <h3 className="pd-kicker">Build layers</h3>
            <div className="pd-tabs" role="tablist" aria-label="Build layers">{project.layers.map((item, i) =>
              <button key={item.name} type="button" role="tab" id={uid + '-tab-' + i} aria-selected={layer === i}
                tabIndex={layer === i ? 0 : -1} aria-controls={uid + '-panel'} ref={el => { buttons.current[i] = el; }}
                onKeyDown={changeTab} onClick={() => setLayer(i)}>{item.name}</button>)}</div>
            <section id={uid + '-panel'} role="tabpanel" aria-labelledby={uid + '-tab-' + layer} tabIndex={0}>
              <h4>{current.title}</h4><p>{current.body}</p>
            </section>
          </div>
          {(project.source || project.demo) && <div className="pd-links">
            {project.source && <a className="pd-source" href={project.source} target="_blank" rel="noreferrer"><Icon name="github" size={16} />Source on GitHub <Icon name="external" size={13} /></a>}
            {project.demo && <a className="pd-source" href={project.demo} target="_blank" rel="noreferrer">Live demo <Icon name="external" size={13} /></a>}
          </div>}
        </div>
        <div className="pd-media">
          <ModelViewer key={project.id} project={project} layer={layer} selectLayer={setLayer} paused={paused} orientation={orientation} />
          {project.screenshot && <figure className="pd-screenshot"><img src={project.screenshot.src} alt={project.screenshot.alt} width="1040" height="720" loading="lazy" />{project.screenshot.caption && <figcaption>{project.screenshot.caption}</figcaption>}</figure>}
        </div>
      </div>
    </motion.div>
  </dialog>;
}
