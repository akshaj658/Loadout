import { useEffect, useRef, type RefObject } from 'react';
import * as T from 'three';
import { projects } from '../projects';
import type { CorePreview } from '../corePreview';
import { acquireCoreGeometry } from './projectModel';

type Props = {
  previews: CorePreview[];
  wake: RefObject<() => void>;
  paused: boolean;
  covered: boolean;
};

const speeds = [.22, -.16, .19];
const heights = [.095, .062, .074];
const frequencies = [1.08, .86, 1.36];

function makeView(index: number, element: HTMLButtonElement) {
  const project = projects[index];
  const { geometries, release } = acquireCoreGeometry(project);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, .1, 25);
  const core = new T.Group();
  core.name = 'Card core ' + project.id;
  const model = new T.Group();
  const material = new T.MeshPhongMaterial({
    vertexColors: true, shininess: 62, specular: '#a3a3ad',
    emissive: project.color, emissiveIntensity: .08
  });
  geometries.forEach((geometry, i) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.y = (i - 1) * .11;
    model.add(mesh);
  });
  const bounds = new T.Box3().setFromObject(model);
  const radius = bounds.getBoundingSphere(new T.Sphere()).radius;
  model.position.copy(bounds.getCenter(new T.Vector3())).negate();
  core.add(model);
  const rim = new T.DirectionalLight(project.color, 2.75);
  rim.position.set(3, 1, -3);
  const key = new T.DirectionalLight('#fff2e4', 3.15);
  key.position.set(-3, 5, 4);
  const accent = new T.PointLight(project.color, 3.3, 5);
  accent.position.set(.4, -.26, 1.5);
  scene.add(core, key, rim, accent, new T.HemisphereLight('#e1e6f2', '#4d392f', 1.7));
  return {
    index, element, scene, camera, core, material, rim, radius, age: index * 1.9, hover: 0,
    dispose() { release(); material.dispose(); }
  };
}

