// All three collectibles are original meshes. Every face belongs to one real project layer.
const TAU = Math.PI * 2;
const M = { steel: 0, satin: 1, edge: 2, dark: 3, glow: 4, gem: 5, tinted: 6, hot: 7, ink: 8, soft: 9 };
const polar = (r, y, angle) => [r * Math.cos(angle), y, r * Math.sin(angle)];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const unit = a => {
  const mag = Math.hypot(...a) || 1;
  return a.map(v => v / mag);
};
function normal(a, b, c) {
  const u = b.map((x, i) => x - a[i]);
  const v = c.map((x, i) => x - a[i]);
  return unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
}

class Mesh {
  constructor() {
    this.faces = [];
    this.layer = 1;
    this.mirror = 1;
  }
  triangle(a, b, c, mat, variation = 0) {
    if (this.mirror < 0) {
      const flip = p => [p[0], -p[1], p[2]];
      [a, b, c] = [flip(a), flip(c), flip(b)];
    }
    this.faces.push({ v: [a, b, c], n: normal(a, b, c), mat, layer: this.layer, variation });
  }
  quad(a, b, c, d, mat, variation = 0) {
    this.triangle(a, b, c, mat, variation);
    this.triangle(a, c, d, mat, variation);
  }
  // A closed radial profile, ordered from the outer wall to the inner wall.
  ring(profile, sides, phase = 0, center = [0, 0, 0]) {
    const point = (part, angle) => {
      const p = polar(part[0], part[1], angle);
      return p.map((x, i) => x + center[i]);
    };
    for (let i = 0; i < sides; i++) {
      const a = phase + i * TAU / sides, b = a + TAU / sides;
      for (let j = 0; j < profile.length; j++) {
        const from = profile[j], to = profile[(j + 1) % profile.length];
        this.quad(point(from, a), point(to, a), point(to, b), point(from, b), from[2], (i % 3 - 1) * 0.025);
      }
    }
  }
}

function sidePoint(n, side, t, r, y, phase) {
  const a = phase + side * TAU / n;
  return mix(polar(r, y, a), polar(r, y, a + TAU / n), t);
}

// Isolated armor tiles have physical thickness and a narrow milled bevel on each edge.
function tile(mesh, n, side, phase, outline, backRadius, mat, edgeMat) {
  const point = ([t, y, r]) => sidePoint(n, side, t, r, y, phase);
  const front = outline.map(point);
  const back = outline.map(([t, y]) => point([t, y, backRadius]));
  for (let i = 1; i < front.length - 1; i++)
    mesh.triangle(front[0], front[i + 1], front[i], mat, (side % 3 - 1) * 0.05);
  for (let i = 0; i < front.length; i++) {
    const j = (i + 1) % front.length;
    mesh.quad(front[i], front[j], back[j], back[i], edgeMat);
  }
}
function stripe(mesh, n, i, phase, t0, t1, y0, y1, r, mat, slant = 0) {
  const pt = (t, y) => sidePoint(n, i, t, r, y, phase);
  mesh.quad(pt(t0, y0), pt(t0 + slant, y1), pt(t1 + slant, y1), pt(t1, y0), mat);
}

function cap(mesh, sign, n, phase, width) {
  mesh.layer = sign < 0 ? 0 : 2;
  mesh.mirror = sign;
  const bind = (profile, count = n, angle = phase) => mesh.ring(profile.map(([r, y, m]) => [r * width, y, m]), count, angle);
  bind([[.57, .47, M.dark], [.74, .47, M.edge], [.82, .51, M.steel], [.82, .57, M.dark], [.51, .57, M.dark]]);
  bind([[.77, .51, M.steel], [.89, .54, M.satin], [.89, .565, M.glow], [.88, .583, M.dark], [.62, .583, M.dark]]);
  bind([[.84, .575, M.dark], [.98, .61, M.edge], [1.015, .664, M.steel], [1.015, .79, M.satin], [.97, .85, M.steel], [.81, .95, M.satin], [.72, .96, M.dark], [.61, .927, M.dark], [.43, .927, M.dark], [.43, .86, M.dark], [.62, .60, M.dark]]);
  // Recessed optical port, trim rings and fasteners on the end face.
  bind([[.57, .928, M.dark], [.56, .95, M.satin], [.51, .96, M.edge], [.455, .956, M.dark], [.435, .93, M.tinted]], n * 2);
  bind([[.413, .928, M.tinted], [.403, .936, M.soft], [.383, .936, M.dark], [.32, .927, M.dark]], n * 3);
  bind([[.33, .926, M.dark], [.31, .931, M.tinted], [.22, .934, M.tinted], [.003, .934, M.tinted]], n * 2);
  bind([[.19, .935, M.dark], [.185, .94, M.edge], [.165, .94, M.dark], [.16, .936, M.dark]], n * 2);
  for (let i = 0; i < n; i++) {
    const w = width, sp = (t, y, r) => sidePoint(n, i, t, r * w, y, phase);
    const outline = [[.045, .68, 1.027 * w], [.105, .636, 1.027 * w], [.70, .636, 1.027 * w], [.965, .70, 1.027 * w], [.965, .77, 1.027 * w], [.91, .803, 1.027 * w], [.15, .803, 1.027 * w], [.045, .77, 1.027 * w]];
    tile(mesh, n, i, phase, outline, .985 * w, i % 3 === 0 ? M.satin : M.steel, M.edge);
    // Inlaid luminous traces, small ID bars and protective louvers.
    stripe(mesh, n, i, phase, .12, .43, .652, .667, 1.031 * w, M.glow, .018);
    stripe(mesh, n, i, phase, .44, .48, .652, .667, 1.031 * w, M.hot, .018);
    stripe(mesh, n, i, phase, .19, .55, .752, .766, 1.031 * w, M.dark);
    stripe(mesh, n, i, phase, .19, .50, .771, .779, 1.031 * w, M.edge);
    for (let j = 0; j < 4; j++) {
      const t = .69 + j * .045;
      stripe(mesh, n, i, phase, t, t + .018, .699, .751, 1.032 * w, j === 3 ? M.ink : M.dark, .036);
    }
    // Two small high-contrast steel inlays on the large chamfer.
    mesh.quad(sp(.13, .843, .979), sp(.20, .891, .909), sp(.225, .891, .909), sp(.155, .843, .979), M.edge);
    const ang = phase + (i + .5) * TAU / n;
    const center = polar(.677 * w, 0, ang);
    mesh.ring([[.039, .93, M.dark], [.038, .948, M.edge], [.03, .956, M.satin], [.015, .956, M.dark], [.012, .946, M.dark]], 6, ang, center);
  }
  mesh.mirror = 1;
}

