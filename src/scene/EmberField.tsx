import {useEffect,useMemo,useRef,type RefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {createFlakeAtlas} from './flakeDesign';
import {renderedGroundHeight} from './Environment';

const vertex=`
attribute float seed;
attribute float ground;
attribute vec3 timing;
attribute vec3 depthCue; // x: layer (0=far, 1=mid, 2=fore), y: softness (0=crisp..1=bokeh), z: energy scale
uniform float time;
uniform float pull;
uniform float density;
uniform vec2 coreNdc;
uniform float aspect;
uniform float compactMode;
varying float variation;
varying float spin;
varying float opacity;
varying float emission;
varying float vLayer;
varying float vSoftness;
void main(){
  float t=mod(time+timing.y,timing.x)/timing.x;
  float phase=seed*31.;
  vec3 p=position;
  float driftScale=mix(.78,1.12,clamp(depthCue.x*.5,0.,1.));
  p.x+=(sin(phase+t*5.)-sin(phase+5.))*.18+(t-1.)*(4.3+seed*3.9)*driftScale;
  p.z+=(cos(phase+t*3.)-cos(phase+3.))*.14;

  // Fade smoothly toward the terrain and recycle invisibly at the bottom of the cycle.
  float altitude=mix(position.y-ground,.10,t);
  p.y=ground+altitude;
  float cooling=smoothstep(.24,mix(1.9,2.68,seed),altitude);
  float lifeFade=smoothstep(0.,.09,t)*cooling;

  vec4 mv=modelViewMatrix*vec4(p,1.);
  vec4 clip=projectionMatrix*mv;
  vec2 ndc=clip.xy/max(.001,clip.w);

  // Quiet zones keep bright midground/foreground flakes from competing with core, text, and controls.
  float layer=depthCue.x;
  float fgWeight=smoothstep(.4,1.6,layer);
  float coreDist=length((ndc-coreNdc)*vec2(aspect,1.));
  float coreQuiet=mix(1.,smoothstep(.05,.36,coreDist),fgWeight*(layer>1.5?.88:.58));

  float textQuiet=1.;
  if(compactMode<.5){
    float leftZone=1.-smoothstep(-.75,-.02,ndc.x);
    float midY=1.-smoothstep(.35,.82,abs(ndc.y+.04));
    textQuiet=mix(1.,.24,leftZone*midY*smoothstep(.2,1.5,layer));
  }else{
    float topZone=smoothstep(.08,.56,ndc.y);
    textQuiet=mix(1.,.22,topZone*smoothstep(.2,1.5,layer));
  }

  float footZone=1.-smoothstep(-.98,-.68,ndc.y);
  float badgeZone=(1.-smoothstep(.45,.95,1.-ndc.x))*smoothstep(.58,.92,ndc.y);
  float uiQuiet=mix(1.,.38,max(footZone,badgeZone)*smoothstep(.3,1.6,layer));

  float quiet=coreQuiet*textQuiet*uiQuiet;
  float layerAlpha=layer<.5?(.30+.18*seed):layer<1.5?(.68+.24*seed):(.42+.28*seed);
  opacity=lifeFade*layerAlpha*quiet;
  emission=cooling*depthCue.z*mix(.52,1.,quiet)*(.95+.08*sin(phase+time*1.27));
  variation=seed;
  vLayer=layer;
  vSoftness=depthCue.y;
  spin=phase+time*(.52+seed*.74);

  if(opacity<.002){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;}
  vec2 delta=(ndc-coreNdc)*vec2(aspect,1.);
  float angle=pull*(.6+seed*2.);
  delta=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*delta;
  clip.xy=(coreNdc+delta*(1.-pull)/vec2(aspect,1.))*clip.w;
  opacity*=1.-pull;
  gl_Position=clip;
  gl_PointSize=clamp(timing.z*density/max(2.,-mv.z),1.8,155.);
}`;

const flake=`
uniform sampler2D flakeAtlas;
varying float variation;
varying float spin;
varying float opacity;
varying float emission;
varying float vLayer;
varying float vSoftness;
void main(){
  vec2 p=gl_PointCoord-.5;
  vec2 q=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p;
  q.x/=mix(.66,1.,.5+.5*cos(spin*.59));
  float shape=floor(variation*3.);
  float tile=(1.-step(.49,abs(q.x)))*(1.-step(.49,abs(q.y)));
  float u=(shape+.5+q.x)/3.;

  // Atlas rows: top=0 (row0 crisp), middle=1 (row1 atmospheric soft), bottom=2 (row2 bokeh).
  // CanvasTexture flipY=true puts row0 at v in [2/3, 1], row1 at [1/3, 2/3], row2 at [0, 1/3].
  float rowLow=floor(clamp(vSoftness*2.,0.,1.999));
  float rowBlend=clamp(vSoftness*2.-rowLow,0.,1.);
  float v0=((2.-rowLow)+(.5-q.y))/3.;
  float v1=((1.-rowLow)+(.5-q.y))/3.;
  vec4 c0=texture2D(flakeAtlas,vec2(u,v0));
  vec4 c1=texture2D(flakeAtlas,vec2(u,v1));
  vec4 crystal=mix(c0,c1,rowBlend);

  float haloStrength=vLayer<.5?.03:vLayer<1.5?.055:.09;
  float halo=haloStrength*exp(-dot(p,p)*14.)*(1.-smoothstep(.34,.49,length(p)))*emission;
  vec3 hazeColor=vec3(.31,.26,.22);
  vec3 molten=mix(vec3(.70,.22,.05),pow(crystal.rgb,vec3(.4545)),tile*crystal.a);
  // Distant flakes blend gently toward atmospheric volcanic haze; midground stays vivid yet controlled.
  float atmosphereMix=vLayer<.5?.36:vLayer<1.5?.06:.08;
  vec3 finalColor=mix(molten*(.22+emission),hazeColor,atmosphereMix);
  gl_FragColor=vec4(finalColor,min(1.,opacity*(tile*crystal.a+halo)));
}`;

function makePool(compact:boolean){
  const farCount=compact?52:96;
  const midCount=compact?44:84;
  const foreCount=compact?16:30;
  const count=farCount+midCount+foreCount;

  const positions=new Float32Array(count*3),seeds=new Float32Array(count);
  const grounds=new Float32Array(count),timing=new Float32Array(count*3);
  const depthCue=new Float32Array(count*3);
  let sequence=8874;
  function random(){sequence=(Math.imul(sequence,1664525)+1013904223)>>>0;return sequence/4294967296;}

  let idx=0;
  function emit(layer:0|1|2,z:number,size:number,softness:number,energy:number,duration:number){
    const span=compact?7.4:13.8;
    const depthNorm=(z+11.5)/15.7;
    const x=(random()-.5)*span*(1.85-.72*depthNorm)+(compact?1.05:3.75);
    const y=6.0+random()*3.6;
    positions.set([x,y,z],idx*3);
    grounds[idx]=renderedGroundHeight(x,z,compact);
    seeds[idx]=random();
    timing.set([duration,random()*32,size],idx*3);
    depthCue.set([layer,softness,energy],idx*3);
    idx++;
  }

  for(let i=0;i<farCount;i++){
    const z=-11.5+((i+random())/farCount)*7.3;
    emit(0,z,.072+random()*.046,.45+random()*.30,.42+random()*.24,12+random()*7);
  }
  for(let i=0;i<midCount;i++){
    const z=-3.8+((i+random())/midCount)*5.1;
    emit(1,z,.122+random()*.078,random()*.14,.72+random()*.33,9.5+random()*6.5);
  }
  for(let i=0;i<foreCount;i++){
    const z=1.8+((i+random())/foreCount)*2.4;
    const softFocus=random()>.42?.66+random()*.34:.15+random()*.20;
    const size=softFocus>.5?.21+random()*.14:.15+random()*.09;
    emit(2,z,size,softFocus,.62+random()*.34,8.5+random()*5.5);
  }

  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('seed',new T.BufferAttribute(seeds,1));
  geometry.setAttribute('ground',new T.BufferAttribute(grounds,1));
  geometry.setAttribute('timing',new T.BufferAttribute(timing,3));
  geometry.setAttribute('depthCue',new T.BufferAttribute(depthCue,3));
  return geometry;
}

export function EmberField({paused,compact,coreNdc,rig}:{rig:RefObject<{handoff:number}>;paused:boolean;compact:boolean;coreNdc:RefObject<T.Vector2>}){
  const atlas=useMemo(()=>{const tex=new T.CanvasTexture(createFlakeAtlas());tex.colorSpace=T.SRGBColorSpace;return tex;},[]);
  const geometry=useMemo(()=>makePool(compact),[compact]);
  useEffect(()=>()=>atlas.dispose(),[atlas]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  const uniforms=useMemo(()=>({
    time:{value:0},pull:{value:0},density:{value:1},flakeAtlas:{value:atlas},
    coreNdc:{value:new T.Vector2(.2,0)},aspect:{value:1},compactMode:{value:0},
  }),[atlas]);
  const elapsed=useRef(0),material=useRef<T.ShaderMaterial>(null!);
  useFrame(({gl,size,camera},dt)=>{
    if(!paused)elapsed.current+=Math.min(dt,.08);
    const u=material.current.uniforms;
    u.time.value=elapsed.current;
    u.pull.value=T.MathUtils.smoothstep(rig.current.handoff,.38,.56);
    u.density.value=size.height*.5*gl.getPixelRatio()*camera.projectionMatrix.elements[5];
    u.coreNdc.value.copy(coreNdc.current);
    u.aspect.value=size.width/Math.max(1,size.height);
    u.compactMode.value=compact?1:0;
  });
  return <points name="Lava snowfall" geometry={geometry} frustumCulled={false} renderOrder={3}>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertex} fragmentShader={flake}
      transparent depthWrite={false} toneMapped={false}/>
  </points>;
}
