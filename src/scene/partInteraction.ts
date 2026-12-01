import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PARTS, findPart, type PartSpec } from './parts';

type Surface = {
  mesh: T.Mesh; start: number; count: number; rest: T.BufferGeometry;
};
type Target = {
  spec: PartSpec; owner: T.Group; surfaces: Surface[]; center: T.Vector3;
  transform: T.Matrix4; descendants: Target[];
};
type Pose = { value: number; age: number };

// Keep the material batches and retain the originating triangle intervals.
// Each interval owns immutable, owner-local rest vertices. Deformation updates
// both the displayed geometry and the geometry Three raycasts against.
export function buildPartInteraction(owners: T.Group[], shapeSurface?: (geometry: T.BufferGeometry) => void) {
  const targets = new Map<string, Target>(), meshes: T.Mesh[] = [];
  const faceOwners = new Map<T.Mesh, string[]>();
  for (const owner of owners) {
    const buckets = new Map<T.Material, { id: string; rest: T.BufferGeometry }[]>();
    for (const child of [...owner.children]) {
      if (!(child instanceof T.Mesh)) continue;
      const id: string = child.userData.partId, spec = findPart(id);
      if (!spec) throw new Error('Unregistered Cinder surface ' + id);
      if (!targets.has(id)) targets.set(id, { spec, owner, surfaces: [], center: new T.Vector3(), transform: new T.Matrix4(), descendants: [] });
      child.updateMatrix();
      const rest = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      rest.applyMatrix4(child.matrix);
      shapeSurface?.(rest);
      const list = buckets.get(child.material) ?? []; list.push({ id, rest }); buckets.set(child.material, list);
      child.geometry.dispose(); owner.remove(child);
    }
    for (const [material, items] of buckets) {
      const geom = mergeGeometries(items.map(item => item.rest))!;
      const cols = new Float32Array(3 * geom.attributes.position.count).fill(1);
      geom.setAttribute('color', new T.BufferAttribute(cols, 3).setUsage(T.DynamicDrawUsage));
      if (material instanceof T.MeshStandardMaterial || material instanceof T.MeshBasicMaterial) material.vertexColors = true;
      const mesh = new T.Mesh(geom, material), ids: string[] = [];
      let start = 0;
      for (const { id, rest } of items) {
        const count = rest.attributes.position.count;
        targets.get(id)!.surfaces.push({ mesh, start, count, rest });
        for (let i = 0; i < count / 3; i++)ids.push(id);
        start += count;
      }
      faceOwners.set(mesh, ids); meshes.push(mesh); owner.add(mesh);
    }
  }
  for (const spec of PARTS) {
    if (spec.id !== 'core' && !targets.has(spec.id)) throw new Error('Missing Cinder target ' + spec.id);
  }
  for (const t of targets.values()) {
    const box = new T.Box3();
    for (const s of t.surfaces) { s.rest.computeBoundingBox(); box.union(s.rest.boundingBox!); }
    box.getCenter(t.center);
    let next: Target | undefined = t;
    while (next) { next.descendants.push(t); next = next.spec.parentId ? targets.get(next.spec.parentId) : undefined; }
  }

  const poses = new Map<Target, Pose>(), dirty = new Set<Target>(), changed = new Set<T.BufferGeometry>();
  const pos = new T.Vector3(), axis = new T.Vector3(), rotation = new T.Quaternion(), translation = new T.Vector3();
  const local = new T.Matrix4(), shift = new T.Matrix4(), unit = new T.Vector3(1, 1, 1), normal = new T.Matrix3();
  const outline = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#ffd599', transparent: true, opacity: .92, depthWrite: false }));
  outline.matrixAutoUpdate = false; outline.raycast = () => { };
  let hovered: string | null = null, selected: string | null = null, outlined: Target | undefined;
  const hits: T.Intersection[] = [], coreMeshes: T.Mesh[] = [];
  let lastCore: T.Object3D | undefined;
  function outlinePart(id: string | null) {
    if (hovered === id) return;
    hovered = id; outline.removeFromParent(); outline.geometry.dispose(); outlined = id ? targets.get(id) : undefined;
    if (!outlined) { outline.geometry = new T.BufferGeometry(); return; }
    const edges = outlined.surfaces.map(s => new T.EdgesGeometry(s.rest, 35));
    outline.geometry = mergeGeometries(edges)!; edges.forEach(edge => edge.dispose());
    outline.matrix.copy(outlined.transform); outline.matrixWorldNeedsUpdate = true; outlined.owner.add(outline);
  }
  function motionFor(t: Target, amount: number, child: Target) {
    const { kind, side, family } = t.spec;
    const direction = side || 1;
    rotation.identity(); translation.set(0, 0, 0);
    if (kind === 'fastener') {
      axis.set(0, family === 'crown-bolt' ? 1 : 0, family === 'crown-bolt' ? 0 : direction);
      rotation.setFromAxisAngle(axis, .85 * amount);
      translation.copy(axis).multiplyScalar(.092 * amount);
    } else if (kind === 'vent') {
      translation.set(0, side ? 0 : .09 * amount, side * .092 * amount);
      rotation.setFromAxisAngle(axis.set(0, 1, 0), direction * .21 * amount);
    } else if (kind === 'panel') {
      translation.set(0, (side ? .035 : .13) * amount, side * .15 * amount);
      if (child.spec.kind === 'vent') {
        translation.z += direction * (.02 + .009 * child.spec.index) * amount;
      }
    } else if (kind === 'trim') {
      translation.set(0, (side ? .018 : .075) * amount, side * .086 * amount);
    }
    local.compose(translation, rotation, unit);
    // Rotate about the local center of the selected detail.
    local.premultiply(shift.makeTranslation(t.center.x, t.center.y, t.center.z))
      .multiply(shift.makeTranslation(-t.center.x, -t.center.y, -t.center.z));
    return local;
  }
  function apply(t: Target) {
    t.transform.identity();
    let pulse = 0;
    for (const [source, pose] of poses) {
      if (!source.descendants.includes(t)) continue;
      t.transform.premultiply(motionFor(source, pose.value, t));
      if (source.spec.kind === 'light') pulse = Math.max(pulse, pose.value * (pose.age < 1.15 ? Math.sin(Math.PI * pose.age / 1.15) : 0));
    }
    normal.getNormalMatrix(t.transform);
    const lit = selected === t.spec.id;
    for (const surface of t.surfaces) {
      const { mesh, start, count, rest } = surface, geom = mesh.geometry;
      const dst = geom.attributes.position, dn = geom.attributes.normal, dc = geom.attributes.color;
      const src = rest.attributes.position, sn = rest.attributes.normal;
      for (let i = 0; i < count; i++) {
        pos.fromBufferAttribute(src, i).applyMatrix4(t.transform); dst.setXYZ(start + i, pos.x, pos.y, pos.z);
        pos.fromBufferAttribute(sn, i).applyMatrix3(normal); dn.setXYZ(start + i, pos.x, pos.y, pos.z);
        const wave = pulse * (.6 + .4 * Math.sin(src.getX(i) * 16 - pulse * 5));
        dc.setXYZ(start + i, 1 + (lit ? .40 : 0) + wave * 5, 1 + (lit ? .14 : 0) + wave * 2, 1 + wave * .45);
      }
      for (const attr of [dst, dn, dc]) { if (attr instanceof T.BufferAttribute) attr.addUpdateRange(start * 3, count * 3); attr.needsUpdate = true; }
      changed.add(geom);
    }
  }
  return {
    targets,
    pick(ray: T.Raycaster, core?: T.Object3D) {
      hits.length = 0; ray.intersectObjects(meshes, false, hits);
      if (core !== lastCore) {
        lastCore = core; coreMeshes.length = 0;
        core?.traverse(o => { if (o instanceof T.Mesh) coreMeshes.push(o); });
      }
      if (coreMeshes.length) ray.intersectObjects(coreMeshes, false, hits);
      const first = hits[0];
      if (!first) return null;
      const ids = faceOwners.get(first.object as T.Mesh);
      return ids && first.faceIndex != null ? ids[first.faceIndex] : 'core';
    },
    worldCenter(id: string, out: T.Vector3) {
      const t = targets.get(id); if (!t) return false;
      t.owner.localToWorld(out.copy(t.center).applyMatrix4(t.transform)); return true;
    },
    update(id: string | null, hover: string | null, dt: number, paused: boolean) {
      dirty.clear(); changed.clear();
      if (selected !== id) {
        const previous = selected ? targets.get(selected) : undefined;
        if (previous) dirty.add(previous);
        selected = id; const t = id ? targets.get(id) : undefined;
        if (t) poses.set(t, { value: poses.get(t)?.value ?? 0, age: 0 });
      }
      for (const [t, pose] of poses) {
        const goal = t.spec.id === selected ? 1 : 0;
        const prev = pose.value;
        pose.value = paused ? goal : T.MathUtils.damp(prev, goal, 12, Math.min(dt, .1));
        if (Math.abs(pose.value - goal) < .001) pose.value = goal;
        pose.age = paused ? 2 : pose.age + Math.min(dt, .1);
        if (prev !== pose.value || (t.spec.kind === 'light' && pose.age < 1.3)) {
          t.descendants.forEach(child => dirty.add(child));
        }
        if (goal === 0 && pose.value === 0) poses.delete(t);
      }
      for (const t of dirty) apply(t);
      for (const g of changed) { g.computeBoundingBox(); g.computeBoundingSphere(); }
      outlinePart(hover);
      if (outlined) { outline.matrix.copy(outlined.transform); outline.matrixWorldNeedsUpdate = true; }
    },
    dispose() {
      outline.removeFromParent(); outline.geometry.dispose(); outline.material.dispose();
      for (const t of targets.values()) for (const s of t.surfaces) s.rest.dispose();
    }
  };
}
