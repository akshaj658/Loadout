import {Box3,Group,Matrix4,Mesh,PerspectiveCamera,Vector3} from 'three';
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
  const viewFromMesh=new Matrix4();
  const meshes: Mesh[]=[];
  let meshRoot: Group | undefined;

  function fit(box:Box3, matrix:Matrix4, tanX:number, tanY:number){
    let retreat=0;
    for(let i=0;i<8;i++){
      corner.set(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z);
      corner.applyMatrix4(matrix);
      retreat=Math.max(retreat,corner.z+Math.abs(corner.x)/tanX,corner.z+Math.abs(corner.y)/tanY);
    }
    return retreat;
  }

  return (lift:Group,camera:PerspectiveCamera,bob:number,opening:number)=>{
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
    const tan=Math.tan(camera.fov*Math.PI/360)/camera.zoom;
    const tanX=tan*camera.aspect*.94,tanY=tan*.86;
    let retreat=fit(bounds,camera.matrixWorldInverse,tanX,tanY);
    if (opening>0) {
      // The assembled opening pose fits more closely using oriented mesh boxes.
      // Blend back to the world box for the existing scroll choreography.
      if (meshRoot!==lift) {
        meshRoot=lift;meshes.length=0;
        lift.traverse(object=>{if (object instanceof Mesh) meshes.push(object);});
      }
      let meshRetreat=0;
      for (const mesh of meshes) {
        const box=mesh.geometry.boundingBox;
        if (!mesh.visible||!box||box.isEmpty()) continue;
        viewFromMesh.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
        meshRetreat=Math.max(meshRetreat,fit(box,viewFromMesh,tanX,tanY));
      }
      retreat+=(meshRetreat-retreat)*opening;
    }
    camera.translateZ(retreat);
    camera.updateMatrixWorld();
  };
}
