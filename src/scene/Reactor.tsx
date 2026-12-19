import {useEffect,useMemo,type RefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {lensVertex,lensFragment,turbulence} from './singularity';
import {disposeModel} from './model';

const tau=Math.PI*2;
const ramp=T.MathUtils.smoothstep;
type Drive={handoff:number;inspect:number;aperture:number};
type Cursor={x:number;y:number};

// Turn a chamfered section around the bore, in chamber-local XY.
function race(r:number,w:number,h:number,arc=tau){
  const points=[[r-w,-h*.6],[r-w*.7,-h],[r+w*.7,-h],[r+w,-h*.6],
    [r+w,h*.6],[r+w*.7,h],[r-w*.7,h],[r-w,h*.6],[r-w,-h*.6]];
  return new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),Math.ceil(128*arc/tau),0,arc).rotateX(Math.PI/2);
}

function batch(parts:T.BufferGeometry[]){
  const merged=mergeGeometries(parts)!;
  parts.forEach(part=>part.dispose());
  return merged;
}

function buildReactor(finish:T.Texture,compact:boolean){
  const root=new T.Group();
  const field=turbulence();
  const metal=new T.MeshStandardMaterial({color:0x535e65,metalness:.89,roughness:.58,
    roughnessMap:finish,bumpMap:finish,bumpScale:.00065,side:T.DoubleSide});
  metal.onBeforeCompile=shader=>{
    shader.uniforms.patina={value:field};
    shader.fragmentShader='uniform sampler2D patina;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=vBumpMapUv;
      float oxide=texture2D(patina,st*vec2(1.8,.6)).r;
      float scratch=texture2D(bumpMap,st*vec2(1.,2.7)).r;
      diffuseColor.rgb*=mix(vec3(.21,.26,.31),vec3(1.28,1.25,1.22),scratch);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.82,.41,.23),smoothstep(.45,.69,oxide));
      diffuseColor.rgb+=vec3(.14)*smoothstep(.80,.91,scratch);
    `);
  };
  metal.customProgramCacheKey=()=>'reactor-oxide';
  const brass=new T.MeshStandardMaterial({color:0x9c5531,metalness:.86,roughness:.39,roughnessMap:finish});
  const dark=new T.MeshStandardMaterial({color:0x212329,metalness:.75,roughness:.48});
  const hot=new T.MeshBasicMaterial({color:0xffa44c,toneMapped:false});
  function mesh(parent:T.Group,geometry:T.BufferGeometry,material:T.Material){
    const part=new T.Mesh(geometry,material);
    parent.add(part);
    return part;
  }
  const rings=[.413,.369,.321].map((r,i)=>{
    const g=new T.Group();
    g.name='Gimbal '+(i+1);
    root.add(g);
    const plates:T.BufferGeometry[]=[race(r,.014,.022)];
    const traces:T.BufferGeometry[]=[];
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      plates.push(race(r,.012,.004,.432).translate(0,0,.024).rotateZ(a));
      traces.push(race(r-.009,.0028,.0015,j%3===0?.37:.085).translate(0,0,.029).rotateZ(a));
      for(let k=0;k<4;k++){
        plates.push(new T.BoxGeometry(k===0?.017:.009,.003,.003).translate(r+.004,0,.029).rotateZ(a+.025+k*.027));
      }
    }
    mesh(g,batch(plates),metal);
    mesh(g,race(r-.015,.002,.021),brass);
    mesh(g,batch(traces),hot);
    return g;
  });

  const collar=new T.Group();
  root.add(collar);
  mesh(collar,race(.384,.094,.018).translate(0,0,-.128),dark);
  mesh(collar,race(.445,.009,.018).translate(0,0,-.106),metal);
  mesh(collar,race(.314,.004,.006).translate(0,0,-.108),hot);
  // Spiralled, bevelled leaves slide along offset radial guides.
  const shape=new T.Shape();
  shape.moveTo(.138,-.056);
  shape.quadraticCurveTo(.212,-.05,.293,.032);
  shape.lineTo(.264,.145);
  shape.lineTo(.205,.214);
  shape.quadraticCurveTo(.19,.092,.135,.049);
  shape.closePath();
  function repeat(geometry:T.BufferGeometry,material:T.Material,count:number){
    const parts=new T.InstancedMesh(geometry,material,count);
    parts.frustumCulled=false;
    parts.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(parts);
    return parts;
  }
  const leaves=repeat(new T.ExtrudeGeometry(shape,{depth:.009,bevelThickness:.003,bevelSize:.004,bevelSegments:2}),metal,9);
  const seams=repeat(new T.BoxGeometry(.115,.009,.004).rotateZ(.54).translate(.213,-.012,.011),dark,9);
  const pins=repeat(new T.CylinderGeometry(.012,.012,.007,6).rotateX(Math.PI/2).translate(.257,.081,.014),brass,9);
  const latches=repeat(new T.BoxGeometry(.086,.063,.057),dark,6);
  const catches=repeat(new T.BoxGeometry(.062,.044,.015).translate(.004,0,.031),metal,6);
  const latchLight=repeat(new T.BoxGeometry(.007,.034,.004).translate(-.01,0,.04),hot,6);
  const debris=repeat(new T.IcosahedronGeometry(1,0),brass,compact?24:48);
  const tracer=repeat(new T.OctahedronGeometry(1),hot,compact?44:96);
  const temp=new T.Object3D();
  const lamp=new T.PointLight(0xff7924,1,2,2);
  root.add(lamp);
  const uniforms={time:{value:0},cloud:{value:field},radius:{value:.32},pull:{value:0},
    travel:{value:0},pulse:{value:1},opening:{value:0}};
  const lens=mesh(root,new T.PlaneGeometry(.48,.48),
    new T.ShaderMaterial({vertexShader:lensVertex,fragmentShader:lensFragment,uniforms,
      transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true}));
  // Keep the raycast proxy inside the chamber. Shader coordinates span [-1,1].
  lens.frustumCulled=false;
  lens.renderOrder=2;

  const wire=new T.BufferGeometry();
  const vertices=new T.BufferAttribute(new Float32Array(3*34*3),3);
  wire.setAttribute('position',vertices);
  const arcs=new T.LineSegments(wire,new T.LineBasicMaterial({color:0xffc981,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false}));
  arcs.frustumCulled=false;
  arcs.renderOrder=3;
  root.add(arcs);
  let age=0, mx=0, my=0;
  function advance(dt:number,paused:boolean,drive:Drive,cursor:Cursor){
    const p=drive.handoff;
    const release=ramp(p,.20,.285), open=Math.max(ramp(p,.26,.407),drive.inspect);
    const pull=ramp(p,.395,.60);
    const travel=ramp(p,.475,.98);
    const spin=16*Math.pow(ramp(p,.16,.625),2);
    const delta=paused?0:Math.min(.06,dt);
    age+=delta;
    const follow=paused?1:1-Math.exp(-delta*6);
    mx+=((paused?0:cursor.x)-mx)*follow;
    my+=((paused?0:cursor.y)-my)*follow;
    const pulse=Math.sin(age*2.7)*.072+Math.sin(age*5.2)*.024;
    root.getWorldScale(temp.scale);
    const scale=temp.scale.x;
    lamp.intensity=(1.08+open*.35+pull*.48+pulse*2.4)*scale*scale;
    lamp.distance=1.72*scale;
    lamp.position.z=.16+.12*open;
    uniforms.time.value=age;
    uniforms.pull.value=pull;
    uniforms.pulse.value=1.04+pulse+.15*open;
    uniforms.radius.value=.31+open*.105+pull*.69;
    uniforms.travel.value=travel;
    uniforms.opening.value=drive.aperture;

    const exterior=p<.62;
    for(const child of root.children)child.visible=exterior||child===lamp||child===lens;
    if(!exterior)return;
    collar.scale.setScalar(1+pull*.96);
    rings.forEach((ring,i)=>{
      const phase=(i===1?-1:1)*(age*(.24+i*.115)+spin*(.68+i*.22))+i*2.2;
      const tilt=(.33+.09*i+.62*open)*(1-pull*.86);
      ring.rotation.set(tilt*Math.cos(phase)+my*.08,tilt*Math.sin(phase)+mx*.12,phase*1.35,'YXZ');
      ring.scale.setScalar(1+pull*(.92-i*.09));
    });
    temp.scale.setScalar(1);
    for(let j=0;j<9;j++){
      const a=tau*j/9+.32*open;
      const d=.156*open+.30*pull;
      temp.position.set(d*Math.cos(a),d*Math.sin(a),.112+.003*j-.10*open);
      temp.rotation.set(.048,-open*.32,a-.45*open,'ZYX');
      temp.updateMatrix();
      for(const part of [leaves,seams,pins])part.setMatrixAt(j,temp.matrix);
    }
    for(let j=0;j<6;j++){
      const a=tau*j/6,d=.467+.094*release;
      temp.position.set(Math.cos(a)*d,Math.sin(a)*d,.421-.58*ramp(p,.245,.435)+release*.033);
      temp.rotation.set(0,release*.58,a,'ZYX');
      temp.updateMatrix();
      for(const part of [latches,catches,latchLight])part.setMatrixAt(j,temp.matrix);
    }
    for(const part of [debris,tracer]){
      const spark=part===tracer;
      for(let i=0;i<part.count;i++){
        const seed=(i*.6180339)%1;
        const a=seed*tau+age*(.5+.62*seed)+spin*.43+pull*(1+seed);
        const d=(.17+.13*Math.abs(Math.sin(i*78.67))+(spark?.44*open*seed:0))*(1-.96*pull);
        const s=(spark?.0022:.014)*(.29+seed)*(1-pull);
        temp.position.set(Math.cos(a)*d,Math.sin(a)*d,.035+.086*Math.sin(i*13+a));
        temp.rotation.set(a*.31,i,a);
        temp.scale.set(s,s*(spark?3+pull*6:1.67),s*.61);
        temp.updateMatrix();part.setMatrixAt(i,temp.matrix);
      }
    }
    for(const part of [leaves,seams,pins,latches,catches,latchLight,debris,tracer])part.instanceMatrix.needsUpdate=true;
    arcs.material.opacity=(.17+.64*open)*(1-pull)*Math.pow(.5+.5*Math.cos(age*9+spin),4);
    for(let i=0;i<3;i++)for(let j=0;j<34;j++){
      const k=Math.floor((j+1)/2), t=k/17;
      const a=i*tau/3+age*.43+spin*.23+.56*t+.074*Math.sin(38*k+Math.floor(age*16)*7+i);
      const d=.147+.168*t;
      vertices.setXYZ(i*34+j,d*Math.cos(a),d*Math.sin(a),.155+.02*Math.cos(k));
    }
    vertices.needsUpdate=true;
  }
  return {root,advance,dispose(){
    disposeModel(root);
    for(const part of root.children)if(part instanceof T.InstancedMesh)part.dispose();
    wire.dispose();arcs.material.dispose();field.dispose();
  }};
}

export function Reactor({paused,compact,rig,pointer,finish}:{paused:boolean;compact:boolean;rig:RefObject<Drive>;pointer:RefObject<Cursor>;finish:T.Texture}){
  const reactor=useMemo(()=>buildReactor(finish,compact),[finish,compact]);
  useEffect(()=>()=>reactor.dispose(),[reactor]);
  useFrame((_,dt)=>reactor.advance(dt,paused,rig.current,pointer.current));
  return <primitive object={reactor.root} position={[.08,.12,0]} />;
}
