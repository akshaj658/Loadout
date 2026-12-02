import {Box3, Euler, Group, Quaternion, Vector3} from 'three';
import type {GunView} from './GunGestureSurface';
import {blendScrollPose,copyScrollPose,createScrollPose,type AssemblyPose,type ScrollPose} from './scrollStory';

export type GunMode='story'|'orbit'|'part';

const damp=(value:number,target:number,response:number)=>value+(target-value)*response;
const smooth=(t:number)=>t*t*(3-2*t);

// The scroll playhead always advances. This controller chooses which pose to
// display and returns to the latest playhead value when ownership changes.
export function createGunMotion(){
  const pose=createScrollPose(),captured=createScrollPose(),assembled=createScrollPose();
  const userRotation=new Quaternion(),rotationFrom=new Quaternion(),neutral=new Quaternion();
  const orbitAngles=new Euler(0,0,0,'YXZ');
  let mode:GunMode='story',transition=1,distanceFrom=0,clock=0;
  const output={pose,userRotation,distance:0,idleTime:0,idleWeight:0,focus:0,chamber:0};

  return {
    update(next:GunMode,scroll:ScrollPose,view:GunView,dt:number,paused:boolean,entering:boolean,compact:boolean,openChamber:boolean){
      const delta=Math.min(dt,.075);
      if(mode!==next){
        copyScrollPose(captured,pose);
        rotationFrom.copy(userRotation);
        distanceFrom=output.distance;
        transition=0;
        if(next==='orbit'){
          Object.assign(assembled.shot,captured.shot,{opening:0,idle:0});
          orbitAngles.setFromQuaternion(userRotation);
        }
        mode=next;
      }

      transition=paused?1:Math.min(1,transition+delta/(mode==='story'?.56:.44));
      const weight=smooth(transition);
      const destination=mode==='orbit'?assembled:mode==='part'?captured:scroll;
      blendScrollPose(pose,captured,destination,weight);
      if(weight>0&&weight<1&&(captured.core.z>.67)!==(destination.core.z>.67)){
        // The carrier passes axially through the bearing before it can fan outward.
        const extended=captured.core.z>destination.core.z?captured.core:destination.core;
        const travel=smooth(Math.max(0,(pose.core.z-.67)/(extended.z-.67)));
        pose.core.x=extended.x*travel;
        pose.core.y=extended.y*travel;
        pose.core.roll=extended.roll*travel;
      }

      if(mode==='orbit'){
        const response=paused?1:1-Math.exp(-delta*15);
        orbitAngles.x=damp(orbitAngles.x,view.pitch,response);
        orbitAngles.y=damp(orbitAngles.y,view.yaw,response);
        userRotation.setFromEuler(orbitAngles);
        output.distance=damp(output.distance,(compact?1.15:1.75)+view.distance,response);
      }else{
        userRotation.slerpQuaternions(rotationFrom,neutral,weight);
        output.distance=distanceFrom*(1-weight);
      }

      const detailResponse=paused?1:1-Math.exp(-delta*12);
      output.focus=damp(output.focus,mode==='part'?1:0,detailResponse);
      output.chamber=damp(output.chamber,openChamber?1:0,detailResponse);
      if(Math.abs(output.focus-(mode==='part'?1:0))<.0001)output.focus=mode==='part'?1:0;
      if(Math.abs(output.chamber-(openChamber?1:0))<.0001)output.chamber=openChamber?1:0;

      if(mode==='story'&&!paused&&!entering)clock+=delta;
      output.idleTime=clock;
      output.idleWeight=paused||entering?0:pose.shot.idle*(mode==='part'?1-weight:1);
      return output;
    }
  };
}

// The geometry keeps its original common origin for picking. An authored
// rotation pivots around the center of the individual assembly instead.
export function createAssemblyMotion(mesh:Group|Vector3){
  const center=mesh instanceof Vector3?mesh:new Box3().setFromObject(mesh).getCenter(new Vector3());
  const rotatedCenter=new Vector3();
  const offset=new Quaternion();
  const angles=new Euler(0,0,0,'YXZ');
  let origin:Vector3|undefined,orientation:Quaternion|undefined;

  return (wrapper:Group,pose:AssemblyPose)=>{
    origin??=wrapper.position.clone();
    orientation??=wrapper.quaternion.clone();
    offset.setFromEuler(angles.set(pose.pitch,pose.yaw,pose.roll));
    wrapper.quaternion.copy(orientation).multiply(offset);
    rotatedCenter.copy(center).applyQuaternion(offset);
    wrapper.position.copy(center).sub(rotatedCenter).applyQuaternion(orientation).add(origin);
    wrapper.position.x+=pose.x;
    wrapper.position.y+=pose.y;
    wrapper.position.z+=pose.z;
  };
}
