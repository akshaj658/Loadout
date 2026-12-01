import {Box3,Group,PerspectiveCamera,Vector3} from 'three';
import {floorY} from './Environment';

// Upper envelope of ridge() over the footprint. Expand for a stone's radius
// and one terrain cell so interpolation at a footprint edge is covered too.
export function groundCeiling(minZ:number){
  const stoneRadius=.163*1.8;
  const backEdge=minZ-stoneRadius-.55;
  const mound=2.45*Math.min(1,Math.max(0,-backEdge-3)*.13);
  return floorY+mound+.055/2+.21/2+stoneRadius;
}

export function createClearanceSolver(){
  const bounds=new Box3(),corner=new Vector3();
  return (lift:Group,camera:PerspectiveCamera,bob:number)=>{
    lift.position.y=0;
    lift.updateWorldMatrix(true,true);
    bounds.setFromObject(lift);
    // Bob is a world-space translation outside the rotating model.
    lift.position.y=Math.max(0,groundCeiling(bounds.min.z)+.38+bob-bounds.min.y);
    lift.updateMatrixWorld(true);
    bounds.min.y+=lift.position.y;
    bounds.max.y+=lift.position.y;

    // Retreat along the authored viewing axis until all eight world AABB
    // corners fit the inset perspective frustum, including their depth.
    const tanY=Math.tan(camera.fov*Math.PI/360)/camera.zoom;
    let retreat=0;
    for(let i=0;i<8;i++){
      corner.set(i&1?bounds.max.x:bounds.min.x,i&2?bounds.max.y:bounds.min.y,i&4?bounds.max.z:bounds.min.z);
      corner.applyMatrix4(camera.matrixWorldInverse);
      retreat=Math.max(retreat,corner.z+Math.abs(corner.x)/(tanY*camera.aspect*.94),corner.z+Math.abs(corner.y)/(tanY*.86));
    }
    camera.translateZ(retreat);
    camera.updateMatrixWorld();
  };
}
