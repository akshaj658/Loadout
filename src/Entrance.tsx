import {useCallback,useLayoutEffect,useRef,useState,type CSSProperties,type RefObject} from 'react';
import gsap from 'gsap';
import {armShapes,armAngles,fissure} from './scene/flakeDesign';
import './entrance.css';

export type EntrancePose={assembly:number;pullback:number;light:number};
type Props={pose:RefObject<EntrancePose>;ready:boolean;failed:boolean;paused:boolean;onDone:(focus:boolean)=>void};
type Phase='loading'|'complete'|'transition';

const loaderDuration=6.55;
const transitionDuration=1.93;
const ambientFlakes=[
  [8,21,15,0],[29,12,10,1],[49,26,14,3],[68,13,20,2],
  [13,64,22,4],[37,58,12,2],[65,55,11,0],[81,47,20,5],
];

export default function Entrance({pose,ready,failed,paused,onDone}:Props){
  const root=useRef<HTMLDivElement>(null);
  const playback=useRef<gsap.core.Timeline|null>(null);
  const [phase,setPhase]=useState<Phase>('loading');
  const [skip,setSkip]=useState(false);
  const finished=useRef(false);
  const initialReduced=useRef(paused);
  const finish=useCallback((focus:boolean)=>{
    if(finished.current)return;
    finished.current=true;
    Object.assign(pose.current,{assembly:0,pullback:0,light:0});
    onDone(focus);
  },[pose,onDone]);

  useLayoutEffect(()=>{
    const node=root.current!;
    const previousOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const ctx=gsap.context(()=>{
      const $=gsap.utils.selector(node);
      const motion=gsap.timeline({onComplete:()=>setPhase('complete')});
      playback.current=motion;
      if(initialReduced.current){
        motion.set($('.crystal-face'),{opacity:1}).set($('.crystal-stroke'),{strokeDashoffset:0}).to(node,{opacity:1,duration:.18});
        return;
      }
      const cluster=$('.entrance-crystal'),face=$('.crystal-face'),veins=$('.crystal-stroke'),pulse=$('.crystal-pulse');
      motion.fromTo(cluster,{opacity:0,scale:.94},{opacity:1,scale:1,duration:.95,ease:'power2.out'},0)
        .fromTo(face,{opacity:.15},{opacity:1,duration:1.05,stagger:{each:.11,from:'edges'},ease:'sine.inOut'},.66)
        .to(veins,{strokeDashoffset:0,duration:1.20,stagger:.065,ease:'sine.inOut'},.75)
        .to(cluster,{rotationY:39,rotationZ:-10,duration:1.62,ease:'sine.inOut'},1.9)
        .to(cluster,{rotationY:-22,rotationZ:10,duration:1.32,ease:'sine.inOut'},3.52)
        .to(cluster,{rotationY:0,rotationZ:0,duration:1.15,ease:'power2.inOut'},4.84)
        .to(pulse,{opacity:.95,strokeDashoffset:0,duration:.64,ease:'power2.out'},4.74)
        .to(pulse,{opacity:.14,duration:.60,ease:'sine.out'},5.39)
        .to({}, {duration:loaderDuration-6.0},6.0);
    },node);
    return ()=>{
      document.body.style.overflow=previousOverflow;
      ctx.revert();
      playback.current=null;
      if(finished.current)Object.assign(pose.current,{assembly:0,pullback:0,light:0});
    };
  },[pose]);

  useLayoutEffect(()=>{
    if(!ready||finished.current||phase==='transition')return;
    if(skip){finish(true);return;}
    if(phase==='complete')setPhase('transition');
  },[phase,ready,skip,finish]);

  useLayoutEffect(()=>{
    if(phase!=='transition')return;
    const node=root.current!;
    const ctx=gsap.context(()=>{
      const $=gsap.utils.selector(node);
      const motion=gsap.timeline({onComplete:()=>finish(false)});
      if(paused){
        Object.assign(pose.current,{assembly:0,pullback:0,light:0});
        motion.to(node,{opacity:0,duration:.22});
        return;
      }
      const cluster=$('.entrance-crystal'),fragments=$('.crystal-fragment'),front=$('.entrance-smoke'),back=$('.entrance-smoke-tail');
      motion.to(cluster,{scale:.88,duration:.19,ease:'power2.in'},0)
        .to($('.crystal-pulse'),{opacity:1,duration:.17},0)
        .to($('.crystal-center'),{scale:1.65,opacity:0,duration:.32},.16);
      fragments.forEach((fragment,i)=>{
        const angle=armAngles[i]*Math.PI/180;
        motion.to(fragment,{x:Math.sin(angle)*innerWidth*.51,y:-Math.cos(angle)*innerHeight*.57,
          z:240+i%3*80,rotationZ:(i%2?1:-1)*34,rotationX:31+i*12,scale:1.4+i%2*.55,
          duration:.68,ease:'power2.in'},.18+i%3*.023)
          .to(fragment,{opacity:0,duration:.18,ease:'sine.out'},.62+i%3*.028);
      });
      motion.fromTo(front,{xPercent:-39,scale:1.15,opacity:0},{xPercent:0,scale:1.28,opacity:1,duration:.49,ease:'power2.out'},.16)
        .fromTo(back,{xPercent:-33,scale:1.18,opacity:0},{xPercent:0,scale:1.34,opacity:.77,duration:.54},.29)
        .to($('.entrance-veil'),{opacity:0,duration:.28},.59)
        .to(pose.current,{assembly:0,pullback:0,duration:1.12,ease:'power2.out'},.55)
        .to(pose.current,{light:1,duration:.46,ease:'sine.inOut'},.76)
        .to(pose.current,{light:0,duration:.60,ease:'sine.out'},1.22)
        .to(front,{xPercent:31,opacity:0,duration:.83,ease:'sine.inOut'},.84)
        .to(back,{xPercent:39,opacity:0,duration:1.01,ease:'sine.inOut'},.89)
        .to($('.entrance-controls'),{opacity:0,duration:.20},.22)
        .to('body>#root>header',{opacity:1,duration:.34,ease:'sine.out'},1.16)
        .to('#loadout .identity > *',{opacity:1,y:0,duration:.42,stagger:.06,ease:'power2.out'},1.23)
        .to({}, {duration:.01},transitionDuration-.01);
    },node);
    return ()=>{
      ctx.revert();
      if(finished.current)Object.assign(pose.current,{assembly:0,pullback:0,light:0});
    };
  },[phase,pose,paused,finish]);

  // Changing the OS preference settles an in-progress loader without replaying it.
  useLayoutEffect(()=>{
    if(paused&&!initialReduced.current&&phase==='loading')playback.current?.progress(1);
  },[paused,phase]);

  return <div ref={root} className="entrance" data-phase={phase} aria-label="Cinder–01 introduction">
    <div className="entrance-veil"/>
    <div className="entrance-ambient" aria-hidden="true" hidden={ready||paused}>
      {ambientFlakes.map(([left,top,size,delay],i)=><svg key={i} viewBox="0 0 256 256" style={{
        left:left+'%',top:top+'%',width:size,'--drift-delay':-delay+'s',
      } as CSSProperties}>
        {armAngles.map(angle=><polygon key={angle} points={armShapes[i%3]} transform={`rotate(${angle} 128 128)`} />)}
      </svg>)}
    </div>
    <div className="entrance-smoke entrance-smoke-tail" aria-hidden="true"/>
    <div className="entrance-smoke" aria-hidden="true"/>
    <div className="entrance-crystal" aria-hidden="true">
      <svg className="crystal-defs" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="molten-face" x2="1" y2="1"><stop stopColor="#ed9a53"/><stop offset=".21" stopColor="#782719"/><stop offset=".41" stopColor="#c65a29"/><stop offset=".57" stopColor="#3d160e"/><stop offset=".81" stopColor="#b6421c"/><stop offset="1" stopColor="#ec8b40"/></linearGradient>
        </defs>
      </svg>
      <div className="crystal-center"/>
      {armAngles.map((angle)=><div className="crystal-fragment" key={angle}><svg viewBox="0 0 256 256">
        <g transform={`rotate(${angle} 128 128)`}>
          <polygon points={armShapes[0]} fill="#5a2514" stroke="#824424" strokeWidth="2" transform="translate(2 4)"/>
          <polygon className="crystal-face" points={armShapes[0]} fill="url(#molten-face)" stroke="#f58e48" strokeWidth="1.2"/>
          <path d="M128 128 128 11" className="crystal-edge crystal-stroke" pathLength="1"/>
          <path d={fissure} className="crystal-vein crystal-stroke" pathLength="1"/>
          <path d="M128 128 128 12" className="crystal-pulse" pathLength="1"/>
        </g>
      </svg></div>)}
    </div>
    <div className="entrance-controls">
      <p role="status">{failed?'Artwork preview ready':ready?'Scene ready':'Preparing 3D scene…'}</p>
      {phase!=='transition'&&<button type="button" onClick={()=>setSkip(true)} disabled={skip}>Skip intro <span aria-hidden="true">↗</span></button>}
    </div>
  </div>;
}
