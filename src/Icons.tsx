export type IconName = 'arrow' | 'external' | 'crosshair' | 'github' | 'linkedin' | 'mail' | 'copy' | 'rotate' | 'pause' | 'play' | 'drag' | 'down' | 'close' | 'layers';
const paths: Record<IconName, React.ReactNode> = {
    arrow: <path d="M4 12h15m-6-6 6 6-6 6" />, external: <path d="M6 18 18 6M7 6h11v11" />,
    linkedin: <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 11v6m4 0v-6m0 3a2.5 2.5 0 0 1 5 0v3"/><circle cx="8" cy="7.5" r=".5" fill="currentColor"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></>,
    crosshair: <><circle cx="12" cy="12" r="6.5" /><path d="M12 2v5m0 10v5M2 12h5m10 0h5" /><circle cx="12" cy="12" r="1" /></>,
    github: <path fill="currentColor" stroke="none" d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.54v-2.08c-3.09.68-3.74-1.31-3.74-1.31-.51-1.29-1.24-1.63-1.24-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.7 1.14 1.7 1.14.99 1.7 2.6 1.21 3.24.93.1-.72.39-1.21.71-1.49-2.47-.28-5.06-1.23-5.06-5.49 0-1.21.43-2.2 1.14-2.98-.11-.28-.49-1.41.11-2.94 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.04-1.14 3.04-1.14.61 1.53.23 2.66.12 2.94.71.78 1.14 1.77 1.14 2.98 0 4.27-2.6 5.21-5.09 5.49.4.35.76 1.02.76 2.06v3.06c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />,
    rotate: <path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6" />, pause: <path d="M8 5v14m8-14v14" />, play: <path d="m8 5 10 7-10 7z" />,
    drag: <><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-27 12 12)" /><circle cx="12" cy="12" r="3" /></>,
    down: <path d="M12 3v17m-6-6 6 6 6-6" />, close: <path d="m5 5 14 14M5 19 19 5" />,
    layers: <path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5" />
};
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) { return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>; }
export function Mark() { return <svg className="brand-mark" viewBox="0 0 40 34" aria-hidden="true"><path fill="currentColor" d="M1 31 15 3h7L9 31zm13 0 9-19 7 1-9 18zm11 0 5-11 8 11z" /></svg>; }
