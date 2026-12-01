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
import {EmberField} from './EmberField';
import GunGestureSurface,{defaultGunView,type GunView} from './GunGestureSurface';
import {blendScrollPose,buildScrollStory,createAssemblyPivot,createScrollPose,type ScrollPose} from './scrollStory';
gsap.registerPlugin(ScrollTrigger);

export class RenderBoundary extends Component<{children:ReactNode;fallback:ReactNode;onFailure?:()=>void},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.onFailure?.();}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}
type Input={yaw:number;pitch:number;px:number;py:number;dragging:boolean};
type Signal={open:number;inspect:number;focus:number;light:number;story:ScrollPose};

type SceneProps={orbiting:boolean;entering:boolean;entrancePose:RefObject<EntrancePose>;selectedPart:string|null;onPartSelect:(id:string)=>void;paused:boolean;inspecting:boolean;partInspecting?:boolean;reset:number;onInspect:()=>void;onReady:()=>void;onUnavailable:()=>void;hidden:boolean};
const vertex='varying vec3 v; varying vec3 facet;void main(){v=position; facet=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const fragment=`varying vec3 v; varying vec3 facet;uniform float phase;uniform float radiance;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);}
void main(){
 vec3 p=normalize(v);float rock=noise(p*3.4+phase*.35)+.38*noise(p*9.)+.14*noise(p*22.);
 float veins=exp(-abs(rock-.73)*27.);
 float heat=pow(max(0.,dot(p,normalize(vec3(-.22,.28,.9)))),3.);
 float glassLight=.30+.70*max(.08,dot(normalize(facet),normalize(vec3(-.42,.7,.75))));
 vec3 col=mix(vec3(.23,.033,.017),vec3(1.,.42,.04),clamp(rock*.82+heat*.21,0.,1.))*glassLight;
 col+=vec3(.85,.53,.16)*veins+vec3(.73,.43,.12)*heat*heat;
 gl_FragColor=vec4(col*radiance,1.);
}`;
function FloatingCore({paused,rig}:{paused:boolean;rig:RefObject<Signal>}){
  const surface=useRef<T.ShaderMaterial>(null!);
  const rotating=useRef<T.Group>(null!),lamp=useRef<T.PointLight>(null!),uniforms=useMemo(()=>({phase:{value:0},radiance:{value:1}}),[]);
  useFrame((_,dt)=>{
    if(!paused){rotating.current.rotation.y+=Math.min(dt,.07)*.36;surface.current.uniforms.phase.value+=Math.min(dt,.07)*.27;}
    const pulse=paused?0:Math.sin(surface.current.uniforms.phase.value*6.7);
    surface.current.uniforms.radiance.value=1+pulse*.09+rig.current.inspect*.2+(!paused?Math.sin(rig.current.inspect*Math.PI)*.36:0);
    lamp.current.intensity=3.15+pulse*.45+rig.current.inspect*1.2;
  });
  return <group position={[.08,.12,0]}>
    <group ref={rotating} name="Suspended crystal"><mesh scale={[.90,1.37,.91]}><icosahedronGeometry args={[.252,0]}/><shaderMaterial ref={surface} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms}/></mesh>
    <mesh rotation={[.45,.4,.5]}><torusGeometry args={[.34,.008,6,48,4.5]}/><meshBasicMaterial color="#ffd382"/></mesh></group>
    <pointLight ref={lamp} color="#ff831e" intensity={2.2} distance={2.1} decay={2}/>
    <sprite scale={[1.18,1.18,1]} position={[0,0,.32]}><shaderMaterial transparent depthWrite={false} blending={T.AdditiveBlending}
      vertexShader={'varying vec2 st;void main(){st=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}'}
      fragmentShader={'varying vec2 st;void main(){float d=length(st-.5);gl_FragColor=vec4(1.,.32,.035,.50*exp(-13.*d)*(1.-smoothstep(.32,.5,d)));}'}/></sprite>
  </group>;
}
type Pick=(x:number,y:number,touch:boolean)=>string|null;
type WorldProps={orbiting:boolean;gunView:RefObject<GunView>;entering:boolean;entrancePose:RefObject<EntrancePose>;selectedPart:string|null;hoverPart:string|null;picker:RefObject<Pick>;paused:boolean;inspecting:boolean;partInspecting:boolean;input:RefObject<Input>;pin:RefObject<HTMLButtonElement|null>;rig:RefObject<Signal>;onReady:()=>void;onLost:()=>void;redraw:RefObject<()=>void>};
function World({orbiting,gunView,entering,entrancePose,selectedPart,hoverPart,picker,paused,inspecting,partInspecting,input,pin,rig,onReady,onLost,redraw}:WorldProps){
  const {size,camera,gl,invalidate}=useThree(),compact=window.matchMedia('(max-width:760px)').matches;
  useLayoutEffect(()=>{redraw.current=invalidate;return ()=>{redraw.current=()=>{};};},[invalidate,redraw]);
  const scale=size.width/size.height;
  const worldHeight=2*Math.tan(T.MathUtils.degToRad(16))*10.65,worldWidth=worldHeight*scale;
  const modelSize=Math.min(worldWidth*(compact?.150:.087),compact?1.18:1.68);
  const restX=compact?0:worldWidth*.164;
  const frame=useRef<T.Group>(null!),orbit=useRef<T.Group>(null!),parallax=useRef<T.Group>(null!),float=useRef<T.Group>(null!),anchor=useRef<T.Group>(null!);
  const storyGroup=useRef<T.Group>(null!),idleGroup=useRef<T.Group>(null!),coreMount=useRef<T.Group>(null!);
  const entranceGroup=useRef<T.Group>(null!);
  const sideView=useRef<T.Group>(null!);
  const crownScroll=useRef<T.Group>(null!),cradleScroll=useRef<T.Group>(null!);
  const stockScroll=useRef<T.Group>(null!),forebodyScroll=useRef<T.Group>(null!);
  const crownEntry=useRef<T.Group>(null!),cradleEntry=useRef<T.Group>(null!);
  const crownInspect=useRef<T.Group>(null!),cradleInspect=useRef<T.Group>(null!);
  const coreScroll=useRef<T.Group>(null!),coreEntry=useRef<T.Group>(null!);
  const displayed=useMemo(createScrollPose,[]);
  const held=useMemo(createScrollPose,[]);
  const inspectionPose=useMemo(createScrollPose,[]);
  const handoff=useRef({mode:'story',progress:1,distance:0,fromDistance:0,yaw:0,pitch:0});
  const manual=useRef<T.Group>(null!);
  const manualPose=useMemo(()=>({
    axes:new T.Euler(0,0,0,'YXZ'),
    from:new T.Quaternion(),neutral:new T.Quaternion()
  }),[]);
  const figure=useMemo(buildCollectible,[]),time=useRef(0),warmFrames=useRef(0);
  const assemblyPivots=useMemo(()=>({
    crown:createAssemblyPivot(figure.upper),cradle:createAssemblyPivot(figure.lower),
    stock:createAssemblyPivot(figure.stock),forebody:createAssemblyPivot(figure.forebody),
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
  const projected=useMemo(()=>new T.Vector3(),[]),camAim=useMemo(()=>new T.Vector3(),[]);
  useEffect(()=>()=>{figure.interaction.dispose();figure.assemblies.forEach(disposeModel);figure.labelMap.dispose();figure.finishMap.dispose();},[figure]);
  useEffect(()=>{const canvas=gl.domElement;const lose=(e:Event)=>{e.preventDefault();onLost();};canvas.addEventListener('webglcontextlost',lose);return ()=>canvas.removeEventListener('webglcontextlost',lose);},[gl,onLost]);
  useFrame((_,dt)=>{
    const {inspect,focus,story}=rig.current;
    const {assembly,pullback}=paused?{assembly:0,pullback:0}:entrancePose.current;
    const settle=Math.sin(assembly*13)*assembly*(1-assembly);
    rig.current.open=assembly;
    rig.current.light=entrancePose.current.light;
    lift.current.visible=!entering||pullback<.999||warmFrames.current<2;
    entranceGroup.current.rotation.set(-assembly*.19,assembly*.79+settle*.07,-assembly*.30+settle*.08);
    const lens=camera as T.PerspectiveCamera;
    const fieldOfView=32+pullback*8;
    if(lens.fov!==fieldOfView){lens.fov=fieldOfView;lens.updateProjectionMatrix();}
    const inspectingPart=inspecting||partInspecting;
    if(!paused&&!entering&&!inspectingPart&&!orbiting&&!input.current.dragging)time.current+=Math.min(.07,dt);
    const mode=orbiting?'orbit':inspectingPart?'parts':'story';
    const state=handoff.current;
    if(mode!==state.mode){
      blendScrollPose(held,displayed,displayed,0);
      state.fromDistance=state.distance;
      manualPose.from.copy(manual.current.quaternion);
      if(orbiting){
        // Keep the current camera angle as the starting point, with the complete gun fitted out.
        inspectionPose.pitch=displayed.pitch;inspectionPose.yaw=displayed.yaw;
        inspectionPose.roll=displayed.roll;inspectionPose.camera=displayed.camera;
        inspectionPose.live=0;
        manualPose.axes.setFromQuaternion(manual.current.quaternion);
        state.yaw=manualPose.axes.y;state.pitch=manualPose.axes.x;
      }
      state.mode=mode;state.progress=0;
    }
    const frameDelta=Math.min(dt,.1);
    state.progress=paused?1:Math.min(1,state.progress+frameDelta/.47);
    const p=state.progress,weight=p*p*(3-2*p);
    const pose=displayed;
    const destination=orbiting?inspectionPose:inspectingPart?held:story;
    blendScrollPose(pose,held,destination,weight);

    if(orbiting){
      const {yaw,pitch,distance}=gunView.current;
      const response=paused?1:1-Math.exp(-frameDelta*15);
      state.yaw=T.MathUtils.lerp(state.yaw,yaw,response);
      state.pitch=T.MathUtils.lerp(state.pitch,pitch,response);
      manualPose.axes.set(state.pitch,state.yaw,0);
      manual.current.quaternion.setFromEuler(manualPose.axes);
      // Leave room to pinch inward before the frustum fit sets the closest view.
      const restingDistance=compact?2.55:1.8;
      state.distance=T.MathUtils.lerp(state.distance,restingDistance+distance,response);
    }else{
      manual.current.quaternion.slerpQuaternions(manualPose.from,manualPose.neutral,weight);
      state.distance=T.MathUtils.lerp(state.fromDistance,0,weight);
    }

    const closeness=pose.camera*.62+focus*1.0;
    camera.position.set(0,1.46-pullback*.66+pose.camera*.18,10.55-pullback*5.0-closeness+state.distance);
    camAim.set(restX*(pose.camera*.20+pullback*.45+focus*.21),.03+pose.camera*.10+pullback*.11,0);
    const blend=paused?1:1-Math.exp(-Math.min(dt,.12)*18);
    const part=selectedPart?findPart(selectedPart):undefined;
    const viewYaw=orbiting?0:part?.side===-1?Math.PI:part?.assembly==='Muzzle trim'?-Math.PI*.24:0;
    sideView.current.rotation.y=T.MathUtils.lerp(sideView.current.rotation.y,viewYaw,paused?1:blend*.7);
    if(Math.abs(viewYaw-sideView.current.rotation.y)<.0001)sideView.current.rotation.y=viewYaw;
    storyGroup.current.rotation.set(pose.pitch,pose.yaw,pose.roll);
    const idleWeight=paused?0:(1-focus)*pose.live;
    const sweepClock=time.current%8.8;
    figure.emissiveSweep.value=paused?-10:assembly>.01?(1-assembly)*6-3:pose.core.z>.03?pose.core.z*4.8-2.5:sweepClock<1.9?sweepClock*3.7-3.6:-10;
    idleGroup.current.rotation.set(Math.sin(time.current*.53)*.030*idleWeight,Math.sin(time.current*.44)*.105*idleWeight,Math.sin(time.current*.39)*.035*idleWeight);
    frame.current.position.set(restX+(compact?0:inspect*worldWidth*.012),compact?.17:.10,0);
    frame.current.scale.setScalar(modelSize*(1+inspect*(compact?.04:.08)));
    const ease=paused?1:1-Math.exp(-Math.min(dt,.12)*10);
    const pointerWeight=orbiting||inspecting?0:Math.max(.16,pose.live);
    orbit.current.rotation.y=T.MathUtils.lerp(orbit.current.rotation.y,-.61+input.current.yaw*pointerWeight,ease);
    orbit.current.rotation.x=T.MathUtils.lerp(orbit.current.rotation.x,.34+input.current.pitch*pointerWeight,ease);
    orbit.current.rotation.z=.39;
    parallax.current.rotation.y=T.MathUtils.lerp(parallax.current.rotation.y,paused||orbiting||inspectingPart?0:T.MathUtils.clamp(input.current.px,-1,1)*.073*pose.live,ease);
    parallax.current.rotation.x=T.MathUtils.lerp(parallax.current.rotation.x,paused||orbiting||inspectingPart?0:T.MathUtils.clamp(input.current.py,-1,1)*.043*pose.live,ease);
    float.current.position.y=Math.sin(time.current*.74)*.084*idleWeight;
    assemblyPivots.crown(crownScroll.current,pose.crown);
    assemblyPivots.cradle(cradleScroll.current,pose.cradle);
    assemblyPivots.stock(stockScroll.current,pose.stock);
    assemblyPivots.forebody(forebodyScroll.current,pose.forebody);
    coreScroll.current.position.set(pose.core.x,pose.core.y,pose.core.z);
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
    solve(lift.current,camera as T.PerspectiveCamera,float.current.position.y);
    anchor.current.getWorldPosition(projected).project(camera);
    if(pin.current){
      const x=(projected.x*.5+.5)*size.width,y=(.5-projected.y*.5)*size.height;
      pin.current.style.setProperty('--pin-x',x.toFixed(2)+'px');pin.current.style.setProperty('--pin-y',y.toFixed(2)+'px');
    }
    if(warmFrames.current===0){warmFrames.current++;invalidate();}
    else if(warmFrames.current===1){warmFrames.current++;onReady();}
  });
  return <><SceneLighting rig={rig}/><Terrain compact={compact}/><ContactShadow x={restX} width={modelSize*6.9}/><EmberField paused={paused} compact={compact}/>
    <group ref={lift} name="Ground clearance"><group ref={float}><group ref={frame}><group ref={entranceGroup} name="Entrance assembly"><group ref={manual} name="Direct inspection"><group ref={storyGroup} name="Scroll choreography"><group ref={idleGroup} name="Idle drift"><group ref={parallax}><group ref={orbit} name="Cinder-01"><group ref={sideView} name="Detail orientation"><group position={pivot}>
      <primitive object={figure.body}/>
      <group ref={stockScroll} name="Scroll stock"><primitive object={figure.stock}/></group>
      <group ref={forebodyScroll} name="Scroll forebody"><primitive object={figure.forebody}/></group>
      <group ref={crownScroll} name="Scroll crown"><group ref={crownEntry}><group ref={crownInspect}><primitive object={figure.upper}/></group></group></group>
      <group ref={cradleScroll} name="Scroll cradle"><group ref={cradleEntry}><group ref={cradleInspect}><primitive object={figure.lower}/></group></group></group>
      <group name="Scroll core" ref={coreScroll}><group ref={coreEntry}>
        <group name="Core reveal" ref={coreMount}><FloatingCore paused={paused} rig={rig}/><group ref={anchor} position={[.08,.12,.15]}/></group>
      </group></group>
    </group></group></group></group></group></group></group></group></group></group></group>
  </>;
}
export default function HeroScene({orbiting,entering,entrancePose,selectedPart,onPartSelect,paused,inspecting,partInspecting=false,reset,onInspect,onReady,onUnavailable,hidden}:SceneProps){
  const stage=useRef<HTMLDivElement>(null),pin=useRef<HTMLButtonElement>(null);
  const input=useRef<Input>({yaw:0,pitch:0,px:0,py:0,dragging:false}),gesture=useRef<{id:number;x:number;y:number;yaw:number;pitch:number;travel:number;core:boolean}|null>(null);
  const picker=useRef<Pick>(()=>null),tip=useRef<HTMLSpanElement>(null);
  const [hoverPart,setHoverPart]=useState<string|null>(null);
  const redraw=useRef<()=>void>(()=>{});
  const gunView=useRef(defaultGunView());
  const redrawGun=useCallback(()=>redraw.current(),[]);
  const resetGun=useCallback(()=>{gunView.current=defaultGunView();redrawGun();},[redrawGun]);
  useLayoutEffect(()=>{redraw.current();},[entering]);
  const rig=useRef<Signal>({open:paused?0:1,inspect:0,focus:0,light:0,story:createScrollPose()});
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[visible,setVisible]=useState(true);
  const loaded=useCallback(()=>{setReady(true);onReady();},[onReady]);
  const lost=useCallback(()=>{setFailed(true);onUnavailable();onReady();},[onReady,onUnavailable]);
  useLayoutEffect(()=>{input.current.yaw=0;input.current.pitch=0;resetGun();},[reset,resetGun]);
  useEffect(()=>{
    const io=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));if(stage.current)io.observe(stage.current);return ()=>io.disconnect();
  },[]);
  useLayoutEffect(()=>{
    const tween=gsap.to(rig.current,{inspect:inspecting||(!orbiting&&findPart(selectedPart??'')?.assembly==='Core chamber')?1:0,focus:inspecting||(!orbiting&&partInspecting)?1:0,duration:paused?0:.65,ease:'power3.inOut',overwrite:'auto',onUpdate:()=>redraw.current()});return ()=>{tween.kill();};
  },[inspecting,orbiting,partInspecting,paused,selectedPart]);
  useLayoutEffect(()=>{
    const target=rig.current.story;
    if(!ready||failed||paused||entering){blendScrollPose(target,createScrollPose(),target,0);redraw.current();return;}
    const caption=document.querySelector<HTMLElement>('.artifact-caption .micro');
    const restingCaption=caption?.textContent??null;
    const header=document.querySelector('body > #root > header');
    const ctx=gsap.context(()=>{
      const sequence=gsap.timeline({defaults:{ease:'sine.inOut'},onUpdate:()=>{
        if(!caption)return;
        const progress=sequence.progress();
        const transforming=progress>.34&&progress<.83;
        stage.current?.toggleAttribute('data-transforming',transforming);
        const text=progress<=.02||progress>=.99?restingCaption:
          progress<.26?'Banking turn':progress<.43?'Chamber separation':
          progress<.72?'Suspended core':'Reassembly';
        if(caption.textContent!==text)caption.textContent=text;
      },scrollTrigger:{
        id:'cinder-story',trigger:'#loadout',start:()=>'top '+(header?.clientHeight??0)+'px',
        end:()=>'+='+Math.round(innerHeight*(innerWidth<=760?1.85:2.25)),pin:true,
        scrub:true,anticipatePin:1,refreshPriority:1
      }});
      buildScrollStory(sequence,target);
    });
    const refresh=requestAnimationFrame(()=>ScrollTrigger.refresh());
    return ()=>{
      cancelAnimationFrame(refresh);ctx.revert();
      stage.current?.removeAttribute('data-transforming');
      blendScrollPose(target,createScrollPose(),target,0);
      if(caption)caption.textContent=restingCaption;
    };
  },[paused,ready,failed,entering]);
  const [compact,setCompact]=useState(()=>matchMedia('(max-width:760px)').matches);
  useEffect(()=>{const media=matchMedia('(max-width:760px)');const change=()=>setCompact(media.matches);media.addEventListener('change',change);return ()=>media.removeEventListener('change',change);},[]);
  const fallback=<div className="scene-poster" role="img" aria-label="Cinder-01 with its illuminated amber core above volcanic ground"/>;
  function hoverAt(x:number,y:number){
    if(!stage.current)return;
    const bounds=stage.current.getBoundingClientRect();
    setHoverPart(picker.current(x,y,false));
    if(tip.current){
      tip.current.style.left=Math.max(0,Math.min(bounds.width-160,x-bounds.left+15))+'px';
      tip.current.style.top=Math.max(0,y-bounds.top-30)+'px';
    }
  }
  function release(){gesture.current=null;input.current.dragging=false;stage.current?.classList.remove('dragging');}
  return <div className="scene" ref={stage} data-ready={ready||failed} data-mode={failed?'poster':'live'}
    onPointerDown={e=>{if(orbiting||failed||inspecting||e.button!==0||!e.isPrimary)return;
      gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:input.current.yaw,pitch:input.current.pitch,travel:0,core:!!(e.target instanceof Element&&e.target.closest('.core-pin'))};
      e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{if(orbiting)return;const p=gesture.current;const rect=e.currentTarget.getBoundingClientRect();
      input.current.px=2*(e.clientX-rect.left)/rect.width-1;input.current.py=2*(e.clientY-rect.top)/rect.height-1;
      if(!p&&!inspecting&&!failed&&e.pointerType!=='touch')hoverAt(e.clientX,e.clientY);
      if(!p||p.id!==e.pointerId)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.travel=Math.max(p.travel,Math.hypot(dx,dy));
      if(p.travel>6){setHoverPart(null);input.current.dragging=true;stage.current?.classList.add('dragging');redraw.current();input.current.yaw=T.MathUtils.clamp(p.yaw+dx*.008,-1.45,1.45);input.current.pitch=T.MathUtils.clamp(p.pitch+dy*.005,-.72,.75);}}}
    onPointerLeave={()=>{setHoverPart(null);input.current.px=0;input.current.py=0;}}
    onPointerUp={e=>{if(orbiting)return;const p=gesture.current;
      if(p&&p.travel<6){
        if(p.core&&!partInspecting){pin.current?.focus({preventScroll:true});onInspect();}
        else{const id=picker.current(e.clientX,e.clientY,e.pointerType==='touch');if(id){stage.current?.focus({preventScroll:true});onPartSelect(id);}}
      }
      release();}} onLostPointerCapture={release} onPointerCancel={release}
    onKeyDown={e=>{if(orbiting||inspecting||failed||e.target!==e.currentTarget)return;
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','Enter',' '].includes(e.key))return;
      e.preventDefault();redraw.current();if(e.key==='Enter'||e.key===' ')onInspect();if(e.key==='Home'){input.current.yaw=0;input.current.pitch=0;}
      if(e.key==='ArrowRight'||e.key==='ArrowLeft')input.current.yaw=T.MathUtils.clamp(input.current.yaw+(e.key==='ArrowRight'?.20:-.20),-1.45,1.45);
      if(e.key==='ArrowUp'||e.key==='ArrowDown')input.current.pitch=T.MathUtils.clamp(input.current.pitch+(e.key==='ArrowUp'?-.15:.15),-.72,.75);}}
    tabIndex={orbiting||failed||inspecting?-1:0} role="group" aria-label="Cinder-01 collectible. Arrow keys rotate, Home resets, Enter inspects.">
    {failed?fallback:<RenderBoundary fallback={fallback} onFailure={lost}><Canvas frameloop={visible&&!hidden?(paused?'demand':'always'):'never'} camera={{fov:32,near:.1,far:72}} dpr={[.8,compact?1.15:1.5]} gl={{antialias:true,alpha:true,powerPreference:'high-performance'}}>
      <World orbiting={orbiting} gunView={gunView} entering={entering} entrancePose={entrancePose} picker={picker} selectedPart={selectedPart} hoverPart={hoverPart} input={input} rig={rig} pin={pin} paused={paused} inspecting={inspecting} partInspecting={partInspecting} onReady={loaded} onLost={lost} redraw={redraw}/>
    </Canvas></RenderBoundary>}
    {!failed&&<button ref={pin} className="core-pin" aria-label="Inspect energy core" tabIndex={inspecting?-1:0} hidden={orbiting||inspecting||partInspecting||!ready}
      onClick={e=>{if(e.detail===0)onInspect();}}><span className="pin-line"/><span className="pin-tag">Energy core <b>+</b></span></button>}
    {orbiting&&!failed&&<GunGestureSurface view={gunView} onChange={redrawGun} onReset={resetGun}
      onHover={hoverAt} onLeave={()=>setHoverPart(null)}
      onSelect={(x,y,touch)=>{const id=picker.current(x,y,touch);if(id)onPartSelect(id);}}/>}
    <span ref={tip} className="part-tip" hidden={!hoverPart||inspecting||input.current.dragging} aria-hidden="true">{findPart(hoverPart??'')?.label}</span>
    {!ready&&!failed&&<span className="loading" role="status">Preparing collectible…</span>}
  </div>;
}

