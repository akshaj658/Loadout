import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PARTS, findPart } from './scene/parts';
import { Icon } from './Icons';
import './parts.css';

type Props = { embedded?: boolean; selected: string | null; onSelect: (id: string) => void; onClose: () => void; onProject: () => void };
const assemblies = Array.from(new Set(PARTS.map(p => p.assembly)));
export default function PartsInspector({ embedded = false, selected, onSelect, onClose, onProject }: Props) {
  const active = selected ? findPart(selected) : undefined;
  const [group, setGroup] = useState(active?.assembly ?? ''), [search, setSearch] = useState('');
  const close = useRef<HTMLButtonElement>(null), dialog = useRef<HTMLDialogElement>(null);
  const last = useRef(active?.assembly);
  useEffect(() => { if (active && last.current !== active.assembly) { last.current = active.assembly; setGroup(active.assembly); setSearch(''); } }, [active]);
  useEffect(() => { if (!embedded) close.current?.focus({ preventScroll: true }); }, [embedded]);
  const closeAction = useRef(onClose); closeAction.current = onClose;
  useEffect(() => {
    if (embedded) return;
    const node = dialog.current!; node.showModal();
    const old = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeAction.current(); }
      if (e.key === 'Tab') {
        const controls = [...node.querySelectorAll<HTMLElement>('button:not(:disabled), input, [tabindex="0"]')];
        const first = controls[0], last = controls.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener('keydown', key);
    return () => { node.close(); document.body.style.overflow = old; window.removeEventListener('keydown', key); };
  }, [embedded]);
  const term = search.trim().toLowerCase();
  const visible = PARTS.filter(p => term ? (p.assembly + ' ' + p.label).toLowerCase().includes(term) : p.assembly === group);
    const panel = <section className="parts-panel" id="gun-parts-panel" aria-labelledby="part-heading">
      <div className="parts-head"><span className="eyebrow"><i className="signal" />Cinder–01</span><button ref={close} onClick={onClose} aria-label={embedded ? 'Close parts index' : 'Return to loadout'}><Icon name="close" /></button></div>
      <h2 id="part-heading">{active?.label ?? 'Parts index'}</h2>
      {active && <p className="part-description" aria-live="polite">{active.description}</p>}
      {selected === 'core' && <button className="part-project" onClick={onProject}>Inspect equipped project <Icon name="arrow" size={14} /></button>}
      <label className="part-search"><span className="sr-only">Search collectible parts</span><input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search parts…" /></label>
      <div className="part-breadcrumb"><button onClick={() => { setGroup(''); setSearch(''); }}>Assemblies</button>{(group || term) && <span> / {term ? 'Search results' : group}</span>}</div>
      <div className="part-rows" aria-label="Selectable parts">
        {!term && !group ? assemblies.map(name => <button key={name} onClick={() => { setGroup(name); const first = PARTS.find(p => p.assembly === name); if (first) onSelect(first.id); }}>{name}<Icon name="arrow" size={13} /></button>) :
          visible.map(part => <button key={part.id} data-part-id={part.id} aria-pressed={part.id === selected} onClick={() => onSelect(part.id)}>{part.label}<span aria-hidden="true">{part.id === selected ? '●' : '+'}</span></button>)}
        {(term || group) && !visible.length && <p>No matching parts.</p>}
      </div>
    </section>;
  return embedded ? panel : createPortal(<dialog ref={dialog} className="parts-dialog" aria-labelledby="part-heading"
    onCancel={event => { event.preventDefault(); onClose(); }}>{panel}</dialog>, document.body);
}
