import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {createFlakeAtlas} from './flakeDesign';
import {renderedGroundHeight} from './Environment';

const vertex=`
attribute float seed;
attribute float ground;
attribute vec3 timing;
uniform float time;
uniform float density;
varying float variation;
varying float spin;
varying float opacity;
varying float emission;
void main(){
  float t=mod(time+timing.y,timing.x)/timing.x;
  float phase=seed*31.;
  vec3 p=position;
  p.x+=(sin(phase+t*5.)-sin(phase+5.))*.19+(t-1.)*(4.4+seed*4.1);
  p.z+=(cos(phase+t*3.)-cos(phase+3.))*.15;
  // Fade above the sampled terrain. Slots wrap once the sprite is invisible.
  float altitude=mix(position.y-ground,.10,t);
  p.y=ground+altitude;
  float cooling=smoothstep(.22,mix(1.9,2.65,seed),altitude);
  opacity=smoothstep(0.,.08,t)*cooling;
  emission=cooling*(.98+.10*sin(phase+time*1.27));
  variation=seed;
  spin=phase+time*(.58+seed*.8);
  if(opacity<.001){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;}
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(timing.z*density/max(2.,-mv.z),2.,145.);
}`;

const flake=`
uniform sampler2D flakeAtlas;
varying float variation;
varying float spin;
varying float opacity;
varying float emission;
void main(){
  vec2 p=gl_PointCoord-.5;
  vec2 q=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p;
  q.x/=mix(.64,1.,.5+.5*cos(spin*.59));
  float shape=floor(variation*3.);
  vec4 crystal=texture2D(flakeAtlas,vec2((shape+.5+q.x)/3.,.5-q.y));
  float tile=(1.-step(.49,abs(q.x)))*(1.-step(.49,abs(q.y)));
  float halo=.07*exp(-dot(p,p)*18.)*(1.-smoothstep(.38,.49,length(p)))*emission;
  vec3 molten=mix(vec3(.71,.21,.05),pow(crystal.rgb,vec3(.4545)),tile*crystal.a);
  gl_FragColor=vec4(molten*(.17+emission),min(1.,opacity*(tile*crystal.a+halo)));
}`;

function makePool(compact:boolean){
  const count=compact?104:214;
  const positions=new Float32Array(count*3),seeds=new Float32Array(count);
  const grounds=new Float32Array(count),timing=new Float32Array(count*3);
  let sequence=8874;
  function random(){sequence=(Math.imul(sequence,1664525)+1013904223)>>>0;return sequence/4294967296;}
  for(let i=0;i<count;i++){
    const depth=(i+random())/count;
    const z=-9.5+depth*13.3;
    const span=compact?7.4:13.4;
    const x=(random()-.5)*span*(1.8-.78*depth)+(compact?1.1:3.8);
    positions.set([x,6.1+random()*3.5,z],i*3);
    grounds[i]=renderedGroundHeight(positions[i*3],positions[i*3+2],compact);
    seeds[i]=random();
    timing.set([9+random()*7,random()*32,.105+random()*.14+depth*.11+(depth>.86&&random()>.72?.13:0)],i*3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('seed',new T.BufferAttribute(seeds,1));
  geometry.setAttribute('ground',new T.BufferAttribute(grounds,1));
  geometry.setAttribute('timing',new T.BufferAttribute(timing,3));
  return geometry;
}

export function EmberField({paused,compact}:{paused:boolean;compact:boolean}){
  const atlas=useMemo(()=>{const tex=new T.CanvasTexture(createFlakeAtlas());tex.colorSpace=T.SRGBColorSpace;return tex;},[]);
  const geometry=useMemo(()=>makePool(compact),[compact]);
  useEffect(()=>()=>atlas.dispose(),[atlas]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  const uniforms=useMemo(()=>({time:{value:0},density:{value:1},flakeAtlas:{value:atlas}}),[atlas]);
  const elapsed=useRef(0),material=useRef<T.ShaderMaterial>(null!);
  useFrame(({gl,size,camera},dt)=>{
    if(!paused)elapsed.current+=Math.min(dt,.08);
    material.current.uniforms.time.value=elapsed.current;
    material.current.uniforms.density.value=size.height*.5*gl.getPixelRatio()*camera.projectionMatrix.elements[5];
  });
  return <points name="Lava snowfall" geometry={geometry} frustumCulled={false} renderOrder={3}>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertex} fragmentShader={flake}
      transparent depthWrite={false} toneMapped={false}/>
  </points>;
}
