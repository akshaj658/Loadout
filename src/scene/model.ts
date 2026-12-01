import * as T from 'three';
import { buildPartInteraction } from './partInteraction';
import { findPart, partId } from './parts';

type Point = [number, number];
type Finish = T.MeshStandardMaterial;
function alloy(color: string, metalness: number, roughness: number) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}

// A small original stencil sheet gives each raised shell a printed face.
function stencil() {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 216;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#e7e0ce'; c.font = 'bold 81px monospace'; c.fillText('CINDER—01', 18, 92);
  c.fillStyle = '#fd9a4d'; c.fillRect(20, 123, 95, 12); c.fillStyle = '#cec8b8';
  c.font = 'bold 30px monospace'; c.fillText('AK / CORE SYSTEMS', 139, 143);
  for (let i = 0; i < 38; i++)c.fillRect(20 + i * 9, 168, i % 3 === 0 ? 6 : 2, 23);
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function buildCollectible() {
  const body = new T.Group(), upper = new T.Group(), lower = new T.Group();
  const stock = new T.Group(), forebody = new T.Group();
  const assemblies = [body, upper, lower, stock, forebody];
  const titanium = alloy('#353e42', .79, .31), pale = alloy('#73898c', .72, .27);
  const ceramic = alloy('#2b343a', .16, .68), graphite = alloy('#21282c', .74, .42);
  const black = alloy('#101416', .22, .76), copper = alloy('#944b31', .87, .32);
  const edge = alloy('#afafb0', .87, .29), amber = alloy('#ff7626', .32, .34);
  const glass = new T.MeshPhysicalMaterial({ color: '#74554c', metalness: .16, roughness: .17, clearcoat: 1, clearcoatRoughness: .19, transparent: true, opacity: .57, depthWrite: false });
  amber.emissive.set('#ff680e'); amber.emissiveIntensity = 1.5;
  const emissiveSweep = { value: -10 };
  amber.onBeforeCompile = shader => {
    shader.uniforms.emissiveSweep = emissiveSweep;
    shader.vertexShader = 'varying float vCollectibleX;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCollectibleX=position.x;');
    shader.fragmentShader = 'uniform float emissiveSweep; varying float vCollectibleX;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. + 1.1 * exp(-9. * ((vCollectibleX-emissiveSweep)*(vCollectibleX-emissiveSweep)));');
  };
  const brushedCanvas = document.createElement('canvas'); brushedCanvas.width = 512; brushedCanvas.height = 256;
  const ctx = brushedCanvas.getContext('2d')!;
  ctx.fillStyle = '#b7b7b7'; ctx.fillRect(0, 0, 512, 256);
  let seed = 440; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 8900; i++) {
    const brightness = Math.floor(30 + 220 * rnd());
    ctx.fillStyle = 'rgba(' + brightness + ',' + brightness + ',' + brightness + ',' + (.09 + rnd() * .35) + ')';
    ctx.fillRect(rnd() * 512, rnd() * 256, 1 + rnd() * 57, .36 + rnd());
  }
  const finishMap = new T.CanvasTexture(brushedCanvas); finishMap.wrapS = finishMap.wrapT = T.RepeatWrapping;
  finishMap.repeat.set(1.8, 2.1);
  for (const mat of [titanium, pale, edge, copper]) {
    mat.roughnessMap = finishMap; mat.bumpMap = finishMap; mat.bumpScale = .004;
    mat.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 vMetalPosition; varying float vBevelWear;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vMetalPosition=position;
        float angle=abs(normal.z);
        vBevelWear=smoothstep(.10,.42,angle)*(1.-smoothstep(.82,.99,angle));`);
      shader.fragmentShader = 'varying vec3 vMetalPosition; varying float vBevelWear;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 grainCell=floor(vMetalPosition*vec3(82.,360.,156.));
        float nick=fract(sin(dot(grainCell,vec3(29.7,17.4,91.3)))*43758.5453);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.55+vec3(.14),vBevelWear*smoothstep(.80,.98,nick)*.56);`);
    };
  }
  let owner = body, activeId = '', faceSign = 1;
  const builders = { shell, block, disc, hoop, part, rivet, sideShell };
  function detail(key: string, side = 0, index = 0) {
    activeId = partId(key, side, index); faceSign = side;
    const assembly = findPart(activeId)?.assembly;
    if (['upper-panel', 'arch-tab', 'sink', 'sink-fin'].includes(key)) owner = upper;
    else if (['lower-panel', 'chamber-bolt'].includes(key)) owner = lower;
    else if (assembly === 'Stock') owner = stock;
    else if (assembly === 'Barrel housing' || assembly === 'Muzzle trim' || key === 'rail' || key === 'rail-inlay') owner = forebody;
    else owner = body;
    return builders;
  }
  function sideShell(p: Point[], d: number, m: Finish, z: number, b = .018) { return shell(p, d, m, z * faceSign, b); }
  function part(geo: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geo, mat); mesh.position.set(x, y, z); mesh.userData.partId = activeId; owner.add(mesh); return mesh;
  }
  function curved(path: (s: T.Shape) => void, depth: number, mat: Finish, z = 0, bevel = .04) {
    const shape = new T.Shape();
    path(shape); shape.closePath();
    return part(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSegments: 3, bevelThickness: bevel, bevelSize: bevel, curveSegments: 12 }), mat, 0, 0, z - depth / 2);
  }
  function shell(points: Point[], depth: number, mat: Finish, z = 0, b = .025) {
    const shape = new T.Shape(); points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y)); shape.closePath();
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSegments: 2, bevelThickness: b, bevelSize: b, curveSegments: 1 });
    return part(geo, mat, 0, 0, z - depth / 2);
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, mat: Finish) {
    return part(new T.BoxGeometry(w, h, d), mat, x, y, z);
  }
  function disc(x: number, y: number, z: number, r: number, d: number, mat: Finish, n = 20) {
    const m = part(new T.CylinderGeometry(r, r, d, n), mat, x, y, z); m.rotation.x = Math.PI / 2; return m;
  }
  function rivet(x: number, y: number, z: number) {
    disc(x, y, z, .049, .023, graphite, 16); disc(x, y, z + .014 * Math.sign(z), .030, .014, edge, 6);
    disc(x, y, z + .023 * Math.sign(z), .013, .009, black, 6);
  }
  function hoop(x: number, y: number, z: number, r: number, t: number, mat: Finish, start = 0, arc = Math.PI * 2) {
    const m = part(new T.TorusGeometry(r, t, 6, 52, arc), mat, x, y, z); m.rotation.z = start; return m;
  }

  // Open rear frame with a swept carbon strut and a pinned crown.
  detail('stock');
  curved(s => { s.moveTo(-3.08, .39); s.bezierCurveTo(-2.68, .69, -1.91, .65, -1.08, .55); s.lineTo(-.74, .23); s.lineTo(-1.02, .04); s.bezierCurveTo(-1.66, .28, -2.29, .12, -2.74, .09); s.lineTo(-3.06, -.02); }, .42, graphite, 0, .045);
  detail('stock-crown');
  curved(s => { s.moveTo(-3.1, .43); s.bezierCurveTo(-2.77, .66, -2.53, .66, -2.24, .64); s.bezierCurveTo(-1.93, .62, -1.59, .58, -1.32, .63); s.lineTo(-1.24, .51); s.bezierCurveTo(-1.69, .37, -2.35, .45, -2.94, .29); }, .48, titanium, 0, .035);
  detail('heel');
  curved(s => { s.moveTo(-3.08, .40); s.quadraticCurveTo(-2.92, .30, -2.88, .01); s.lineTo(-2.86, -.47); s.quadraticCurveTo(-2.89, -.67, -3.09, -.65); s.quadraticCurveTo(-3.19, -.20, -3.08, .40); }, .47, ceramic, 0, .035);
  detail('stock-brace');
  curved(s => { s.moveTo(-3.01, -.53); s.bezierCurveTo(-2.67, -.61, -2.06, -.27, -1.51, .15); s.lineTo(-1.35, .10); s.bezierCurveTo(-1.69, -.38, -2.51, -.77, -2.95, -.74); }, .23, titanium, 0, .035);
  for (let i = 0; i < 8; i++)detail('heel-rib', 0, i).block(-3.01, .27 - i * .106, 0, .075, .044, .47, black);
  // Grip tapers and sweeps back from the lower cradle.
  detail('grip');
  curved(s => { s.moveTo(-1.43, .09); s.lineTo(-.95, -.11); s.bezierCurveTo(-1.04, -.42, -1.19, -.69, -1.34, -1.09); s.quadraticCurveTo(-1.58, -1.19, -1.80, -1.02); s.bezierCurveTo(-1.68, -.64, -1.44, -.32, -1.43, .09); }, .43, ceramic, 0, .052);
  detail('grip-cap').shell([[-1.76, -1.01], [-1.36, -1.1], [-1.30, -1.20], [-1.77, -1.17], [-1.84, -1.12]], .49, titanium);
  for (const sign of [-1, 1]) {
    detail('grip-pad', sign).shell([[-1.39, -.16], [-1.08, -.22], [-1.44, -.97], [-1.70, -.91]], .027, black, sign * .278, .014);
    for (let i = 0; i < 8; i++)detail('grip-rib', sign, i).block(-1.28 - i * .044, -.28 - i * .081, sign * .300, .28, .028, .019, titanium).rotation.z = -.15;
  }
  detail('guard').shell([[-1.11, -.66], [-.52, -.56], [-.33, -.20], [-.18, -.19], [-.43, -.66], [-1.17, -.80]], .16, graphite);
  detail('copper-tab').shell([[-.90, -.08], [-.74, -.08], [-.76, -.29], [-.87, -.41], [-.83, -.25]], .12, copper);
  // Central cradle: keep a real opening all the way through the two sides.
  detail('receiver').shell([[-1.58, .46], [-1.31, .67], [-.56, .60], [-.35, .40], [-.56, .01], [-.49, -.20], [-.80, -.40], [-1.53, -.14]], .54, graphite);
  detail('lower-cradle');
  curved(s => { s.moveTo(-.93, -.25); s.lineTo(-.54, -.19); s.bezierCurveTo(-.39, -.42, -.24, -.48, .12, -.48); s.bezierCurveTo(.48, -.49, .62, -.25, .75, -.03); s.lineTo(1.19, -.05); s.lineTo(.98, -.39); s.bezierCurveTo(.46, -.77, -.38, -.74, -.93, -.25); }, .58, graphite, 0, .035);
  detail('chamber');
  curved(s => { s.moveTo(-.81, .48); s.bezierCurveTo(-.63, .72, -.36, .91, .02, .91); s.bezierCurveTo(.51, .94, .77, .73, 1.12, .51); s.lineTo(.95, .40); s.bezierCurveTo(.59, .60, .38, .71, .03, .71); s.bezierCurveTo(-.34, .70, -.54, .59, -.68, .39); }, .55, titanium, 0, .035);
  // The forebody tapers to a ceramic chisel over a continuous lower spar.
  detail('barrel');
  curved(s => { s.moveTo(.60, .45); s.quadraticCurveTo(.92, .82, 1.41, .81); s.lineTo(2.77, .64); s.quadraticCurveTo(3.06, .58, 3.23, .40); s.lineTo(3.18, .20); s.lineTo(2.63, .15); s.lineTo(.72, .19); }, .60, graphite, 0, .045);
  detail('lower-vane');
  curved(s => { s.moveTo(.65, -.12); s.lineTo(1.35, -.19); s.lineTo(2.74, -.11); s.lineTo(3.24, .07); s.lineTo(3.19, -.15); s.quadraticCurveTo(2.22, -.53, 1.43, -.54); s.quadraticCurveTo(.96, -.53, .65, -.35); }, .52, ceramic, 0, .05);
  for (const sign of [-1, 1]) {

    detail('cheek', sign).sideShell([[-2.57, .17], [-2.50, .37], [-1.73, .41], [-1.54, .22], [-1.72, .11]], .038, ceramic, .255);
    for (let i = 0; i < 5; i++)detail('cheek-slot', sign, i).block(-2.43 + i * .125, .245, sign * .275, .058, .127, .014, black).rotation.z = -.44;
    detail('face', sign).sideShell([[-1.65, .40], [-1.46, .59], [-.80, .55], [-.55, .36], [-.74, .16], [-.77, -.14], [-1.05, -.26], [-1.56, -.10]], .095, titanium, .30);
    detail('id-plate', sign).sideShell([[-1.52, .29], [-1.41, .46], [-.86, .43], [-.72, .31], [-.88, .11], [-1.52, .06]], .026, ceramic, .368);
    for (let i = 0; i < 3; i++)detail('status', sign, i).block(-1.40 + i * .145, -.014, sign * .369, .095, .035, .018, i === 0 ? amber : copper);
    detail('upper-panel', sign);
    curved(s => { s.moveTo(-.75, .44); s.bezierCurveTo(-.55, .78, -.29, .95, .08, .95); s.lineTo(.57, .86); s.lineTo(.98, .60); s.lineTo(.83, .43); s.quadraticCurveTo(.34, .73, .04, .71); s.quadraticCurveTo(-.42, .71, -.62, .38); }, .13, pale, sign * .31, .025);
    detail('lower-panel', sign);
    curved(s => { s.moveTo(-.79, -.28); s.lineTo(-.57, -.27); s.bezierCurveTo(-.30, -.51, .39, -.58, .67, -.27); s.lineTo(.98, -.20); s.lineTo(.77, -.45); s.bezierCurveTo(.37, -.73, -.43, -.69, -.79, -.28); }, .13, pale, sign * .31, .028);
    detail('shroud', sign).sideShell([[.54, .36], [.76, .57], [1.03, .62], [1.30, .55], [1.17, -.18], [.93, -.31], [.64, -.23]], .12, titanium, .30);
    detail('barrel-cover', sign);
    curved(s => { s.moveTo(1.09, .44); s.lineTo(1.36, .71); s.quadraticCurveTo(1.63, .77, 1.99, .71); s.lineTo(2.82, .60); s.lineTo(3.05, .43); s.lineTo(2.83, .30); s.quadraticCurveTo(2.39, .26, 1.73, .30); s.lineTo(1.28, .21); }, .11, ceramic, sign * .34, .035);
    detail('cowling-ridge', sign).sideShell([[1.25, .65], [1.54, .77], [2.77, .62], [2.97, .48], [2.76, .49], [1.48, .68]], .057, pale, .372, .021);
    detail('glass-insert', sign).sideShell([[1.56, .27], [2.72, .25], [2.99, .35], [2.82, .17], [1.54, .10], [1.38, .16]], .030, glass, .425, .009);
    detail('barrel-seam', sign).sideShell([[1.19, .20], [2.73, .20], [2.90, .35], [3.08, .27], [3.03, .07], [2.82, -.03], [1.21, -.03]], .06, ceramic, .277);
    detail('lower-trim', sign).sideShell([[1.21, -.13], [2.59, -.12], [2.82, -.03], [2.75, -.19], [2.52, -.25], [1.21, -.28]], .08, titanium, .25);
    for (let i = 0; i < 8; i++) {
      const x = 1.46 + i * .138;
      detail('barrel-slot', sign, i).sideShell([[x, .49], [x + .048, .56], [x + .091, .56], [x + .038, .49]], .012, black, .412, .006);
    }
    for (let i = 0; i < 4; i++)detail('side-strip', sign, i).block(1.42 + i * .25, .099, sign * .412, .16, .027, .01, i === 0 ? amber : copper);
    const bolts: [string, number, number, number, number][] = [
      ['face-bolt', 0, -1.52, .37, .37], ['face-bolt', 1, -.82, .35, .37], ['stock-bolt', 0, -2.74, .35, .295],
      ['shroud-bolt', 0, .85, .44, .38], ['barrel-bolt', 0, 1.32, .36, .34], ['barrel-bolt', 1, 2.58, .37, .34],
      ['chamber-bolt', 0, .58, -.36, .345],
    ];
    for (const [family, i, x, y, z] of bolts) detail(family, sign, i).rivet(x, y, z * sign);
    for (let i = 0; i < 4; i++)detail('louver', sign, i).block(.86 + i * .068, .12, sign * .385, .036, .21, .012, black).rotation.z = -.25;
    // Interrupted copper bearing and six radial clamps surround the free-floating core.
    detail('bearing', sign).hoop(.08, .12, sign * .21, .479, .028, copper);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      detail('bearing-arc', sign, i).hoop(.08, .12, sign * .26, .496, .039, graphite, a + .10, .56);
      const x = .08 + Math.cos(a) * .527, y = .12 + Math.sin(a) * .527;
      detail('core-clamp', sign, i).block(x, y, sign * .24, .14, .106, .29, titanium).rotation.z = a;
    }
  }
  // Individual ferrules catch the strip light through recessed side channels.
  for (const sign of [-1, 1]) {
    const z = sign * .395;
    detail('channel', sign).shell([[1.34, .22], [2.72, .22], [2.81, .29], [2.76, .13], [1.31, .13]], .021, black, z, .008);
    for (let i = 0; i < 12; i++) {
      detail('ferrule', sign, i).block(1.40 + i * .108, .18, z + sign * .018, .047, .054, .029, i % 4 === 0 ? amber : copper).rotation.z = -.31;
    }
    detail('muzzle', sign).shell([[2.67, .54], [2.88, .49], [3.11, .32], [3.10, .11], [2.99, .09], [2.99, .25], [2.70, .39]], .08, graphite, sign * .23, .017);
    detail('stock-inset', sign).shell([[-2.88, .40], [-2.73, .53], [-1.89, .51], [-2.04, .414]], .035, pale, sign * .285, .013);
    detail('brace-inlay', sign).shell([[-2.78, -.48], [-2.60, -.37], [-1.78, -.04], [-1.69, -.10], [-2.64, -.52]], .023, copper, sign * .155, .009);
    for (let i = 0; i < 3; i++) {
      const x = -2.38 + i * .16;
      detail('stock-dash', sign, i).block(x, .462, sign * .312, .086, .014, .012, graphite);
    }
    detail('socket', sign).disc(-.62, .025, sign * .327, .123, .065, graphite, 20);
    detail('socket', sign).disc(-.62, .025, sign * .372, .083, .021, copper, 12);
    detail('socket', sign).disc(-.62, .025, sign * .389, .047, .01, black, 6);
    for (let i = 0; i < 3; i++)detail('face-stud', sign, i).block(-1.48 + i * .15, -.10, sign * .365, .096, .036, .025, titanium);
    // Cable runs thread from the stock into the receiver's lower socket.
    const route = new T.CatmullRomCurve3([
      new T.Vector3(-2.79, .11, sign * .165), new T.Vector3(-2.48, -.09, sign * .18),
      new T.Vector3(-2.14, -.15, sign * .20), new T.Vector3(-1.77, -.05, sign * .23),
      new T.Vector3(-1.46, .12, sign * .29)
    ]);
    detail('braided-cable', sign).part(new T.TubeGeometry(route, 28, .036, 8, false), black);
    for (let i = 0; i < 18; i++) {
      const progress = (i + .5) / 18, pt = route.getPointAt(progress);
      const sleeve = detail('conduit', sign, i).part(new T.CylinderGeometry(.043, .043, .032, 9), i % 4 === 0 ? copper : titanium, pt.x, pt.y, pt.z);
      sleeve.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), route.getTangentAt(progress));
    }
  }
  for (const [i, y] of [.07, .27, .47].entries()) {
    const cap = detail('port', 0, i).part(new T.CylinderGeometry(.115, .126, .22, 10), graphite, 3.16, y, 0); cap.rotation.z = Math.PI / 2;
    const insert = detail('port', 0, i).part(new T.CylinderGeometry(.078, .078, .014, 10), copper, 3.279, y, 0); insert.rotation.z = Math.PI / 2;
    const node = detail('port', 0, i).part(new T.CylinderGeometry(.052, .052, .018, 10), black, 3.290, y, 0); node.rotation.z = Math.PI / 2;
  }
  for (let i = 0; i < 13; i++)detail('rail', 0, i).block(1.16 + i * .116, .820 - i * .012, 0, .082, .057, .35, titanium);
  for (let i = 0; i < 8; i++)detail('rear-rail', 0, i).block(-1.43 + i * .106, .633, 0, .062, .053, .32, ceramic);
  detail('sight').shell([[-.9, .64], [-.79, .90], [-.61, .92], [-.65, .77], [-.40, .73], [-.43, .64]], .20, ceramic);
  detail('sight-light').block(-.70, .902, 0, .09, .018, .14, amber);
  // Spine inlays, stepped heat sinks and individually fastened ceramic covers.
  for (const side of [-1, 1]) {
    detail('spine-track', side).block(-2.08, .638, .156 * side, 1.08, .028, .034, graphite);
    detail('spine-inlay', side).block(-2.20, .661, .156 * side, .71, .013, .018, copper);
    for (let i = 0; i < 8; i++)detail('crown-tile', side, i).block(-2.61 + i * .125, .66, .211 * side, .060, .025, .044, ceramic);
    for (let i = 0; i < 7; i++) {
      const m = detail('crown-bolt', side, i).part(new T.CylinderGeometry(.029, .029, .015, 6), black, -2.67 + i * .177, .669, side * .114);
      m.rotation.y = i * .72;
    }
    for (let i = 0; i < 5; i++)detail('arch-tab', side, i).block(-.32 + i * .155, .923 - Math.abs(i - 2) * .035, side * .25, .093, .055, .061, titanium);
    for (let i = 0; i < 3; i++)detail('rail-inlay', side, i).block(1.62 + i * .31, .66, side * .232, .21, .032, .035, copper);
    detail('vane-inlay', side).shell([[1.30, -.10], [1.43, -.065], [2.49, -.065], [2.36, -.12]], .012, copper, side * .288, .006);
  }
  detail('sink').block(.06, .922, 0, .94, .048, .24, ceramic);
  for (let i = 0; i < 11; i++) { detail('sink-fin', 0, i).block(-.36 + i * .078, .969, 0, .042, .045, .215, graphite); detail('sink-fin', 0, i).block(-.36 + i * .078, .994, 0, .022, .006, .11, i % 3 === 0 ? copper : titanium); }
  const labelMap = stencil(), ink = new T.MeshBasicMaterial({ map: labelMap, transparent: true, depthWrite: false });
  detail('id-plate', 1).part(new T.PlaneGeometry(.70, .148), ink, -1.16, .272, .416);
  const mark = detail('barrel-cover', 1).part(new T.PlaneGeometry(.77, .162), ink, 2.18, .382, .444); mark.rotation.z = -.015;
  // Shape the complete baked assembly so paired fittings follow the primary forms.
  const interaction = buildPartInteraction(assemblies, geometry => {
    const position = geometry.attributes.position, normal = geometry.attributes.normal;
    const inverseNormal = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      const stock = Math.max(0, Math.min(1, (-x - 1.43) / 1.55));
      const nose = Math.max(0, Math.min(1, (x - .7) / 2.6));
      const stockSlope = stock > 0 && stock < 1 ? -1 / 1.55 : 0;
      const noseSlope = nose > 0 && nose < 1 ? 1 / 2.6 : 0;
      const vertical = 1 + .22 * stock, depth = 1 + .10 * stock - .42 * nose * nose;
      const dy = (.22 * y - .30) * stockSlope + .27 * noseSlope;
      const dz = z * (.10 * stockSlope - .84 * nose * noseSlope);
      const ny = normal.getY(i) / vertical, nz = normal.getZ(i) / depth;
      inverseNormal.set((normal.getX(i) - dy * ny - dz * nz) / 1.045, ny, nz).normalize();
      position.setXYZ(i, .08 + (x - .08) * 1.045, y * vertical - .30 * stock + .27 * nose, z * depth);
      normal.setXYZ(i, inverseNormal.x, inverseNormal.y, inverseNormal.z);
    }
  });
  return { body, upper, lower, stock, forebody, assemblies, labelMap, finishMap, interaction, emissiveSweep };
}

export function disposeModel(root: T.Object3D) {
  const mats = new Set<T.Material>();
  root.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : [o.material]) mats.add(m); } });
  mats.forEach(m => m.dispose());
}
