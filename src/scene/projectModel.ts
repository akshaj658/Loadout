import * as T from 'three';
import type { Project } from '../projects';
import { makeModel } from './projectGeometry.mjs';

type Face = { v: number[][]; n: number[]; mat: number; layer: number; variation: number };
function buildLayers(project: Project) {
  const faces: Face[] = makeModel(project.core);
  const accent = new T.Color(project.color);
  const palette = [
    new T.Color('#45444b'), new T.Color('#696972'), new T.Color('#93939c'), new T.Color('#1e1e24'),
    accent.clone().lerp(new T.Color('white'), .28), accent,
    accent.clone().multiplyScalar(.32), accent.clone().lerp(new T.Color('white'), .68),
    new T.Color('#a8a7ac'), accent.clone().multiplyScalar(.65)
  ];
  return project.layers.map((_, layer) => {
    const vertices: number[] = [], normals: number[] = [], colors: number[] = [];
    for (const f of faces) {
      if (f.layer !== layer) continue;
      const color = palette[f.mat].clone().multiplyScalar(f.mat === 5 ? .45 + f.variation * .9 : 1 + f.variation);
      for (const v of f.v) {
        vertices.push(...v);
        normals.push(...f.n);
        colors.push(color.r, color.g, color.b);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeBoundingSphere();
    return geometry;
  });
}

const models = new Map<string, { geometries: T.BufferGeometry[]; references: number }>();

export function acquireCoreGeometry(project: Project) {
  const cached = models.get(project.id) ?? { geometries: buildLayers(project), references: 0 };
  models.set(project.id, cached);
  cached.references++;
  return {
    geometries: cached.geometries,
    release() {
      if (--cached.references > 0) return;
      cached.geometries.forEach(geometry => geometry.dispose());
      models.delete(project.id);
    },
  };
}
