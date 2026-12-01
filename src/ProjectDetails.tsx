import {
  Component, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { motion } from 'framer-motion';
import * as T from 'three';
import { projects } from './projects';
import { makeModel } from './scene/projectGeometry.mjs';
import './details.css';

type DetailProps = {
  index: number;
  onClose: () => void;
  paused: boolean;
  initialLayer?: number;
};
type Project = (typeof projects)[number];
type Orientation = { yaw: number; pitch: number; manual: boolean };
type Face = { v: number[][]; n: number[]; mat: number; layer: number; variation: number };
const home = () => ({ yaw: -.55, pitch: .28, manual: false });

function buildLayers(project: Project) {
  const faces: Face[] = makeModel(project.core);
  const accent = new T.Color(project.color);
  const palette = [
    new T.Color('#45444b'), new T.Color('#696972'), new T.Color('#93939c'), new T.Color('#1e1e24'),
    accent.clone().lerp(new T.Color('white'), .28), accent,
    accent.clone().multiplyScalar(.32), accent.clone().lerp(new T.Color('white'), .68),
    new T.Color('#a8a7ac'), accent.clone().multiplyScalar(.65)
  ];
  return project.layers.map((_, layer) => {
    const vertices: number[] = [], normals: number[] = [], colors: number[] = [];
    for (const f of faces) {
      if (f.layer !== layer) continue;
      const color = palette[f.mat].clone().multiplyScalar(f.mat === 5 ? .45 + f.variation * .9 : 1 + f.variation);
      for (const v of f.v) {
        vertices.push(...v);
        normals.push(...f.n);
        colors.push(color.r, color.g, color.b);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeBoundingSphere();
    return geometry;
  });
}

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
};
function LayerModel({ project, layer, selectLayer, orientation, dragMoved, requestFrame, paused, onFailure }: ModelProps) {
  const group = useRef<T.Group>(null);
  const geometries = useMemo(() => buildLayers(project), [project]);
  const { gl, invalidate } = useThree();
  useEffect(() => () => geometries.forEach(g => g.dispose()), [geometries]);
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
  useFrame((_, dt) => {
    const pose = orientation.current;
    if (!paused && !pose.manual) pose.yaw += Math.min(dt, .06) * .14;
    group.current?.rotation.set(pose.pitch, pose.yaw, -.23, 'XYZ');
  });
  return <>
    <hemisphereLight args={['#f1eefc', '#65534b', 1.55]} />
    <directionalLight position={[-3, 5, 3]} intensity={3.6} color="#ffefdc" />
    <directionalLight position={[2, 1, -3]} intensity={3} color={project.color} />
    <group ref={group}>
      {geometries.map((geometry, i) =>
        <mesh key={i} geometry={geometry} position-y={(i - 1) * .37}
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

function ModelViewer({ project, layer, selectLayer, paused }: Pick<ModelProps, 'project' | 'layer' | 'selectLayer' | 'paused'>) {
  const pose = useRef<Orientation>(home());
  const drag = useRef<{ id: number; x: number; y: number; yaw: number; pitch: number } | null>(null);
  const dragMoved = useRef(false), frame = useRef<(() => void) | null>(null);
  const [failed, setFailed] = useState(false);
  const [localPause, setLocalPause] = useState(false);
  const hint = useId();
  const reset = () => { pose.current = home(); frame.current?.(); };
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
    pose.current = { manual: true, yaw: start.yaw + dx * .012, pitch: T.MathUtils.clamp(start.pitch + dy * .009, -1.2, 1.2) };
    frame.current?.();
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (/^[1-3]$/.test(event.key)) { event.preventDefault(); selectLayer(Number(event.key) - 1); return; }
    if (event.key === 'Home') { event.preventDefault(); reset(); return; }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectLayer((layer + 1) % 3); return; }
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    pose.current.manual = true;
    if (event.key === 'ArrowLeft') pose.current.yaw -= .16;
    if (event.key === 'ArrowRight') pose.current.yaw += .16;
    if (event.key === 'ArrowUp') pose.current.pitch = Math.max(-1.2, pose.current.pitch - .14);
    if (event.key === 'ArrowDown') pose.current.pitch = Math.min(1.2, pose.current.pitch + .14);
    frame.current?.();
  }
  return <div className="pd-viewer">
    <div className="pd-stage-title">{project.form}</div>
    <div className="pd-stage" tabIndex={failed ? -1 : 0} role="group"
      aria-label={project.name + ' exploded 3D model'} aria-describedby={hint}
      onKeyDown={key} onPointerDown={failed ? undefined : down} onPointerMove={move}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
      {failed ? <img src={'/assets/' + project.id + '.webp'} className="pd-poster" alt={project.form} /> :
        <ModelBoundary onFailure={onFailure}>
          <Canvas dpr={[1, 1.4]} camera={{ position: [0, .08, 5.5], fov: 35 }} frameloop={paused || localPause ? 'demand' : 'always'}
            fallback={<img src={'/assets/' + project.id + '.webp'} className="pd-poster" alt={project.form} />}
            gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}>
            <LayerModel project={project} layer={layer} selectLayer={selectLayer} orientation={pose}
              dragMoved={dragMoved} requestFrame={frame} paused={paused || localPause} onFailure={onFailure} />
          </Canvas>
        </ModelBoundary>}
    </div>
    <p id={hint} className="pd-sr">Drag or press arrow keys to rotate. Press keys 1 through 3 to inspect a layer, or Home to reset the view.</p>
    {!failed && <div className="pd-stage-controls">
      <button type="button" onClick={reset} aria-label="Reset project model view">↺ Reset view</button>
      {!paused && <button type="button" aria-pressed={localPause} onClick={() => { pose.current.manual = false; setLocalPause(!localPause); }}>
        {localPause ? 'Resume motion' : 'Pause motion'}
      </button>}
    </div>}
  </div>;
}

export default function ProjectDetails({ index, onClose, paused, initialLayer = 0 }: DetailProps) {
  const project = projects[index] || projects[0];
  const [layer, setLayer] = useState(T.MathUtils.clamp(initialLayer, 0, project.layers.length - 1));
  const current = project.layers[layer];
  const dialog = useRef<HTMLDialogElement>(null);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const uid = useId();
  useLayoutEffect(() => {
    const node = dialog.current!;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    node.showModal(); document.body.style.overflow = 'hidden';
    return () => {
      node.close(); document.body.style.overflow = prevOverflow;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  function changeTab(event: KeyboardEvent<HTMLButtonElement>) {
    const positions: Record<string, number> = { ArrowLeft: (layer + 2) % 3, ArrowRight: (layer + 1) % 3, Home: 0, End: 2 };
    if (!(event.key in positions)) return;
    event.preventDefault(); const next = positions[event.key];
    setLayer(next); buttons.current[next]?.focus();
  }
  return <dialog ref={dialog} className="pd-dialog" aria-labelledby={uid + '-title'} aria-describedby={uid + '-summary'}
    style={{ '--pd-accent': project.color } as CSSProperties}
    onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <motion.div className="pd-inner" initial={paused ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: paused ? 0 : .23 }}>
      <header className="pd-head"><span className="pd-kicker">Project inspection</span>
        <button type="button" className="pd-close" onClick={onClose} autoFocus>Close <span aria-hidden="true">×</span></button>
      </header>
      <div className="pd-grid">
        <div className="pd-info">
          <p className="pd-kicker">{project.kind}</p><h2 id={uid + '-title'}>{project.name}</h2>
          <p id={uid + '-summary'} className="pd-summary">{project.summary}</p>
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
          {project.source && <a className="pd-source" href={project.source} target="_blank" rel="noreferrer">Source on GitHub <span aria-hidden="true">↗</span></a>}
        </div>
        <ModelViewer key={project.id} project={project} layer={layer} selectLayer={setLayer} paused={paused} />
      </div>
    </motion.div>
  </dialog>;
}
