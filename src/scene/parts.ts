export type PartKind = 'panel' | 'trim' | 'vent' | 'light' | 'fastener' | 'core';
type Family = { key: string; label: string; assembly: string; kind: PartKind; count: number; paired: boolean; parent: string; description: string };
export interface PartSpec { id: string; family: string; label: string; assembly: string; description: string; kind: PartKind; parentId?: string; related: string[]; side: number; index: number }
const families: Family[] = [
  { key: 'cowling-ridge', label: 'Titanium cowling ridge', assembly: 'Barrel housing', kind: 'trim', count: 1, paired: true, parent: 'barrel-cover', description: 'Brushed titanium follows the taper of the ceramic forebody. Fine edge wear catches the rim light.' },
  { key: 'glass-insert', label: 'Smoked glass insert', assembly: 'Barrel housing', kind: 'panel', count: 1, paired: true, parent: 'channel', description: 'Tinted glass protects the lower light channels while leaving their copper inserts visible.' },
  { key: 'braided-cable', label: 'Curved cable run', assembly: 'Stock', kind: 'trim', count: 1, paired: true, parent: 'stock', description: 'A dark sheathed line follows the swept stock into the lower receiver.' },
  { "key": "stock", "label": "Stock bridge", "assembly": "Stock", "kind": "panel", "count": 1, "paired": false, "parent": "", "description": "The graphite bridge frames a hollow sweep between two titanium edges." },
  { "key": "stock-crown", "label": "Crown plate", "assembly": "Stock", "kind": "panel", "count": 1, "paired": false, "parent": "stock", "description": "A beveled silver plate follows the upper contour of the stock." },
  { "key": "heel", "label": "Heel cover", "assembly": "Stock", "kind": "panel", "count": 1, "paired": false, "parent": "stock", "description": "The deep ceramic cover closes the rear edge of the silhouette." },
  { "key": "stock-brace", "label": "Swept brace", "assembly": "Stock", "kind": "panel", "count": 1, "paired": false, "parent": "stock", "description": "A narrow diagonal brace leaves the negative space above it open." },
  { "key": "heel-rib", "label": "Heel rib", "assembly": "Stock", "kind": "vent", "count": 8, "paired": false, "parent": "heel", "description": "Individual dark ribs break up the outer face." },
  { "key": "grip", "label": "Grip shell", "assembly": "Grip", "kind": "panel", "count": 1, "paired": false, "parent": "", "description": "A tapered ceramic shell carries two inset grip surfaces." },
  { "key": "grip-cap", "label": "Grip cap", "assembly": "Grip", "kind": "panel", "count": 1, "paired": false, "parent": "grip", "description": "Brushed metal forms a separate lip at the bottom edge." },
  { "key": "grip-pad", "label": "Grip pad", "assembly": "Grip", "kind": "panel", "count": 1, "paired": true, "parent": "grip", "description": "An inset dark pad sits beneath a row of raised ribs." },
  { "key": "grip-rib", "label": "Grip ridge", "assembly": "Grip", "kind": "vent", "count": 8, "paired": true, "parent": "grip-pad", "description": "The narrow ridge casts a shallow shadow across the pad." },
  { "key": "guard", "label": "Lower loop", "assembly": "Grip", "kind": "panel", "count": 1, "paired": false, "parent": "grip", "description": "A slim graphite arc connects the grip to the lower silhouette." },
  { "key": "copper-tab", "label": "Copper tab", "assembly": "Grip", "kind": "trim", "count": 1, "paired": false, "parent": "guard", "description": "A small curved copper accent catches light inside the loop." },
  { "key": "receiver", "label": "Receiver body", "assembly": "Receiver", "kind": "panel", "count": 1, "paired": false, "parent": "", "description": "Graphite undercuts separate the ceramic and titanium face plates." },
  { "key": "lower-cradle", "label": "Lower cradle", "assembly": "Core chamber", "kind": "panel", "count": 1, "paired": false, "parent": "chamber", "description": "The lower cradle outlines the clear space beneath the luminous core." },
  { "key": "chamber", "label": "Chamber arch", "assembly": "Core chamber", "kind": "panel", "count": 1, "paired": false, "parent": "", "description": "The interrupted arch frames an opening through both sides." },
  { "key": "barrel", "label": "Barrel housing", "assembly": "Barrel housing", "kind": "panel", "count": 1, "paired": false, "parent": "", "description": "Two dark vanes form the long taper at the front of the collectible." },
  { "key": "lower-vane", "label": "Lower vane", "assembly": "Barrel housing", "kind": "panel", "count": 1, "paired": false, "parent": "barrel", "description": "A sloped edge outlines the open channel below the side cover." },
  { "key": "cheek", "label": "Cheek inset", "assembly": "Stock", "kind": "panel", "count": 1, "paired": true, "parent": "stock", "description": "A dark recessed panel carries five diagonal slots." },
  { "key": "cheek-slot", "label": "Cheek slot", "assembly": "Stock", "kind": "vent", "count": 5, "paired": true, "parent": "cheek", "description": "A slanted insert interrupts the flat cheek surface." },
  { "key": "face", "label": "Receiver plate", "assembly": "Receiver", "kind": "panel", "count": 1, "paired": true, "parent": "receiver", "description": "A chamfered titanium skin sits over the darker inner shell." },
  { "key": "id-plate", "label": "Serial plate", "assembly": "Receiver", "kind": "panel", "count": 1, "paired": true, "parent": "face", "description": "A small ceramic plate provides a dark field for the near-side stencil." },
  { "key": "status", "label": "Status strip", "assembly": "Receiver", "kind": "light", "count": 3, "paired": true, "parent": "face", "description": "Three bars alternate warm copper and amber across the lower edge." },
  { "key": "upper-panel", "label": "Upper chamber panel", "assembly": "Core chamber", "kind": "panel", "count": 1, "paired": true, "parent": "chamber", "description": "The curved titanium shell follows the upper rim of the exposed core chamber." },
  { "key": "lower-panel", "label": "Lower chamber panel", "assembly": "Core chamber", "kind": "panel", "count": 1, "paired": true, "parent": "chamber", "description": "A pale stepped shell defines the lower rim." },
  { "key": "shroud", "label": "Vent shroud", "assembly": "Barrel housing", "kind": "panel", "count": 1, "paired": true, "parent": "barrel", "description": "A thick clipped plate carries four inset louvers." },
  { "key": "barrel-cover", "label": "Barrel cover", "assembly": "Barrel housing", "kind": "panel", "count": 1, "paired": true, "parent": "barrel", "description": "A sculpted ceramic cheek carries a diagonal vent row and a near-side stencil." },
  { "key": "barrel-seam", "label": "Ceramic seam", "assembly": "Barrel housing", "kind": "panel", "count": 1, "paired": true, "parent": "barrel", "description": "A narrow stepped band separates the upper and lower metal surfaces." },
  { "key": "lower-trim", "label": "Lower edge trim", "assembly": "Barrel housing", "kind": "trim", "count": 1, "paired": true, "parent": "lower-vane", "description": "A thin metal strip traces the underside of the long front shell." },
  { "key": "barrel-slot", "label": "Barrel vent", "assembly": "Barrel housing", "kind": "vent", "count": 8, "paired": true, "parent": "barrel-cover", "description": "A dark diagonal insert catches a fine highlight at its edge." },
  { "key": "side-strip", "label": "Channel light", "assembly": "Barrel housing", "kind": "light", "count": 4, "paired": true, "parent": "barrel-seam", "description": "Short amber and copper strips sit inside the side channel." },
  { "key": "face-bolt", "label": "Receiver fastener", "assembly": "Receiver", "kind": "fastener", "count": 2, "paired": true, "parent": "face", "description": "An inset hex head and dark washer share a single pivot." },
  { "key": "stock-bolt", "label": "Stock fastener", "assembly": "Stock", "kind": "fastener", "count": 1, "paired": true, "parent": "stock-crown", "description": "A small screw head sits at the rear of the titanium crown." },
  { "key": "shroud-bolt", "label": "Shroud fastener", "assembly": "Barrel housing", "kind": "fastener", "count": 1, "paired": true, "parent": "shroud", "description": "Three nested discs form one stepped hex fastener." },
  { "key": "barrel-bolt", "label": "Cover fastener", "assembly": "Barrel housing", "kind": "fastener", "count": 2, "paired": true, "parent": "barrel-cover", "description": "A narrow metal rim surrounds a dark hexagonal recess." },
  { "key": "chamber-bolt", "label": "Chamber fastener", "assembly": "Core chamber", "kind": "fastener", "count": 1, "paired": true, "parent": "lower-panel", "description": "The lower panel carries a small hex head through its opening motion." },
  { "key": "louver", "label": "Vent louver", "assembly": "Barrel housing", "kind": "vent", "count": 4, "paired": true, "parent": "shroud", "description": "Each dark louver leans into the side shroud at the same angle." },
  { "key": "bearing", "label": "Copper bearing", "assembly": "Core chamber", "kind": "trim", "count": 1, "paired": true, "parent": "chamber", "description": "A slim copper ring circles the suspended core." },
  { "key": "bearing-arc", "label": "Bearing arc", "assembly": "Core chamber", "kind": "trim", "count": 6, "paired": true, "parent": "bearing", "description": "Separated graphite arcs leave small gaps around the copper bearing." },
  { "key": "core-clamp", "label": "Core support", "assembly": "Core chamber", "kind": "trim", "count": 6, "paired": true, "parent": "bearing", "description": "Six radial blocks form the mechanical silhouette around each rim." },
  { "key": "channel", "label": "Recessed channel", "assembly": "Barrel housing", "kind": "panel", "count": 1, "paired": true, "parent": "barrel", "description": "A black trough keeps the small ferrules legible against the pale cover." },
  { "key": "ferrule", "label": "Channel ferrule", "assembly": "Barrel housing", "kind": "light", "count": 12, "paired": true, "parent": "channel", "description": "Individual copper and amber inserts repeat along the recessed stripe." },
  { "key": "muzzle", "label": "Muzzle trim", "assembly": "Muzzle trim", "kind": "panel", "count": 1, "paired": true, "parent": "barrel", "description": "An angled graphite lip wraps over each end of the front cover." },
  { "key": "stock-inset", "label": "Crown inset", "assembly": "Stock", "kind": "panel", "count": 1, "paired": true, "parent": "stock-crown", "description": "A pale narrow inset follows the upper back edge." },
  { "key": "brace-inlay", "label": "Brace inlay", "assembly": "Stock", "kind": "trim", "count": 1, "paired": true, "parent": "stock-brace", "description": "A long copper accent follows the angle of the swept brace." },
  { "key": "stock-dash", "label": "Crown dash", "assembly": "Stock", "kind": "trim", "count": 3, "paired": true, "parent": "stock-inset", "description": "Three fine dashes interrupt the pale stock inset." },
  { "key": "socket", "label": "Copper socket", "assembly": "Receiver", "kind": "fastener", "count": 1, "paired": true, "parent": "receiver", "description": "A graphite surround, copper ring and hex center create a stepped socket." },
  { "key": "face-stud", "label": "Plate stud", "assembly": "Receiver", "kind": "trim", "count": 3, "paired": true, "parent": "face", "description": "Three raised tabs sit along the lower receiver edge." },
  { "key": "conduit", "label": "Cable ferrule", "assembly": "Stock", "kind": "trim", "count": 18, "paired": true, "parent": "stock", "description": "Individual titanium and copper sleeves bind the curved cable to the bridge." },
  { "key": "port", "label": "End socket", "assembly": "Muzzle trim", "kind": "trim", "count": 3, "paired": false, "parent": "barrel", "description": "Each circular inset has a graphite surround, a copper lip and a dark center." },
  { "key": "rail", "label": "Forward rail tooth", "assembly": "Upper rail", "kind": "vent", "count": 13, "paired": false, "parent": "barrel", "description": "Individual graphite teeth cast fine shadows along the upper rail." },
  { "key": "rear-rail", "label": "Rear rail tooth", "assembly": "Upper rail", "kind": "vent", "count": 8, "paired": false, "parent": "receiver", "description": "The short rear rail uses smaller ceramic ridges." },
  { "key": "sight", "label": "Sight crest", "assembly": "Upper rail", "kind": "panel", "count": 1, "paired": false, "parent": "receiver", "description": "An angular ceramic crest rises above the spine." },
  { "key": "sight-light", "label": "Sight light", "assembly": "Upper rail", "kind": "light", "count": 1, "paired": false, "parent": "sight", "description": "A single amber inset accents the top of the crest." },
  { "key": "spine-track", "label": "Spine track", "assembly": "Stock", "kind": "trim", "count": 1, "paired": true, "parent": "stock-crown", "description": "The slim graphite channel follows the top of the stock." },
  { "key": "spine-inlay", "label": "Spine inlay", "assembly": "Stock", "kind": "trim", "count": 1, "paired": true, "parent": "spine-track", "description": "A long copper inlay sits inside the graphite track." },
  { "key": "crown-tile", "label": "Crown tile", "assembly": "Stock", "kind": "trim", "count": 8, "paired": true, "parent": "stock-crown", "description": "Small ceramic tiles flank the upper track." },
  { "key": "crown-bolt", "label": "Crown fastener", "assembly": "Stock", "kind": "fastener", "count": 7, "paired": true, "parent": "stock-crown", "description": "A fine hexagonal head sits flush with the upper crown." },
  { "key": "arch-tab", "label": "Arch tab", "assembly": "Core chamber", "kind": "trim", "count": 5, "paired": true, "parent": "upper-panel", "description": "Five metal tabs ride with the upper chamber panel." },
  { "key": "rail-inlay", "label": "Rail inlay", "assembly": "Upper rail", "kind": "trim", "count": 3, "paired": true, "parent": "barrel", "description": "Short copper inlays accent both edges of the forward rail." },
  { "key": "vane-inlay", "label": "Vane inlay", "assembly": "Barrel housing", "kind": "trim", "count": 1, "paired": true, "parent": "lower-trim", "description": "A copper seam picks up the taper along the lower edge." },
  { "key": "sink", "label": "Heat sink base", "assembly": "Core chamber", "kind": "panel", "count": 1, "paired": false, "parent": "chamber", "description": "A raised ceramic base carries the stepped fins above the chamber." },
  { "key": "sink-fin", "label": "Heat sink fin", "assembly": "Core chamber", "kind": "vent", "count": 11, "paired": false, "parent": "sink", "description": "A graphite fin and its narrow metal accent share one inspection target." },
  { "key": "core", "label": "Suspended core", "assembly": "Core chamber", "kind": "core", "count": 1, "paired": false, "parent": "chamber", "description": "Three titanium rings stabilize a singularity behind a retractable iris. Scroll through the chamber to reach the project loadout." },
];
const familyByKey = new Map(families.map(f => [f.key, f]));
export function partId(key: string, side = 0, index = 0) {
  const f = familyByKey.get(key);
  if (!f) throw new Error('Unknown collectible family ' + key);
  return key + (f.paired ? (side < 0 ? '-far' : '-near') : '') + (f.count > 1 ? '-' + (index + 1) : '');
}
export const PARTS: PartSpec[] = families.flatMap(f => (f.paired ? [-1, 1] : [0]).flatMap(side => Array.from({ length: f.count }, (_, index) => ({
  id: partId(f.key, side, index), family: f.key, side, index, kind: f.kind, assembly: f.assembly, description: f.description,
  label: f.label + (f.count > 1 ? ' ' + (index + 1) : '') + (f.paired ? (side < 0 ? ' · far' : ' · near') : ''),
  parentId: f.parent ? partId(f.parent, side) : undefined, related: [] as string[],
}))));
const byId = new Map(PARTS.map(p => [p.id, p]));
for (const p of PARTS) if (p.parentId) byId.get(p.parentId)!.related.push(p.id);
export const findPart = (id: string) => byId.get(id);
