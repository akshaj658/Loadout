import { Suspense, lazy, useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { motion } from 'framer-motion';
import { projects } from './projects';
import { Icon } from './Icons';
import type { CoreOrientation, CorePreview } from './corePreview';
import './loadout.css';
import OptionalContentBoundary from './OptionalContentBoundary';

const CardCoreCanvas = lazy(() => import('./scene/CardCoreCanvas'));

type Props = {
  index: number;
  previews: CorePreview[];
  paused: boolean;
  covered: boolean;
  onSelect: (index: number) => void;
  onInspect: (index: number, button: HTMLButtonElement, orientation?: CoreOrientation) => void;
};
type Gesture = { id: number; x: number; y: number; initial: CoreOrientation; intent: 'pending' | 'rotate' | 'scroll' };

function ProjectCard({ index, preview, selected, onSelect, onInspect, wake }: {
  index: number;
  preview: CorePreview;
  selected: boolean;
  onSelect: () => void;
  onInspect: (button: HTMLButtonElement, orientation?: CoreOrientation) => void;
  wake: () => void;
}) {
  const project = projects[index];
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const keyHint = useId();

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    if (event.currentTarget.dataset.live !== 'true') return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, initial: { ...preview.shown }, intent: 'pending' };
    preview.held = true;
    if (event.pointerType !== 'touch') event.currentTarget.setPointerCapture(event.pointerId);
    wake();
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const node = event.currentTarget;
    const drag = gesture.current;
    if (drag?.id === event.pointerId) {
      const x = event.clientX - drag.x, y = event.clientY - drag.y;
      const touch = event.pointerType === 'touch';
      if (drag.intent === 'pending' && Math.hypot(x, y) > (touch ? 9 : 5)) {
        drag.intent = touch && Math.abs(x) < Math.abs(y) * 1.22 ? 'scroll' : 'rotate';
        suppressClick.current = true;
        if (drag.intent === 'rotate') {
          node.setPointerCapture(event.pointerId);
          node.setAttribute('data-core-rotating', '');
          node.dispatchEvent(new Event('cursorhit', { bubbles: true }));
        }
      }
      if (drag.intent !== 'rotate') return;
      preview.target.yaw = drag.initial.yaw + x * .016;
      preview.target.pitch = Math.max(-1.1, Math.min(1.1, drag.initial.pitch + (touch ? 0 : y * .013)));
    } else if (event.pointerType !== 'touch') {
      const rect = node.getBoundingClientRect();
      preview.hovered = true;
      preview.hoverX = (event.clientX - rect.left) / rect.width * 2 - 1;
      preview.hoverY = (event.clientY - rect.top) / rect.height * 2 - 1;
    }
    wake();
  }

  function stop(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    suppressClick.current ||= cancelled;
    preview.held = false;
    preview.hovered = !cancelled && event.pointerType !== 'touch' && event.currentTarget.matches(':hover');
    event.currentTarget.removeAttribute('data-core-rotating');
    event.currentTarget.dispatchEvent(new Event('cursorhit', { bubbles: true }));
    wake();
  }

  return <li data-handoff-card>
    <article className="loadout-card" data-equipped={selected} style={{ '--project-color': project.color } as CSSProperties}>
      <button type="button" className="core-preview" data-project-card={project.id}
        ref={element => { preview.element = element; }}
        aria-label={'Equip ' + project.name + ' core'} aria-pressed={selected} aria-describedby={keyHint}
        onPointerDown={start} onPointerMove={move} onPointerUp={stop}
        onPointerCancel={event => stop(event, true)} onLostPointerCapture={event => stop(event, true)}
        onPointerLeave={() => { preview.hovered = false; wake(); }}
        onClick={event => {
          if (!suppressClick.current || event.detail === 0) onSelect();
          suppressClick.current = false;
        }}
        onKeyDown={event => {
          if (event.currentTarget.dataset.live !== 'true') return;
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
          event.preventDefault();
          preview.target.yaw += event.key === 'ArrowLeft' ? -.24 : event.key === 'ArrowRight' ? .24 : 0;
          const pitch = event.key === 'ArrowUp' ? -.16 : event.key === 'ArrowDown' ? .16 : 0;
          preview.target.pitch = Math.max(-1.1, Math.min(1.1, preview.target.pitch + pitch));
          wake();
        }}>
        <img className="core-poster" src={project.preview} alt="" width="240" height="240" loading="lazy" />
        <span className="core-form" aria-hidden="true">{project.form}</span>
        <span className="core-platform" aria-hidden="true" />
        <span className="core-gesture" aria-hidden="true"><Icon name="drag" size={13} /><span>Drag to rotate</span></span>
      </button>
      <span id={keyHint} className="loadout-sr">Arrow keys rotate the preview. Enter or Space equips this project.</span>
      <div className="loadout-card-copy">
        <div><h3>{project.name}</h3><p>{project.kind}</p></div>
        <div className="loadout-card-actions">
          <button className="project-details-action" type="button" aria-label={'Inspect ' + project.name}
            onClick={event => onInspect(event.currentTarget, preview.element?.dataset.live === 'true' ? { ...preview.shown } : undefined)}>
            Inspect project <Icon name="arrow" size={14} />
          </button>
          {selected && <span className="equip-state"><i />Equipped</span>}
        </div>
      </div>
    </article>
  </li>;
}

export default function ProjectLoadout({ index, previews, paused, covered, onSelect, onInspect }: Props) {
  const project = projects[index];
  const grid = useRef<HTMLDivElement>(null);
  const wake = useRef(() => {});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setMounted(true);
        observer.disconnect();
      }
    }, { rootMargin: '1500px 0px' });
    observer.observe(grid.current!.closest('#projects')!);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="projects" className="project-anchor" aria-labelledby="projects-heading">
      <div className="content-section project-loadout">
      <div className="section-heading loadout-heading">
        <h2 id="projects-heading">Project loadout<span>.</span></h2>
        <p>Rotate a core to explore it. Select it to equip its project.</p>
      </div>

      <div className="loadout-grid" ref={grid}>
        <ul className="loadout-cards" aria-label="Choose a project">
          {projects.map((entry, i) =>
            <ProjectCard key={entry.id} index={i} preview={previews[i]} selected={i === index} wake={() => wake.current()}
              onSelect={() => onSelect(i)} onInspect={(button, orientation) => onInspect(i, button, orientation)} />)}
        </ul>
      </div>

      <div className="equipped-project" data-project-id={project.id} aria-live="polite" aria-atomic="true">
        <motion.div key={project.id} className="equipped-copy" initial={paused ? false : { opacity: .6, y: 5 }}
          animate={{ opacity: 1, y: 0 }} transition={{ duration: .22, ease: [.2,.7,.25,1] }}>
          <div><p className="micro equipped-kind">Equipped project</p><h3>{project.name}</h3></div>
          <p className="equipped-summary">{project.summary}</p>
          <ul className="equipped-stack" aria-label="Technologies">
            {project.stack.map(technology => <li key={technology}>{technology}</li>)}
          </ul>
        </motion.div>
      </div>
        {mounted && <OptionalContentBoundary fallback={null}><Suspense fallback={null}><CardCoreCanvas previews={previews} wake={wake} paused={paused} covered={covered} /></Suspense></OptionalContentBoundary>}
      </div>
      <div className="project-exit-rim" aria-hidden="true" />
    </section>
  );
}