function rod(mesh, radius, y0, y1, thickness, angle, mat) {
  const center = polar(radius, 0, angle);
  mesh.ring([[thickness * .72, y0, M.dark], [thickness, y0 + .037, mat], [thickness, y1 - .037, M.edge], [thickness * .72, y1, M.dark], [.001, y1, M.dark], [.001, y0, M.dark]], 6, angle, center);
}
function suspension(mesh, phase, scale) {
  mesh.layer = 1;
  for (let i = 0; i < 3; i++) {
    const a = phase + i * TAU / 3;
    rod(mesh, .66 * scale, -.54, .54, .043, a, M.satin);
    rod(mesh, .66 * scale, -.49, -.29, .066, a, M.steel);
    rod(mesh, .66 * scale, .29, .49, .066, a, M.steel);
  }
}
function prism(mesh) {
  const n = 7, rings = [[.025, -.65, -.23], [.47, -.21, .05], [.58, .11, -.13], [.42, .35, .035], [.04, .646, -.08]];
  const p = (ring, i) => polar(ring[0], ring[1], ring[2] + i * TAU / n);
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < n; i++) {
      const a = p(rings[k], i), b = p(rings[k + 1], i), c = p(rings[k + 1], i + 1), d = p(rings[k], i + 1);
      mesh.triangle(a, b, c, M.gem, ((k * 7 + i * 5) % 11) / 10);
      mesh.triangle(a, c, d, M.gem, ((k * 3 + i * 7 + 3) % 11) / 10);
    }
  }
}
function indexArray(mesh) {
  for (let i = -2; i <= 2; i++) {
    const y = i * .187, r = .63 - Math.abs(i) * .044, phase = .25 + i * .075;
    mesh.ring([[r * .88, y - .059, M.tinted], [r, y - .04, M.gem], [r, y - .013, M.glow], [r, y + .003, M.tinted], [r, y + .04, M.edge], [r * .91, y + .064, M.tinted], [.09, y + .064, M.tinted], [.09, y - .059, M.dark]], 4, phase);
    for (let j = 0; j < 4; j++) stripe(mesh, 4, j, phase, .16, .59, y - .033, y - .014, r + .002, M.hot);
  }
  rod(mesh, 0, -.56, .57, .14, 0, M.glow);
}
function telemetry(mesh) {
  const n = 12, latitudes = 7;
  const point = (i, j) => {
    const phi = -Math.PI / 2 + (j + .04) * Math.PI / (latitudes + .08), a = (i + (j % 2) * .46) * TAU / n;
    return [.48 * Math.cos(phi) * Math.cos(a), .53 * Math.sin(phi), .48 * Math.cos(phi) * Math.sin(a)];
  };
  for (let j = 0; j < latitudes; j++)for (let i = 0; i < n; i++) {
    const a = point(i, j), b = point(i, j + 1), c = point(i + 1, j + 1), d = point(i + 1, j);
    mesh.triangle(a, b, d, M.gem, (i + j * 3) % 6 / 6);
    mesh.triangle(b, c, d, M.gem, (i * 3 + j) % 7 / 7);
  }
  for (const y of [-.28, .0, .28]) {
    const r = .59 - Math.abs(y) * .21;
    mesh.ring([[r - .023, y - .021, M.edge], [r, y - .014, M.satin], [r, y + .008, M.glow], [r - .015, y + .021, M.dark], [r - .04, y + .018, M.tinted], [r - .04, y - .021, M.steel]], 20, .10);
  }
}
const designs = {
  prism: { sides: 8, phase: .14, width: 1, interior: prism },
  array: { sides: 6, phase: .14, width: .94, interior: indexArray },
  telemetry: { sides: 7, phase: .05, width: 1, interior: telemetry }
};
export function makeModel(design) {
  const mesh = new Mesh();
  const { sides, phase, width, interior } = designs[design] || designs.prism;
  cap(mesh, -1, sides, phase, width);
  cap(mesh, 1, sides, phase, width);
  suspension(mesh, phase + .23, width);
  interior(mesh);
  return mesh.faces;
}
