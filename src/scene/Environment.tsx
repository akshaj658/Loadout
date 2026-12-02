import {useEffect,useMemo,useRef,type RefObject} from 'react';
import {useFrame,useThree,useLoader} from '@react-three/fiber';
import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {assetUrl} from '../assets';

export const floorY=-1.66;
export function SceneLighting({rig}:{rig:RefObject<{open:number;light:number;handoff:number}>}){
  const rim=useRef<T.DirectionalLight>(null!);
  const sweep=useRef<T.PointLight>(null!);
  useFrame(()=>{
    const {open,light,handoff}=rig.current;
    rim.current.intensity=4.0-open*2+Math.sin(handoff*Math.PI)*1.55;
    sweep.current.position.x=-1.8+6.2*(1-open);
    sweep.current.intensity=light*23;
  });
  const {gl,scene}=useThree();
  useEffect(()=>{
    const room=new RoomEnvironment(),generator=new T.PMREMGenerator(gl);
    const target=generator.fromScene(room,.028);
    scene.environment=target.texture;scene.environmentIntensity=.68;
    room.dispose();generator.dispose();
    return ()=>{scene.environment=null;target.dispose();};
  },[gl,scene]);
  return <>
    <hemisphereLight args={['#d8e1e6','#483222',1.1]}/>
    <directionalLight position={[-4,7,5]} color="#e6edf2" intensity={3.0}/>
    <directionalLight ref={rim} position={[5,3,-4]} color="#ffaf72" intensity={4.4}/>
    <directionalLight position={[2,-1,4]} color="#a5b5cc" intensity={.85}/>
    <directionalLight position={[-5,2,-6]} color="#b9cad7" intensity={.65}/>
    <pointLight ref={sweep} position={[-1.8,1.5,2.4]} color="#ffd6aa" intensity={0} distance={7.5} decay={2}/>
  </>;
}

// The floor, ridges, and scattered clinker share the same deterministic height field.
function hash(x:number,z:number){const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);}
function noise(x:number,z:number){
  const a=Math.floor(x),b=Math.floor(z);let u=x-a,v=z-b;
  u=u*u*(3-2*u);v=v*v*(3-2*v);
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(a,b),hash(a+1,b),u),T.MathUtils.lerp(hash(a,b+1),hash(a+1,b+1),u),v);
}
export function ridge(x:number,z:number){
  const dist=Math.max(0,-z-3);
  const mound=(.55+noise(x*.15,z*.21)*1.9)*Math.min(1,dist*.13);
  return floorY+mound+.055*(noise(x*4,z*4)-.5)+.21*(noise(x*.75,z*.8)-.5);
}
const terrainWidth=68,terrainDepth=48,terrainXMin=-34,terrainZMin=-39;
function gridResolution(compact:boolean){return compact?[126,88]:[230,160];}

// PlaneGeometry splits a cell from its upper-right to lower-left corner.
// Interpolate those same triangles instead of evaluating noise between vertices.
export function renderedGroundHeight(x:number,z:number,compact:boolean){
  const [columns,rows]=gridResolution(compact);
  const stepX=terrainWidth/columns,stepZ=terrainDepth/rows;
  const u=(x-terrainXMin)/stepX,v=(z-terrainZMin)/stepZ;
  const column=Math.floor(u),row=Math.floor(v);
  const dx=u-column,dz=v-row,x0=terrainXMin+column*stepX,z0=terrainZMin+row*stepZ;
  const left=ridge(x0,z0+stepZ),right=ridge(x0+stepX,z0);
  if(dx+dz<=1)return ridge(x0,z0)*(1-dx-dz)+left*dz+right*dx;
  return left*(1-dx)+right*(1-dz)+ridge(x0+stepX,z0+stepZ)*(dx+dz-1);
}

export function clinkerLayout(compact:boolean){
  return Array.from({length:compact?440:1150},(_,i)=>({
    x:(hash(i,8)-.5)*36,z:5-hash(i,7)*23,s:.013+Math.pow(hash(i,10),4)*.15
  }));
}

export function Terrain({compact,attempt=0}:{compact:boolean;attempt?:number}){
  const suffix=attempt>0?'?retry='+attempt:'';
  const [map,height]=useLoader(T.TextureLoader,[assetUrl('basalt.webp')+suffix,assetUrl('basalt-height.webp')+suffix]);
  useMemo(()=>{for(const tex of [map,height]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(24,17);tex.anisotropy=4;}map.colorSpace=T.SRGBColorSpace;},[map,height]);
  const {geometry,stones}=useMemo(()=>{
    const [columns,rows]=gridResolution(compact);
    const geometry=new T.PlaneGeometry(terrainWidth,terrainDepth,columns,rows);geometry.rotateX(-Math.PI/2);geometry.translate(0,0,-15);
    const pos=geometry.attributes.position,colors=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,ridge(x,z));
      const k=.025+.054*noise(x*1.37,z*1.37)+.017*hash(x,z);
      colors.push(k*.99,k*.90,k*.79);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
    const layout=clinkerLayout(compact);
    const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:'#37342f',roughness:1}),layout.length);
    const obj=new T.Object3D();
    for(let i=0;i<stones.count;i++){
      const {x,z,s}=layout[i];
      obj.position.set(x,ridge(x,z)-s*.13,z);obj.scale.set(s*1.8,s*.67,s);obj.rotation.set(hash(i,2),i*.57,hash(i,1)*.41);obj.updateMatrix();stones.setMatrixAt(i,obj.matrix);
    }
    return {geometry,stones};
  },[compact]);
  useEffect(()=>()=>{geometry.dispose();stones.geometry.dispose();(stones.material as T.Material).dispose();stones.dispose();},[geometry,stones]);
  return <><fog attach="fog" args={['#393937',9.4,26]}/><mesh geometry={geometry}><meshStandardMaterial vertexColors map={map} bumpMap={height} bumpScale={.052} roughness={.95}/></mesh><primitive object={stones}/><Haze/></>;
}

export function ContactShadow({x,width}:{x:number;width:number}){
  return <mesh position={[x,floorY+.092,0]} rotation={[-Math.PI/2,0,.10]} scale={[width,1.9,1]}>
    <planeGeometry/><shaderMaterial transparent depthWrite={false} vertexShader={'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'}
    fragmentShader={'varying vec2 st;void main(){float r=length((st-.5)*2.);gl_FragColor=vec4(.012,.01,.009,.64*(1.-smoothstep(.03,1.,r)));}'}/>
  </mesh>;
}

// A soft bank of soot crosses the far foothills, behind the interactive object.
function Haze(){
  return <mesh position={[.8,1.2,-8]} scale={[35,5.6,1]}>
    <planeGeometry/><shaderMaterial transparent depthWrite={false} vertexShader={'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'}
      fragmentShader={`varying vec2 st;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
      void main(){float wisps=n(st*vec2(13.,5.))*.52+n(st*vec2(37.,11.))*.29+n(st*vec2(61.,26.))*.15;
      float band=exp(-pow((st.y-.36-.17*wisps)*3.3,2.));float fade=smoothstep(0.,.17,st.y)*(1.-smoothstep(.68,1.,st.y));
      gl_FragColor=vec4(mix(vec3(.23,.24,.23),vec3(.40,.34,.28),wisps),band*fade*(.26+wisps*.60));}`}/>
  </mesh>;
}
