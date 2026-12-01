import gsap from 'gsap';
import {Box3, Group, Vector3} from 'three';

const seated = {x:0,y:0,z:0,pitch:0,yaw:0,roll:0};
type AssemblyPose = typeof seated;

export function createScrollPose(){
  return {
    pitch:0,yaw:0,roll:0,
    camera:0,live:1,
    crown:{...seated},cradle:{...seated},
    forebody:{...seated},stock:{...seated},core:{...seated},
  };
}

export type ScrollPose=ReturnType<typeof createScrollPose>;
const assemblyKeys=['crown','cradle','forebody','stock','core'] as const;
const axes=['x','y','z','pitch','yaw','roll'] as const;
const shotKeys=['pitch','yaw','roll','camera','live'] as const;

export function blendScrollPose(output:ScrollPose,from:ScrollPose,to:ScrollPose,weight:number){
  if(weight===0||weight===1){
    const source=weight===0?from:to;
    for(const key of shotKeys)output[key]=source[key];
    for(const assembly of assemblyKeys)Object.assign(output[assembly],source[assembly]);
    return;
  }
  for(const key of shotKeys)output[key]=from[key]+(to[key]-from[key])*weight;
  for(const assembly of assemblyKeys){
    for(const axis of axes)output[assembly][axis]=from[assembly][axis]+(to[assembly][axis]-from[assembly][axis])*weight;
  }
}

export function createAssemblyPivot(group:Group){
  const center=new Box3().setFromObject(group).getCenter(new Vector3());
  const rotatedCenter=new Vector3();
  // Keep mesh coordinates shared with the parts index. Compensate for rotation
  // around each assembly's own center in its scroll-only wrapper.
  return (wrapper:Group,pose:AssemblyPose)=>{
    wrapper.rotation.set(pose.pitch,pose.yaw,pose.roll);
    rotatedCenter.copy(center).applyQuaternion(wrapper.quaternion);
    wrapper.position.set(pose.x,pose.y,pose.z).add(center).sub(rotatedCenter);
  };
}

export function buildScrollStory(timeline:gsap.core.Timeline,pose:ScrollPose){
  timeline
    .addLabel('bank',0)
    .to(pose,{yaw:.65,pitch:-.22,roll:-.41,camera:.16,live:.12,duration:.24},'bank')
    .addLabel('chamber',.26)
    .to(pose,{yaw:1.04,pitch:-.31,roll:-.52,camera:.53,live:0,duration:.30},'chamber')
    .to(pose.crown,{x:-.16,y:.65,z:.24,pitch:.15,yaw:-.12,roll:.22,duration:.24},.27)
    .to(pose.cradle,{x:.17,y:-.59,z:.24,pitch:-.13,yaw:.12,roll:-.18,duration:.23},.30)
    .to(pose.stock,{x:-.45,y:.12,z:-.30,pitch:.09,yaw:-.19,roll:.15,duration:.23},.33)
    .to(pose.forebody,{x:.56,y:.20,z:-.30,pitch:-.15,yaw:.22,roll:.14,duration:.24},.32)
    .addLabel('core',.40)
    .to(pose.core,{x:-.20,y:.19,z:1.08,duration:.19,ease:'power2.inOut'},'core')
    .addLabel('hold',.59)
    .addLabel('reassemble',.72)
    .to(pose.core,{...seated,duration:.12,ease:'sine.inOut'},.72)
    .to(pose.stock,{...seated,duration:.16},.75)
    .to(pose.cradle,{...seated,duration:.15},.78)
    .to(pose.forebody,{...seated,duration:.17},.81)
    .to(pose.crown,{...seated,duration:.15},.835)
    .to(pose,{yaw:1.13,pitch:-.07,roll:-.08,camera:.19,duration:.27},.725)
    .to(pose,{live:.38,duration:.13},.87)
    .addLabel('settled',1);
}