export default function CardCoreCanvas({ previews, wake, paused, covered }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const config = useRef({ paused, covered });
  useEffect(() => { config.current = { paused, covered }; wake.current(); }, [paused, covered, wake]);

  useEffect(() => {
    const node = canvas.current!;
    const deck = node.closest<HTMLElement>('.project-loadout')!;
    const anchor = deck.parentElement!;
    let renderer: T.WebGLRenderer;
    try {
      const options = { canvas: node, alpha: true, antialias: true, powerPreference: 'low-power' as const };
      const context = node.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
      if (!context) return;
      renderer = new T.WebGLRenderer({ ...options, context });
    } catch { return; }

    const views = previews.flatMap((preview, index) => preview.element ? [makeView(index, preview.element)] : []);
    const visible = new Set<Element>();
    renderer.autoClear = false;
    renderer.setClearColor(0, 0);
    let frame = 0, lastDraw = 0, width = 0, height = 0, ratio = 0;
    let dirty = true, lost = false;

    function schedule() {
      if (!frame && !lost && !document.hidden && !config.current.covered && (visible.size || anchor.hasAttribute('data-in-transit'))) {
        frame = requestAnimationFrame(draw);
      } else if (frame && (lost || document.hidden || config.current.covered || (!visible.size && !anchor.hasAttribute('data-in-transit')))) {
        cancelAnimationFrame(frame);
        frame = 0;
        lastDraw = 0;
      }
    }
    function refresh() { dirty = true; schedule(); }

    function draw(time: number) {
      frame = 0;
      if (lost || document.hidden || config.current.covered || (!visible.size && !anchor.hasAttribute('data-in-transit'))) return;
      if (!dirty && time - lastDraw < 29) { schedule(); return; }
      const dt = lastDraw ? Math.min(.04, (time - lastDraw) / 1000) : 0;
      lastDraw = time;
      dirty = false;
      const still = config.current.paused;
      const inTransit = anchor.hasAttribute('data-in-transit');
      const exitLight = Number(deck.style.getPropertyValue('--exit-light'));
      const sheet = node.getBoundingClientRect();
      const nextRatio = Math.min(window.devicePixelRatio || 1, 1.3);
      if (!sheet.width || !sheet.height) return;
      if (sheet.width !== width || sheet.height !== height || ratio !== nextRatio) {
        width = sheet.width; height = sheet.height; ratio = nextRatio;
        renderer.setPixelRatio(ratio);
        renderer.setSize(width, height, false);
      }

      renderer.setScissorTest(false);
      renderer.clear();
      renderer.setScissorTest(true);
      for (const view of views) {
        if (!visible.has(view.element) && !inTransit) continue;
        const { index } = view;
        const preview = previews[index];
        const area = view.element.getBoundingClientRect();
        if (!area.width || !area.height) continue;
        const bottom = sheet.bottom - area.bottom;
        const left = area.left - sheet.left;
        // The list items move during the handoff. Keep each render clipped to its current preview.
        const rightEdge = Math.min(width, left + area.width);
        const topEdge = Math.min(height, bottom + area.height);
        const clipX = Math.max(0, left), clipY = Math.max(0, bottom);
        if (rightEdge <= clipX || topEdge <= clipY) continue;
        const opacity = Number(getComputedStyle(view.element.closest('[data-handoff-card]')!).opacity);
        if (opacity <= 0) continue;
        const follow = still ? 1 : 1 - Math.exp(-dt * (preview.held ? 25 : 14));
        const idle = inTransit ? 1 - exitLight : 1;
        if (!still && !preview.held) {
          view.age += dt * idle;
          preview.target.yaw += dt * idle * speeds[index] * (preview.hovered ? .35 : 1);
        }
        const hovering = !still && preview.hovered && !preview.held;
        view.hover = T.MathUtils.lerp(view.hover, +hovering, follow);
        const targetPitch = preview.target.pitch - (hovering ? preview.hoverY * .22 : 0);
        const targetYaw = preview.target.yaw + (hovering ? preview.hoverX * .28 : 0);
        preview.shown.pitch = T.MathUtils.lerp(preview.shown.pitch, targetPitch, follow);
        preview.shown.yaw = T.MathUtils.lerp(preview.shown.yaw, targetYaw, follow);
        preview.shown.roll = T.MathUtils.lerp(preview.shown.roll, preview.target.roll, follow);
        view.core.rotation.set(preview.shown.pitch, preview.shown.yaw, preview.shown.roll);
        view.core.position.y = still ? 0 : Math.sin(view.age * frequencies[index]) * heights[index];
        view.rim.intensity = 2.75 + view.hover * 1.05 + exitLight * (index === 1 ? 1.3 : .35);
        view.material.emissiveIntensity = .068 + (still ? 0 : .025 * Math.sin(view.age * 1.65)) + view.hover * .04;
        view.material.opacity = opacity;
        view.material.transparent = opacity < .99;
        const aspect = area.width / area.height;
        if (view.camera.aspect !== aspect || view.camera.position.z === 0) {
          view.camera.aspect = aspect;
          const halfY = T.MathUtils.degToRad(view.camera.fov / 2);
          const halfFit = Math.min(halfY, Math.atan(Math.tan(halfY) * aspect));
          view.camera.position.z = (view.radius + .10) / Math.sin(halfFit) * 1.055;
          view.camera.updateProjectionMatrix();
        }
        renderer.setViewport(left, bottom, area.width, area.height);
        renderer.setScissor(clipX, clipY, rightEdge - clipX, topEdge - clipY);
        renderer.render(view.scene, view.camera);
        if (view.element.dataset.live !== 'true') view.element.dataset.live = 'true';
      }

      if (!still) schedule();
    }

    const intersections = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      refresh();
    });
    const resize = new ResizeObserver(refresh);
    resize.observe(node);
    for (const view of views) { intersections.observe(view.element); resize.observe(view.element); }
    function contextLost(event: Event) {
      event.preventDefault();
      lost = true;
      for (const view of views) delete view.element.dataset.live;
      schedule();
    }
    function restored() { lost = false; refresh(); }

    wake.current = refresh;
    deck.addEventListener('loadout-handoff', refresh);
    addEventListener('scroll', refresh, { passive: true });
    document.addEventListener('visibilitychange', refresh);
    node.addEventListener('webglcontextlost', contextLost);
    node.addEventListener('webglcontextrestored', restored);
    return () => {
      wake.current = () => {};
      deck.removeEventListener('loadout-handoff', refresh);
      removeEventListener('scroll', refresh);
      document.removeEventListener('visibilitychange', refresh);
      node.removeEventListener('webglcontextlost', contextLost);
      node.removeEventListener('webglcontextrestored', restored);
      cancelAnimationFrame(frame);
      intersections.disconnect();
      resize.disconnect();
      for (const view of views) { delete view.element.dataset.live; view.dispose(); }
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [previews, wake]);

  return <canvas ref={canvas} className="card-core-canvas" aria-hidden="true" />;
}
