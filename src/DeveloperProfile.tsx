import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cubicBezier, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Icon } from './Icons';
import { dossier, profile } from './profile';
import Wordmark, { type BrandTone } from './Wordmark';
import './profile.css';

gsap.registerPlugin(ScrollTrigger);

const tabEase = cubicBezier(.22, .67, .28, 1);

export default function DeveloperProfile({ entering, paused, tone }: { entering: boolean; paused: boolean; tone: BrandTone }) {
  const section = useRef<HTMLElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [selected, setSelected] = useState(0);
  const [copyFeedback, setCopyFeedback] = useState('');
  const copyTimer = useRef(0);
  const id = useId();
  const animate = !entering && !paused;

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  async function copyDiscord() {
    let message: string;
    try {
      await navigator.clipboard.writeText(profile.discord);
      message = 'Username copied';
    } catch {
      message = 'Username: ' + profile.discord;
    }
    window.clearTimeout(copyTimer.current);
    setCopyFeedback(message);
    copyTimer.current = window.setTimeout(() => setCopyFeedback(''), 2400);
  }

  useLayoutEffect(() => {
    if (!animate) return;
    const node = section.current!;
    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        scrollTrigger: {
          id: 'developer-profile', trigger: node, start: 'top 95%', end: 'clamp(top 28%)', scrub: true,
        },
      });
      timeline.fromTo('.profile-plate', { y: 27, opacity: .67 }, { y: -2, opacity: 1, duration: .65, ease: 'power2.out' }, 0)
        .to('.profile-plate', { y: 0, duration: .23, ease: 'sine.inOut' }, .65)
        .fromTo('.profile-scan', { xPercent: -145 }, { xPercent: 380, duration: .69, ease: 'sine.inOut' }, .1)
        .fromTo('.profile-scan', { opacity: 0 }, { opacity: .88, duration: .19, ease: 'sine.out' }, .13)
        .to('.profile-scan', { opacity: 0, duration: .24, ease: 'sine.in' }, .55)
        .fromTo('.profile-wordmark', { opacity: .26, y: 7 }, { opacity: 1, y: 0, duration: .37, ease: 'power2.out' }, .21)
        .fromTo('[data-profile-intro]', { y: 9, opacity: .52 },
          { y: 0, opacity: 1, duration: .34, stagger: .064, ease: 'power2.out' }, .34);
    }, node);
    // A fragment can become the scroll destination in the same commit that unlocks the page.
    const frame = requestAnimationFrame(() => ScrollTrigger.getById('developer-profile')?.refresh());
    return () => { cancelAnimationFrame(frame); ctx.revert(); };
  }, [animate]);

  useEffect(() => {
    if (!animate) return;
    const panel = plate.current!;
    const light = glow.current!;
    let frame = 0;
    let point: { x: number; y: number } | null = null;
    let visible = false;

    function clear() {
      point = null;
      cancelAnimationFrame(frame);
      frame = 0;
      delete panel.dataset.lit;
    }
    function paint() {
      frame = 0;
      if (!point || !visible || document.hidden) return;
      const { left, top, right, bottom } = panel.getBoundingClientRect();
      if (point.x < left || point.x > right || point.y < top || point.y > bottom) { clear(); return; }
      light.style.transform = `translate3d(${point.x - left}px,${point.y - top}px,0)`;
      panel.dataset.lit = 'true';
    }
    function schedule() {
      if (point && visible && !frame) frame = requestAnimationFrame(paint);
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      point = { x: event.clientX, y: event.clientY };
      schedule();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else clear();
    });
    observer.observe(panel);
    panel.addEventListener('pointermove', move, { passive: true });
    panel.addEventListener('pointerleave', clear);
    window.addEventListener('scroll', schedule, { passive: true });
    document.addEventListener('visibilitychange', clear);
    return () => {
      clear();
      observer.disconnect();
      panel.removeEventListener('pointermove', move);
      panel.removeEventListener('pointerleave', clear);
      window.removeEventListener('scroll', schedule);
      document.removeEventListener('visibilitychange', clear);
    };
  }, [animate]);

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = dossier.length;
    const next = {
      ArrowLeft: (index + count - 1) % count,
      ArrowRight: (index + 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setSelected(next);
    tabs.current[next]?.focus();
  }

  return <section id="about" className="content-section profile-section" ref={section} aria-labelledby={id + '-title'}>
    <div className="profile-plate" ref={plate}>
      <div className="profile-hardware" aria-hidden="true">
        <i /><i /><i /><i />
        <b className="profile-scar profile-scar-top" /><b className="profile-scar profile-scar-bottom" />
      </div>
      <div className="profile-effects" aria-hidden="true">
        <span className="profile-scan" />
        <span className="profile-pointer-glow" ref={glow} />
      </div>

      <div className="profile-identity" aria-hidden="true">
        <div className="profile-etching" />
        <Wordmark className="profile-wordmark" variant="monogram" tone={tone} loading="lazy" />
        <span className="profile-location">{profile.location}</span>
      </div>

      <div className="profile-content">
        <div className="profile-title">
          <p className="profile-kicker" data-profile-intro><i />Developer dossier</p>
          <h2 id={id + '-title'} data-profile-intro>{profile.name}<span aria-hidden="true">.</span></h2>
          <p className="profile-roles" data-profile-intro>{profile.role} <em>{profile.interest}</em></p>
          <p className="profile-education" data-profile-intro>Computer science student at <strong>{profile.school}</strong>, {profile.location}.</p>
        </div>

        <div className="profile-dossier" data-profile-intro>
          <div className="profile-tabs" role="tablist" aria-label="Developer dossier">
            {dossier.map((page, i) => <motion.button type="button" role="tab" key={page.id}
              id={id + '-tab-' + page.id} aria-controls={id + '-panel-' + page.id} aria-selected={i === selected}
              tabIndex={i === selected ? 0 : -1} ref={element => { tabs.current[i] = element; }}
              whileTap={animate ? { scale: .97 } : undefined} transition={{ duration: .13, ease: tabEase }}
              onClick={() => setSelected(i)} onKeyDown={event => handleTabKey(event, i)}>{page.label}</motion.button>)}
          </div>
          <div className="profile-pages">
            {dossier.map((page, i) => {
              const active = selected === i;
              const Records = page.id === 'journey' ? 'ol' : 'ul';
              return <section className="profile-page" role="tabpanel" key={page.id} data-active={active}
                id={id + '-panel-' + page.id} aria-labelledby={id + '-tab-' + page.id}
                tabIndex={active ? 0 : -1} inert={!active} aria-hidden={!active}>
                <motion.div initial={false} animate={{ opacity: active || !animate ? 1 : .28, y: active || !animate ? 0 : 6 }}
                  transition={{ duration: animate ? .23 : 0, ease: tabEase }}>
                  <h3>{page.heading}</h3>
                  {page.copy && <p>{page.copy}</p>}
                  {page.id === 'background' && <ul className="profile-toolkit" aria-label="Toolkit">
                    {profile.toolkit.map(tool => <li key={tool}>{tool}</li>)}
                  </ul>}
                  {page.records && <Records className="profile-records">
                    {page.records.map(record => <li key={record.title}>
                      <div className="profile-record-title">
                        {record.date && <time dateTime={record.date}>{record.dateLabel}</time>}
                        <strong>{record.title}</strong>
                      </div>
                      <p>{record.description}</p>
                    </li>)}
                  </Records>}
                </motion.div>
              </section>;
            })}
          </div>
        </div>

        <div className="profile-links" role="group" aria-label="Contact Akshaj" data-profile-intro>
          <a href={profile.linkedin} target="_blank" rel="noreferrer"><Icon name="linkedin" size={15} />LinkedIn <Icon name="external" size={13} /></a>
          <div className="profile-discord">
            <button type="button" onClick={copyDiscord} aria-label={'Copy Discord username ' + profile.discord}>
              Discord <span>{profile.discord}</span> <Icon name="copy" size={14} />
            </button>
            <span className="profile-copy-status" role="status">{copyFeedback}</span>
          </div>
          <a href={profile.email}><Icon name="mail" size={15} />Email</a>
          <a href={profile.github} target="_blank" rel="noreferrer"><Icon name="github" size={15} />GitHub <Icon name="external" size={13} /></a>
        </div>
      </div>
    </div>
  </section>;
}
