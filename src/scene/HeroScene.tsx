import { usePageVisible } from '../usePageVisible';
import { setCursorHit } from '../cursorHit';
import type {EntrancePose} from '../Entrance';
import {findPart} from './parts';
import {createClearanceSolver} from './clearance';
import {Component,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode,type RefObject} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import * as T from 'three';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {buildCollectible,disposeModel} from './model';
import {SceneLighting,Terrain,ContactShadow} from './Environment';
import {Reactor} from './Reactor';
import {EmberField} from './EmberField';
import GunGestureSurface,{defaultGunView,type GunView} from './GunGestureSurface';
import {buildScrollStory,copyScrollPose,createScrollPose,storyBeats,type ScrollPose} from './scrollStory';
import {createAssemblyMotion,createGunMotion} from './gunMotion';
gsap.registerPlugin(ScrollTrigger);
const descendingBeats=[...storyBeats].reverse();

export class RenderBoundary extends Component<{children:ReactNode;fallback:ReactNode;onFailure?:()=>void},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.onFailure?.();}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}
type PointerLook={x:number;y:number};
type Signal={open:number;inspect:number;light:number;handoff:number;story:ScrollPose};

type SceneProps={transitioning:boolean;attempt?:number;orbiting:boolean;entering:boolean;entrancePose:RefObject<EntrancePose>;selectedPart:string|null;onPartSelect:(id:string)=>void;paused:boolean;inspecting:boolean;partInspecting?:boolean;reset:number;onInspect:()=>void;onReady:()=>void;onUnavailable:()=>void;hidden:boolean};
type Pick=(x:number,y:number,touch:boolean)=>string|null;
type WorldProps={attempt:number;orbiting:boolean;gunView:RefObject<GunView>;entering:boolean;entrancePose:RefObject<EntrancePose>;selectedPart:string|null;hoverPart:string|null;picker:RefObject<Pick>;paused:boolean;inspecting:boolean;partInspecting:boolean;pointer:RefObject<PointerLook>;pin:RefObject<HTMLButtonElement|null>;rig:RefObject<Signal>;onReady:()=>void;onLost:()=>void;redraw:RefObject<()=>void>};
function World({attempt,orbiting,gunView,entering,entrancePose,selectedPart,hoverPart,picker,paused,inspecting,partInspecting,pointer,pin,rig,onReady,onLost,redraw}:WorldProps){
  const {size,camera,gl,invalidate,setDpr}=useThree(),compact=window.matchMedia('(max-width:760px)').matches;
  useLayoutEffect(()=>{redraw.current=invalidate;return ()=>{redraw.current=()=>{};};},[invalidate,redraw]);
  const mobileFrame=compact&&!paused&&!orbiting&&!inspecting&&!partInspecting;
  const scale=size.width/size.height/(mobileFrame?.63:1);
  const quality=useRef({samples:0,elapsed:0});
  const environment=useRef<T.Group>(null!);
  const approach=useMemo(()=>new T.Vector3(),[]);
  const orientation=useMemo(()=>new T.Quaternion(),[]);
  const worldHeight=2*Math.tan(T.MathUtils.degToRad(16))*10.65,worldWidth=worldHeight*scale;
  const modelSize=Math.min(worldWidth*(compact?.150:.087),compact?1.18:1.68);
  const restX=compact?0:worldWidth*.164;
  const frame=useRef<T.Group>(null!),parallax=useRef<T.Group>(null!),float=useRef<T.Group>(null!),anchor=useRef<T.Group>(null!);
  const storyGroup=useRef<T.Group>(null!),idleGroup=useRef<T.Group>(null!),coreMount=useRef<T.Group>(null!);
  const entranceGroup=useRef<T.Group>(null!);
  const sideView=useRef<T.Group>(null!);
  const crownScroll=useRef<T.Group>(null!),cradleScroll=useRef<T.Group>(null!);
  const stockScroll=useRef<T.Group>(null!),forebodyScroll=useRef<T.Group>(null!);
  const crownEntry=useRef<T.Group>(null!),cradleEntry=useRef<T.Group>(null!);
  const crownInspect=useRef<T.Group>(null!),cradleInspect=useRef<T.Group>(null!);
  const coreScroll=useRef<T.Group>(null!),coreEntry=useRef<T.Group>(null!);
  const manual=useRef<T.Group>(null!);
  const motion=useMemo(createGunMotion,[]);
  const figure=useMemo(buildCollectible,[]),warmFrames=useRef(0);
  const applyAssembly=useMemo(()=>({
    crown:createAssemblyMotion(figure.upper),cradle:createAssemblyMotion(figure.lower),
    stock:createAssemblyMotion(figure.stock),forebody:createAssemblyMotion(figure.forebody),
    core:createAssemblyMotion(new T.Vector3(.08,.12,0)),
  }),[figure]);
  const targeting=useMemo(()=>({ray:new T.Raycaster(),point:new T.Vector2(),center:new T.Vector3(),offset:new T.Vector3()}),[]);
  useLayoutEffect(()=>{
    picker.current=(x,y,touch)=>{
      const rect=gl.domElement.getBoundingClientRect();
      const sample=(dx:number,dy:number)=>{
        targeting.point.set(2*(x+dx-rect.left)/rect.width-1,1-2*(y+dy-rect.top)/rect.height);
        targeting.ray.setFromCamera(targeting.point,camera);
        return figure.interaction.pick(targeting.ray,coreMount.current);
      };
      const direct=sample(0,0);
      if(direct||!touch)return direct;
      const candidates=new Set<string>();
      for(const [dx,dy] of [[-6,0],[6,0],[0,-6],[0,6]]){
        const id=sample(dx,dy);
        if(id&&(!selectedPart||findPart(id)?.assembly===findPart(selectedPart)?.assembly))candidates.add(id);
      }
      return candidates.size===1?[...candidates][0]:null;
    };
    return ()=>{picker.current=()=>null;};
  },[picker,figure,targeting,camera,gl,selectedPart]);
  useLayoutEffect(()=>{invalidate();},[hoverPart,selectedPart,invalidate]);
  const lift=useRef<T.Group>(null!),solve=useMemo(createClearanceSolver,[]);
  const pivot=useMemo(()=>{const box=new T.Box3();for(const piece of figure.assemblies)box.expandByObject(piece,true);return box.getCenter(new T.Vector3()).negate();},[figure]);
  const projected=useMemo(()=>new T.Vector3(),[]),camAim=useMemo(()=>new T.Vector3(),[]),coreNdc=useRef(new T.Vector2(.2,0));
  useEffect(()=>()=>{figure.interaction.dispose();figure.assemblies.forEach(disposeModel);figure.labelMap.dispose();figure.finishMap.dispose();},[figure]);
  useEffect(()=>{const canvas=gl.domElement;const lose=(e:Event)=>{e.preventDefault();onLost();};canvas.addEventListener('webglcontextlost',lose);return ()=>canvas.removeEventListener('webglcontextlost',lose);},[gl,onLost]);
  useFrame((_,dt)=>{
    const {story}=rig.current;
    const q=quality.current;
    if(!entering&&!paused&&dt<.15){
      q.elapsed+=dt;
      if(++q.samples===90){
        const cap=Math.min(devicePixelRatio,compact?1.15:1.5);
        const ratio=gl.getPixelRatio();
        if(q.elapsed>2.12&&ratio>.81)setDpr(Math.max(.8,ratio-.2));
        else if(q.elapsed<1.51&&ratio<cap)setDpr(Math.min(cap,ratio+.1));
        q.elapsed=q.samples=0;
      }
    }
    const {assembly,pullback}=paused?{assembly:0,pullback:0}:entrancePose.current;
    const settle=Math.sin(assembly*13)*assembly*(1-assembly);
    rig.current.open=assembly;
    rig.current.light=entrancePose.current.light;
    lift.current.visible=!entering||pullback<.999||warmFrames.current<2;
    entranceGroup.current.rotation.set(-assembly*.19,assembly*.79+settle*.07,-assembly*.30+settle*.08);
    const lens=camera as T.PerspectiveCamera;
    if(!mobileFrame&&lens.view?.enabled)lens.clearViewOffset();
    const fieldOfView=32+pullback*8;
    if(lens.fov!==fieldOfView){lens.fov=fieldOfView;lens.updateProjectionMatrix();}
    const inspectingPart=inspecting||partInspecting;
    const mode=orbiting?'orbit':inspectingPart?'part':'story';
    const part=selectedPart?findPart(selectedPart):undefined;
    const showChamber=inspecting||(!orbiting&&part?.assembly==='Core chamber');
    const visual=motion.update(mode,story,gunView.current,dt,paused,entering,compact,showChamber);
    const {pose,userRotation,distance,idleTime,idleWeight,focus,chamber:inspect}=visual;
    rig.current.inspect=inspect;
    manual.current.quaternion.copy(userRotation);

    const progress=mode==='story'&&!paused?pose.shot.progress:0;
    rig.current.handoff=progress;
    environment.current.visible=progress<.62;
    if(figure.body.visible!==environment.current.visible){
      for(const assembly of figure.assemblies)assembly.visible=environment.current.visible;
    }
    const framing=mode==='story'?pose.shot.framing:0;
    const opening=pose.shot.opening*(1-pullback);
    const desktopOpening=compact?0:opening;
    storyGroup.current.rotation.set(pose.shot.pitch,pose.shot.yaw+desktopOpening*.10,pose.shot.roll-desktopOpening*.11,'YXZ');
    camera.position.set(0,1.46-pullback*.66+framing*.14,10.55-pullback*5.0-framing*.46-focus+distance);
    camAim.set(restX*(framing*.16+pullback*.45+focus*.21),.03+framing*.12+pullback*.11+desktopOpening*1.12,0);
    const partTurn=orbiting?0:part?.side===-1?Math.PI:part?.assembly==='Muzzle trim'?-.75:0;
    const blend=paused?1:1-Math.exp(-Math.min(dt,.08)*12);
    sideView.current.rotation.y=T.MathUtils.lerp(sideView.current.rotation.y,partTurn,blend);

    const sweepClock=idleTime%8.8;
    figure.emissiveSweep.value=paused?-10:assembly>.01?(1-assembly)*6-3:
      pose.core.z>.03?pose.core.z*4.0-2.5:sweepClock<1.9?sweepClock*3.7-3.6:-10;
    idleGroup.current.rotation.set(Math.sin(idleTime*.52)*.027*idleWeight,Math.sin(idleTime*.38)*.080*idleWeight,Math.sin(idleTime*.45)*.033*idleWeight);
    const openingScale=1+opening*(compact?.19:.25);
    frame.current.position.set(restX+(compact?0:worldWidth*(inspect*.012+framing*.042+desktopOpening*.032)),compact?.17:.10,0);
    frame.current.scale.setScalar(modelSize*openingScale*(1+inspect*(compact?.04:.08)));
    const ease=paused?1:1-Math.exp(-Math.min(dt,.12)*10);
    const response=mode==='story'&&!paused?pose.shot.idle:0;
    parallax.current.rotation.y=T.MathUtils.lerp(parallax.current.rotation.y,pointer.current.x*.053*response,ease);
    parallax.current.rotation.x=T.MathUtils.lerp(parallax.current.rotation.x,pointer.current.y*.029*response,ease);
    float.current.position.y=Math.sin(idleTime*.68)*.072*idleWeight;
    applyAssembly.crown(crownScroll.current,pose.crown);
    applyAssembly.cradle(cradleScroll.current,pose.cradle);
    applyAssembly.stock(stockScroll.current,pose.stock);
    applyAssembly.forebody(forebodyScroll.current,pose.forebody);
    applyAssembly.core(coreScroll.current,pose.core);
    const upperEntry=Math.pow(assembly,.78),lowerEntry=Math.pow(assembly,1.65);
    crownEntry.current.position.set(-upperEntry*.90,upperEntry*.86,upperEntry*.34);
    cradleEntry.current.position.set(lowerEntry*.85,-lowerEntry*.68,-lowerEntry*.28);
    crownEntry.current.rotation.z=upperEntry*.18;
    cradleEntry.current.rotation.z=-lowerEntry*.22;
    coreEntry.current.position.z=assembly*.70;

    const openTop=inspect*Math.max(0,1-pose.crown.y/.65);
    const openBottom=inspect*Math.max(0,1+pose.cradle.y/.59);
    crownInspect.current.position.set(-openTop*.23,openTop*.64,openTop*.21);
    cradleInspect.current.position.set(openBottom*.34,-openBottom*.49,-openBottom*.20);
    crownInspect.current.rotation.z=openTop*.14;
    cradleInspect.current.rotation.z=-openBottom*.13;
    coreMount.current.position.z=inspect*Math.max(0,.26-pose.core.z);
    figure.interaction.update(selectedPart,hoverPart,dt,paused);
    frame.current.updateWorldMatrix(true,true);
    if(selectedPart==='core')anchor.current.getWorldPosition(targeting.center);
    const hasCenter=selectedPart==='core'||(selectedPart&&figure.interaction.worldCenter(selectedPart,targeting.center));
    if(hasCenter)targeting.center.sub(frame.current.position).multiplyScalar(.34);
    else targeting.center.set(0,0,0);
    targeting.offset.lerp(targeting.center,ease);
    camAim.addScaledVector(targeting.offset,focus);
    camera.lookAt(camAim);camera.updateMatrixWorld();
    if(framing<1)solve(lift.current,lens,float.current.position.y,opening);
    if(framing>0){
      // Work in chamber diameters after the clearance solver releases the full gun.
      anchor.current.getWorldPosition(projected);
      const fit=Math.min(1,scale);
      const dive=T.MathUtils.smoothstep(progress,.38,.69);
      const approachZ=(3.06-1.20*T.MathUtils.smoothstep(progress,.17,.42))/fit;
      const z=T.MathUtils.lerp(approachZ,-.24,dive)-14*T.MathUtils.smoothstep(progress,.665,.945);
      approach.copy(projected);
      approach.z+=modelSize*z;
      lens.position.lerp(approach,framing);
      lens.quaternion.slerp(orientation,framing);
      lens.updateMatrixWorld();
    }
    // Preserve the original bottom 63% mobile composition with an off-axis
    // projection, so the canvas never resizes during the dolly.
    if(mobileFrame){
      const offset=.37*(1-framing);
      lens.setViewOffset(size.width,size.height*(1-offset),0,-size.height*offset,size.width,size.height);
    }
    anchor.current.getWorldPosition(projected).project(camera);
    coreNdc.current.set(projected.x,projected.y);
    if(pin.current&&progress<.21){
      const x=(projected.x*.5+.5)*size.width,y=(.5-projected.y*.5)*size.height;
      pin.current.style.setProperty('--pin-x',x.toFixed(2)+'px');pin.current.style.setProperty('--pin-y',y.toFixed(2)+'px');
    }
    if(warmFrames.current===0){warmFrames.current++;invalidate();}
    else if(warmFrames.current===1){warmFrames.current++;onReady();}
  });
  return <><SceneLighting rig={rig}/><group ref={environment}><Terrain compact={compact} attempt={attempt}/><ContactShadow x={restX} width={modelSize*6.9}/><EmberField paused={paused} compact={compact} coreNdc={coreNdc} rig={rig}/></group>
    <group ref={lift} name="Ground clearance"><group ref={float}><group ref={frame}><group ref={entranceGroup} name="Entrance assembly"><group ref={manual} name="Direct inspection"><group ref={storyGroup} name="Scroll choreography"><group ref={idleGroup} name="Idle drift"><group ref={parallax}><group name="Cinder-01"><group ref={sideView} name="Detail orientation"><group position={pivot}>
      <primitive object={figure.body}/>
      <group ref={stockScroll} name="Scroll stock"><primitive object={figure.stock}/></group>
      <group ref={forebodyScroll} name="Scroll forebody"><primitive object={figure.forebody}/></group>
      <group ref={crownScroll} name="Scroll crown"><group ref={crownEntry}><group ref={crownInspect}><primitive object={figure.upper}/></group></group></group>
      <group ref={cradleScroll} name="Scroll cradle"><group ref={cradleEntry}><group ref={cradleInspect}><primitive object={figure.lower}/></group></group></group>
      <group name="Scroll core" ref={coreScroll}><group ref={coreEntry}>
        <group name="Core reveal" ref={coreMount}><Reactor paused={paused} compact={compact} rig={rig} pointer={pointer} finish={figure.finishMap}/><group ref={anchor} position={[.08,.12,0]}/></group>
      </group></group>
    </group></group></group></group></group></group></group></group></group></group></group>
  </>;
}
export default function HeroScene({transitioning,attempt=0,orbiting,entering,entrancePose,selectedPart,onPartSelect,paused,inspecting,partInspecting=false,reset,onInspect,onReady,onUnavailable,hidden}:SceneProps){
  const pageVisible=usePageVisible();
  const stage=useRef<HTMLDivElement>(null),pin=useRef<HTMLButtonElement>(null);
  const pointer=useRef<PointerLook>({x:0,y:0});
  const press=useRef<{id:number;x:number;y:number;moved:boolean;core:boolean}|null>(null);
  const picker=useRef<Pick>(()=>null),tip=useRef<HTMLSpanElement>(null);
  const [hoverPart,setHoverPart]=useState<string|null>(null);
  const redraw=useRef<()=>void>(()=>{});
  const gunView=useRef(defaultGunView());
  const redrawGun=useCallback(()=>redraw.current(),[]);
  const resetGun=useCallback(()=>{gunView.current=defaultGunView();redrawGun();},[redrawGun]);
  useLayoutEffect(()=>{
    redraw.current();
    if (entering) return;
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  },[entering]);
  const rig=useRef<Signal>({open:paused?0:1,inspect:0,light:0,handoff:0,story:createScrollPose()});
  const [parked,setParked]=useState(false);
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[visible,setVisible]=useState(true);
  const loaded=useCallback(()=>{setReady(true);onReady();},[onReady]);
  const lost=useCallback(()=>{setFailed(true);onUnavailable();},[onUnavailable]);
  useLayoutEffect(resetGun,[reset,resetGun]);
  useEffect(()=>{
    const io=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));if(stage.current)io.observe(stage.current);return ()=>io.disconnect();
  },[]);
  useLayoutEffect(()=>{redraw.current();},[orbiting,inspecting,partInspecting,selectedPart,paused]);
  const [compact,setCompact]=useState(()=>matchMedia('(max-width:760px)').matches);
  useEffect(()=>{const media=matchMedia('(max-width:760px)');const change=()=>setCompact(media.matches);media.addEventListener('change',change);return ()=>media.removeEventListener('change',change);},[]);
  useLayoutEffect(()=>{
    const target=rig.current.story,rest=createScrollPose();
    copyScrollPose(target,rest);
    rig.current.handoff=0;
    const journey=document.getElementById('loadout');
    const scene=stage.current?.closest('section') as HTMLElement|null;
    const projects=document.getElementById('projects');
    const deck=projects?.querySelector<HTMLElement>('.project-loadout');
    if(failed||paused||!journey||!scene||!projects||!deck){
      setParked(false);
      scene?.style.setProperty('--exit-progress','0');
      redraw.current();
      return;
    }
    const caption=scene.querySelector<HTMLElement>('.artifact-caption .micro');
    const header=document.querySelector<HTMLElement>('body > #root > header');
    const heading=projects.querySelector('.loadout-heading');
    const cards=Array.from(projects.querySelectorAll<HTMLElement>('[data-handoff-card]'));
    const [leftCard, centerCard, rightCard]=cards;
    const centerPreview=centerCard.querySelector<HTMLElement>('.core-preview')!;
    const rim=projects.querySelector<HTMLElement>('.project-exit-rim')!;
    const summary=projects.querySelector('.equipped-project');
    const exit={radius:0,settle:0,rim:0,light:0};
    let boreX=0,boreY=0,previewX=0,previewY=0,viewportHeight=0;
    const measureExit=()=>{
      const transform=centerCard.style.transform;
      centerCard.style.transform='';
      const previewBounds=centerPreview.getBoundingClientRect();
      const deckBounds=deck.getBoundingClientRect();
      const cardBounds=centerCard.getBoundingClientRect();
      centerCard.style.transformOrigin=`${previewBounds.left-cardBounds.left+previewBounds.width/2}px ${previewBounds.top-cardBounds.top+previewBounds.height/2}px`;
      centerCard.style.transform=transform;
      const headerHeight=header?.offsetHeight??0;
      boreX=scene.offsetWidth/2;
      boreY=scene.offsetHeight/2+parseFloat(getComputedStyle(scene).top)-headerHeight;
      previewX=previewBounds.left-deckBounds.left+previewBounds.width/2;
      previewY=previewBounds.top-deckBounds.top+previewBounds.height/2;
      viewportHeight=window.innerHeight-headerHeight;
    };
    function updateCaption(progress:number){
      stage.current?.toggleAttribute('data-transforming',progress>.09);
      const beat=descendingBeats.find(beat=>progress>=beat.at);
      if(caption&&beat&&caption.textContent!==beat.name)caption.textContent=beat.name;
    }
    let covered=false;
    const draw=(time:number)=>{
      updateCaption(time);

      scene.style.setProperty('--exit-progress',T.MathUtils.smoothstep(time,0,.20).toFixed(4));
      scene.inert=time>=.20;
      // The anchor remains in flow. Only its contents ride the pinned camera.
      const complete=time>=.9995;
      if(complete!==covered){covered=complete;setParked(complete);}
      const active=time>.80&&!complete;
      projects.toggleAttribute('data-in-transit',active);
      const offset=active?Math.min(0,(header?.offsetHeight??0)-projects.getBoundingClientRect().top):0;
      const remaining=1-exit.settle;
      const centerX=T.MathUtils.lerp(boreX,previewX,exit.settle);
      const centerY=T.MathUtils.lerp(boreY,previewY,exit.settle);
      const reach=Math.hypot(Math.max(centerX,2*boreX-centerX),Math.max(centerY,viewportHeight-centerY));
      const radius=exit.radius*(reach+6);
      deck.style.transform=active?'translateY('+offset+'px)':'';
      deck.style.clipPath=complete?'':active?'circle('+radius+'px at '+centerX+'px '+centerY+'px)':'inset(50%)';
      centerCard.style.transform=active
        ? `translate(${(boreX-previewX)*remaining}px,${(boreY-previewY)*remaining}px) scale(${1+remaining*.30})` : '';
      deck.style.setProperty('--exit-light',String(active?exit.light:0));
      rim.style.transform=deck.style.transform;
      rim.style.height=viewportHeight+'px';
      rim.style.setProperty('--rim-x',centerX+'px');
      rim.style.setProperty('--rim-y',centerY+'px');
      rim.style.setProperty('--rim-radius',radius+'px');
      rim.style.opacity=String(active?exit.rim:0);
      if(active||complete)deck.dispatchEvent(new Event('loadout-handoff'));
      redraw.current();
    };
    const revealFocusedProject=()=>{
      if(!covered)projects.scrollIntoView({block:'start',behavior:'instant'});
    };
    projects.addEventListener('focusin',revealFocusedProject);
    setParked(false);
    const ctx=gsap.context(()=>{
      const sequence=gsap.timeline({
        onUpdate:()=>draw(sequence.time()),
        scrollTrigger:{
          id:'cinder-story',trigger:journey,start:()=>'top '+(header?.offsetHeight??0)+'px',
          end:()=>'+='+Math.max(1,journey.offsetHeight-scene.offsetHeight),scrub:.52,
          onRefresh:()=>{
            measureExit();
            draw(sequence.time());
          },
        },
      });
      buildScrollStory(sequence,target);
      sequence
        .to(exit,{radius:1,duration:.20,ease:'sine.inOut'},.80)
        .to(exit,{settle:1,duration:.125,ease:'sine.inOut'},.82)
        .to(exit,{rim:1,light:1,duration:.043,ease:'sine.out'},.80)
        .to(exit,{rim:0,light:0,duration:.055,ease:'sine.inOut'},.945);
      sequence.fromTo(centerCard,{'--card-chrome':0},{'--card-chrome':1,duration:.10,ease:'sine.inOut'},.845);
      sequence.fromTo([leftCard,rightCard],{opacity:0,y:24},{opacity:1,y:0,duration:.085,stagger:.025,ease:'sine.out'},.87);
      if(heading)sequence.fromTo(heading,{opacity:0,y:16},{opacity:1,y:0,duration:.08,ease:'sine.out'},.91);
      if(summary)sequence.fromTo(summary,{opacity:0,y:18},{opacity:1,y:0,duration:.065,ease:'sine.out'},.935);
    },journey);
    ScrollTrigger.refresh();
    const refresh=requestAnimationFrame(()=>ScrollTrigger.refresh());
    let resizeRaf=0;
    const ro=new ResizeObserver(()=>{
      cancelAnimationFrame(resizeRaf);
      resizeRaf=requestAnimationFrame(()=>ScrollTrigger.refresh());
    });
    ro.observe(journey);ro.observe(scene);ro.observe(deck);
    return ()=>{
      ro.disconnect();cancelAnimationFrame(resizeRaf);cancelAnimationFrame(refresh);
      ctx.revert();copyScrollPose(target,rest);rig.current.handoff=0;
      scene.style.setProperty('--exit-progress','0');
      centerCard.style.transform=centerCard.style.transformOrigin='';
      rim.style.opacity='0';
      deck.style.removeProperty('--exit-light');
      projects.removeEventListener('focusin',revealFocusedProject);
      scene.inert=false;
      projects.removeAttribute('data-in-transit');
      deck.style.clipPath=deck.style.transform='';
      updateCaption(0);
    };
  },[failed,paused,compact]);
  const fallback=<div className="scene-poster" role="img" aria-label="Cinder-01 with its illuminated amber core above volcanic ground"/>;
  function hoverAt(x:number,y:number){
    if(!stage.current)return;
    const bounds=stage.current.getBoundingClientRect();
    const hit = picker.current(x, y, false);
    setHoverPart(hit);
    setCursorHit(stage.current, !!hit);
    if(tip.current){
      tip.current.style.left=Math.max(0,Math.min(bounds.width-160,x-bounds.left+15))+'px';
      tip.current.style.top=Math.max(0,y-bounds.top-30)+'px';
    }
  }
  const clearHover = useCallback(() => {
    setHoverPart(null);
    setCursorHit(stage.current, false);
  }, []);
  useLayoutEffect(clearHover, [clearHover, orbiting, inspecting, partInspecting, hidden, failed]);
  useEffect(() => {
    window.addEventListener('scroll', clearHover, { passive: true });
    return () => window.removeEventListener('scroll', clearHover);
  }, [clearHover]);
  function onSelect(x:number,y:number,touch:boolean){
    const id=picker.current(x,y,touch);
    if(id)onPartSelect(id);
  }
  return <div className="scene" ref={stage} data-ready={ready||failed} data-mode={failed?'poster':'live'}
    onPointerDown={event=>{
      if(orbiting||failed||inspecting||event.button!==0||!event.isPrimary)return;
      const core=event.target instanceof Element&&!!event.target.closest('.core-pin');
      press.current={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false,core};
    }}
    onPointerMove={event=>{
      if(orbiting||failed||inspecting)return;
      const bounds=event.currentTarget.getBoundingClientRect();
      const p=press.current;
      if(p?.id===event.pointerId&&!p.moved&&Math.hypot(event.clientX-p.x,event.clientY-p.y)>7){
        p.moved=true;
        clearHover();
      }
      if(event.pointerType==='touch')return;
      pointer.current.x=T.MathUtils.clamp(2*(event.clientX-bounds.left)/bounds.width-1,-1,1);
      pointer.current.y=T.MathUtils.clamp(2*(event.clientY-bounds.top)/bounds.height-1,-1,1);
      if(!p)hoverAt(event.clientX,event.clientY);
    }}
    onPointerLeave={()=>{
      if(!orbiting)press.current=null;
      clearHover();pointer.current.x=0;pointer.current.y=0;
    }}
    onPointerUp={event=>{
      const p=press.current;press.current=null;
      if(orbiting||!p||p.id!==event.pointerId||p.moved||Math.hypot(event.clientX-p.x,event.clientY-p.y)>7)return;
      if(p.core){pin.current?.focus({preventScroll:true});onInspect();}
      else onSelect(event.clientX,event.clientY,event.pointerType==='touch');
    }}
    onPointerCancel={()=>{press.current=null;clearHover();}}>
    {failed?fallback:<RenderBoundary fallback={fallback} onFailure={lost}><Canvas frameloop={visible&&pageVisible&&!hidden?(parked||paused||(entering&&!transitioning)?'demand':'always'):'never'} camera={{fov:32,near:.018,far:72}} dpr={[.8,compact?1.15:1.5]} gl={{antialias:true,alpha:true,powerPreference:'high-performance'}}>
      <World attempt={attempt} orbiting={orbiting} gunView={gunView} entering={entering} entrancePose={entrancePose} picker={picker} selectedPart={selectedPart} hoverPart={hoverPart} pointer={pointer} rig={rig} pin={pin} paused={paused} inspecting={inspecting} partInspecting={partInspecting} onReady={loaded} onLost={lost} redraw={redraw}/>
    </Canvas></RenderBoundary>}
    {!ready&&!failed&&!entering&&fallback}
    {!failed&&<button ref={pin} className="core-pin" aria-label="Inspect energy core" tabIndex={inspecting?-1:0} hidden={orbiting||inspecting||partInspecting||!ready}
      onClick={e=>{if(e.detail===0)onInspect();}}><span className="pin-line"/><span className="pin-tag">Energy core <b>+</b></span></button>}
    {orbiting&&!failed&&<GunGestureSurface view={gunView} onChange={redrawGun} onReset={resetGun}
      onHover={hoverAt} onLeave={clearHover}
      onSelect={onSelect}/>}
    <span ref={tip} className="part-tip" hidden={!hoverPart||inspecting} aria-hidden="true">{findPart(hoverPart??'')?.label}</span>
    {!ready&&!failed&&!entering&&<span className="loading" role="status">Preparing collectible…</span>}
  </div>;
}
