# Cinder–01 part inventory

324 selectable details across 7 assemblies. Near and far faces have distinct IDs. Repeated ribs, clamps, screws and lights are individually addressable.

Picking uses the nearest rendered triangle and its original face range within a material batch. Stencil ink is assigned to its supporting serial plate or barrel cover. Brushed grain, bevel wear and finish variation follow their owning surface. The smoked glass insert, cowling ridge and curved cable are distinct targets on each side. A fastener’s washer, head and recess share one selection. The floating gem and its orbiting filament share the core selection.

Each target stores its original vertices in the assembly’s local coordinates. Local inspection offsets compose with the scroll-driven chamber transforms. Hover edges use the same target geometry.

## Barrel housing

| ID | Detail | Parent | Response |
| --- | --- | --- | --- |
| cowling-ridge-far | Titanium cowling ridge · far | barrel-cover-far | Offset |
| cowling-ridge-near | Titanium cowling ridge · near | barrel-cover-near | Offset |
| glass-insert-far | Smoked glass insert · far | channel-far | Lift |
| glass-insert-near | Smoked glass insert · near | channel-near | Lift |
| barrel | Barrel housing | — | Lift |
| lower-vane | Lower vane | barrel | Lift |
| shroud-far | Vent shroud · far | barrel | Lift |
| shroud-near | Vent shroud · near | barrel | Lift |
| barrel-cover-far | Barrel cover · far | barrel | Lift |
| barrel-cover-near | Barrel cover · near | barrel | Lift |
| barrel-seam-far | Ceramic seam · far | barrel | Lift |
| barrel-seam-near | Ceramic seam · near | barrel | Lift |
| lower-trim-far | Lower edge trim · far | lower-vane | Offset |
| lower-trim-near | Lower edge trim · near | lower-vane | Offset |
| barrel-slot-far-1 | Barrel vent 1 · far | barrel-cover-far | Tip and separate |
| barrel-slot-far-2 | Barrel vent 2 · far | barrel-cover-far | Tip and separate |
| barrel-slot-far-3 | Barrel vent 3 · far | barrel-cover-far | Tip and separate |
| barrel-slot-far-4 | Barrel vent 4 · far | barrel-cover-far | Tip and separate |
| barrel-slot-far-5 | Barrel vent 5 · far | barrel-cover-far | Tip and separate |
| barrel-slot-far-6 | Barrel vent 6 · far | barrel-cover-far | Tip and separate |
| barrel-slot-far-7 | Barrel vent 7 · far | barrel-cover-far | Tip and separate |
| barrel-slot-far-8 | Barrel vent 8 · far | barrel-cover-far | Tip and separate |
| barrel-slot-near-1 | Barrel vent 1 · near | barrel-cover-near | Tip and separate |
| barrel-slot-near-2 | Barrel vent 2 · near | barrel-cover-near | Tip and separate |
| barrel-slot-near-3 | Barrel vent 3 · near | barrel-cover-near | Tip and separate |
| barrel-slot-near-4 | Barrel vent 4 · near | barrel-cover-near | Tip and separate |
| barrel-slot-near-5 | Barrel vent 5 · near | barrel-cover-near | Tip and separate |
| barrel-slot-near-6 | Barrel vent 6 · near | barrel-cover-near | Tip and separate |
| barrel-slot-near-7 | Barrel vent 7 · near | barrel-cover-near | Tip and separate |
| barrel-slot-near-8 | Barrel vent 8 · near | barrel-cover-near | Tip and separate |
| side-strip-far-1 | Channel light 1 · far | barrel-seam-far | Light pulse |
| side-strip-far-2 | Channel light 2 · far | barrel-seam-far | Light pulse |
| side-strip-far-3 | Channel light 3 · far | barrel-seam-far | Light pulse |
| side-strip-far-4 | Channel light 4 · far | barrel-seam-far | Light pulse |
| side-strip-near-1 | Channel light 1 · near | barrel-seam-near | Light pulse |
| side-strip-near-2 | Channel light 2 · near | barrel-seam-near | Light pulse |
| side-strip-near-3 | Channel light 3 · near | barrel-seam-near | Light pulse |
| side-strip-near-4 | Channel light 4 · near | barrel-seam-near | Light pulse |
| shroud-bolt-far | Shroud fastener · far | shroud-far | Turn and lift |
| shroud-bolt-near | Shroud fastener · near | shroud-near | Turn and lift |
| barrel-bolt-far-1 | Cover fastener 1 · far | barrel-cover-far | Turn and lift |
| barrel-bolt-far-2 | Cover fastener 2 · far | barrel-cover-far | Turn and lift |
| barrel-bolt-near-1 | Cover fastener 1 · near | barrel-cover-near | Turn and lift |
| barrel-bolt-near-2 | Cover fastener 2 · near | barrel-cover-near | Turn and lift |
| louver-far-1 | Vent louver 1 · far | shroud-far | Tip and separate |
| louver-far-2 | Vent louver 2 · far | shroud-far | Tip and separate |
| louver-far-3 | Vent louver 3 · far | shroud-far | Tip and separate |
| louver-far-4 | Vent louver 4 · far | shroud-far | Tip and separate |
| louver-near-1 | Vent louver 1 · near | shroud-near | Tip and separate |
| louver-near-2 | Vent louver 2 · near | shroud-near | Tip and separate |
| louver-near-3 | Vent louver 3 · near | shroud-near | Tip and separate |
| louver-near-4 | Vent louver 4 · near | shroud-near | Tip and separate |
| channel-far | Recessed channel · far | barrel | Lift |
| channel-near | Recessed channel · near | barrel | Lift |
| ferrule-far-1 | Channel ferrule 1 · far | channel-far | Light pulse |
| ferrule-far-2 | Channel ferrule 2 · far | channel-far | Light pulse |
| ferrule-far-3 | Channel ferrule 3 · far | channel-far | Light pulse |
| ferrule-far-4 | Channel ferrule 4 · far | channel-far | Light pulse |
| ferrule-far-5 | Channel ferrule 5 · far | channel-far | Light pulse |
| ferrule-far-6 | Channel ferrule 6 · far | channel-far | Light pulse |
| ferrule-far-7 | Channel ferrule 7 · far | channel-far | Light pulse |
| ferrule-far-8 | Channel ferrule 8 · far | channel-far | Light pulse |
| ferrule-far-9 | Channel ferrule 9 · far | channel-far | Light pulse |
| ferrule-far-10 | Channel ferrule 10 · far | channel-far | Light pulse |
| ferrule-far-11 | Channel ferrule 11 · far | channel-far | Light pulse |
| ferrule-far-12 | Channel ferrule 12 · far | channel-far | Light pulse |
| ferrule-near-1 | Channel ferrule 1 · near | channel-near | Light pulse |
| ferrule-near-2 | Channel ferrule 2 · near | channel-near | Light pulse |
| ferrule-near-3 | Channel ferrule 3 · near | channel-near | Light pulse |
| ferrule-near-4 | Channel ferrule 4 · near | channel-near | Light pulse |
| ferrule-near-5 | Channel ferrule 5 · near | channel-near | Light pulse |
| ferrule-near-6 | Channel ferrule 6 · near | channel-near | Light pulse |
| ferrule-near-7 | Channel ferrule 7 · near | channel-near | Light pulse |
| ferrule-near-8 | Channel ferrule 8 · near | channel-near | Light pulse |
| ferrule-near-9 | Channel ferrule 9 · near | channel-near | Light pulse |
| ferrule-near-10 | Channel ferrule 10 · near | channel-near | Light pulse |
| ferrule-near-11 | Channel ferrule 11 · near | channel-near | Light pulse |
| ferrule-near-12 | Channel ferrule 12 · near | channel-near | Light pulse |
| vane-inlay-far | Vane inlay · far | lower-trim-far | Offset |
| vane-inlay-near | Vane inlay · near | lower-trim-near | Offset |

## Stock

| ID | Detail | Parent | Response |
| --- | --- | --- | --- |
| braided-cable-far | Curved cable run · far | stock | Offset |
| braided-cable-near | Curved cable run · near | stock | Offset |
| stock | Stock bridge | — | Lift |
| stock-crown | Crown plate | stock | Lift |
| heel | Heel cover | stock | Lift |
| stock-brace | Swept brace | stock | Lift |
| heel-rib-1 | Heel rib 1 | heel | Tip and separate |
| heel-rib-2 | Heel rib 2 | heel | Tip and separate |
| heel-rib-3 | Heel rib 3 | heel | Tip and separate |
| heel-rib-4 | Heel rib 4 | heel | Tip and separate |
| heel-rib-5 | Heel rib 5 | heel | Tip and separate |
| heel-rib-6 | Heel rib 6 | heel | Tip and separate |
| heel-rib-7 | Heel rib 7 | heel | Tip and separate |
| heel-rib-8 | Heel rib 8 | heel | Tip and separate |
| cheek-far | Cheek inset · far | stock | Lift |
| cheek-near | Cheek inset · near | stock | Lift |
| cheek-slot-far-1 | Cheek slot 1 · far | cheek-far | Tip and separate |
| cheek-slot-far-2 | Cheek slot 2 · far | cheek-far | Tip and separate |
| cheek-slot-far-3 | Cheek slot 3 · far | cheek-far | Tip and separate |
| cheek-slot-far-4 | Cheek slot 4 · far | cheek-far | Tip and separate |
| cheek-slot-far-5 | Cheek slot 5 · far | cheek-far | Tip and separate |
| cheek-slot-near-1 | Cheek slot 1 · near | cheek-near | Tip and separate |
| cheek-slot-near-2 | Cheek slot 2 · near | cheek-near | Tip and separate |
| cheek-slot-near-3 | Cheek slot 3 · near | cheek-near | Tip and separate |
| cheek-slot-near-4 | Cheek slot 4 · near | cheek-near | Tip and separate |
| cheek-slot-near-5 | Cheek slot 5 · near | cheek-near | Tip and separate |
| stock-bolt-far | Stock fastener · far | stock-crown | Turn and lift |
| stock-bolt-near | Stock fastener · near | stock-crown | Turn and lift |
| stock-inset-far | Crown inset · far | stock-crown | Lift |
| stock-inset-near | Crown inset · near | stock-crown | Lift |
| brace-inlay-far | Brace inlay · far | stock-brace | Offset |
| brace-inlay-near | Brace inlay · near | stock-brace | Offset |
| stock-dash-far-1 | Crown dash 1 · far | stock-inset-far | Offset |
| stock-dash-far-2 | Crown dash 2 · far | stock-inset-far | Offset |
| stock-dash-far-3 | Crown dash 3 · far | stock-inset-far | Offset |
| stock-dash-near-1 | Crown dash 1 · near | stock-inset-near | Offset |
| stock-dash-near-2 | Crown dash 2 · near | stock-inset-near | Offset |
| stock-dash-near-3 | Crown dash 3 · near | stock-inset-near | Offset |
| conduit-far-1 | Cable ferrule 1 · far | stock | Offset |
| conduit-far-2 | Cable ferrule 2 · far | stock | Offset |
| conduit-far-3 | Cable ferrule 3 · far | stock | Offset |
| conduit-far-4 | Cable ferrule 4 · far | stock | Offset |
| conduit-far-5 | Cable ferrule 5 · far | stock | Offset |
| conduit-far-6 | Cable ferrule 6 · far | stock | Offset |
| conduit-far-7 | Cable ferrule 7 · far | stock | Offset |
| conduit-far-8 | Cable ferrule 8 · far | stock | Offset |
| conduit-far-9 | Cable ferrule 9 · far | stock | Offset |
| conduit-far-10 | Cable ferrule 10 · far | stock | Offset |
| conduit-far-11 | Cable ferrule 11 · far | stock | Offset |
| conduit-far-12 | Cable ferrule 12 · far | stock | Offset |
| conduit-far-13 | Cable ferrule 13 · far | stock | Offset |
| conduit-far-14 | Cable ferrule 14 · far | stock | Offset |
| conduit-far-15 | Cable ferrule 15 · far | stock | Offset |
| conduit-far-16 | Cable ferrule 16 · far | stock | Offset |
| conduit-far-17 | Cable ferrule 17 · far | stock | Offset |
| conduit-far-18 | Cable ferrule 18 · far | stock | Offset |
| conduit-near-1 | Cable ferrule 1 · near | stock | Offset |
| conduit-near-2 | Cable ferrule 2 · near | stock | Offset |
| conduit-near-3 | Cable ferrule 3 · near | stock | Offset |
| conduit-near-4 | Cable ferrule 4 · near | stock | Offset |
| conduit-near-5 | Cable ferrule 5 · near | stock | Offset |
| conduit-near-6 | Cable ferrule 6 · near | stock | Offset |
| conduit-near-7 | Cable ferrule 7 · near | stock | Offset |
| conduit-near-8 | Cable ferrule 8 · near | stock | Offset |
| conduit-near-9 | Cable ferrule 9 · near | stock | Offset |
| conduit-near-10 | Cable ferrule 10 · near | stock | Offset |
| conduit-near-11 | Cable ferrule 11 · near | stock | Offset |
| conduit-near-12 | Cable ferrule 12 · near | stock | Offset |
| conduit-near-13 | Cable ferrule 13 · near | stock | Offset |
| conduit-near-14 | Cable ferrule 14 · near | stock | Offset |
| conduit-near-15 | Cable ferrule 15 · near | stock | Offset |
| conduit-near-16 | Cable ferrule 16 · near | stock | Offset |
| conduit-near-17 | Cable ferrule 17 · near | stock | Offset |
| conduit-near-18 | Cable ferrule 18 · near | stock | Offset |
| spine-track-far | Spine track · far | stock-crown | Offset |
| spine-track-near | Spine track · near | stock-crown | Offset |
| spine-inlay-far | Spine inlay · far | spine-track-far | Offset |
| spine-inlay-near | Spine inlay · near | spine-track-near | Offset |
| crown-tile-far-1 | Crown tile 1 · far | stock-crown | Offset |
| crown-tile-far-2 | Crown tile 2 · far | stock-crown | Offset |
| crown-tile-far-3 | Crown tile 3 · far | stock-crown | Offset |
| crown-tile-far-4 | Crown tile 4 · far | stock-crown | Offset |
| crown-tile-far-5 | Crown tile 5 · far | stock-crown | Offset |
| crown-tile-far-6 | Crown tile 6 · far | stock-crown | Offset |
| crown-tile-far-7 | Crown tile 7 · far | stock-crown | Offset |
| crown-tile-far-8 | Crown tile 8 · far | stock-crown | Offset |
| crown-tile-near-1 | Crown tile 1 · near | stock-crown | Offset |
| crown-tile-near-2 | Crown tile 2 · near | stock-crown | Offset |
| crown-tile-near-3 | Crown tile 3 · near | stock-crown | Offset |
| crown-tile-near-4 | Crown tile 4 · near | stock-crown | Offset |
| crown-tile-near-5 | Crown tile 5 · near | stock-crown | Offset |
| crown-tile-near-6 | Crown tile 6 · near | stock-crown | Offset |
| crown-tile-near-7 | Crown tile 7 · near | stock-crown | Offset |
| crown-tile-near-8 | Crown tile 8 · near | stock-crown | Offset |
| crown-bolt-far-1 | Crown fastener 1 · far | stock-crown | Turn and lift |
| crown-bolt-far-2 | Crown fastener 2 · far | stock-crown | Turn and lift |
| crown-bolt-far-3 | Crown fastener 3 · far | stock-crown | Turn and lift |
| crown-bolt-far-4 | Crown fastener 4 · far | stock-crown | Turn and lift |
| crown-bolt-far-5 | Crown fastener 5 · far | stock-crown | Turn and lift |
| crown-bolt-far-6 | Crown fastener 6 · far | stock-crown | Turn and lift |
| crown-bolt-far-7 | Crown fastener 7 · far | stock-crown | Turn and lift |
| crown-bolt-near-1 | Crown fastener 1 · near | stock-crown | Turn and lift |
| crown-bolt-near-2 | Crown fastener 2 · near | stock-crown | Turn and lift |
| crown-bolt-near-3 | Crown fastener 3 · near | stock-crown | Turn and lift |
| crown-bolt-near-4 | Crown fastener 4 · near | stock-crown | Turn and lift |
| crown-bolt-near-5 | Crown fastener 5 · near | stock-crown | Turn and lift |
| crown-bolt-near-6 | Crown fastener 6 · near | stock-crown | Turn and lift |
| crown-bolt-near-7 | Crown fastener 7 · near | stock-crown | Turn and lift |

## Grip

| ID | Detail | Parent | Response |
| --- | --- | --- | --- |
| grip | Grip shell | — | Lift |
| grip-cap | Grip cap | grip | Lift |
| grip-pad-far | Grip pad · far | grip | Lift |
| grip-pad-near | Grip pad · near | grip | Lift |
| grip-rib-far-1 | Grip ridge 1 · far | grip-pad-far | Tip and separate |
| grip-rib-far-2 | Grip ridge 2 · far | grip-pad-far | Tip and separate |
| grip-rib-far-3 | Grip ridge 3 · far | grip-pad-far | Tip and separate |
| grip-rib-far-4 | Grip ridge 4 · far | grip-pad-far | Tip and separate |
| grip-rib-far-5 | Grip ridge 5 · far | grip-pad-far | Tip and separate |
| grip-rib-far-6 | Grip ridge 6 · far | grip-pad-far | Tip and separate |
| grip-rib-far-7 | Grip ridge 7 · far | grip-pad-far | Tip and separate |
| grip-rib-far-8 | Grip ridge 8 · far | grip-pad-far | Tip and separate |
| grip-rib-near-1 | Grip ridge 1 · near | grip-pad-near | Tip and separate |
| grip-rib-near-2 | Grip ridge 2 · near | grip-pad-near | Tip and separate |
| grip-rib-near-3 | Grip ridge 3 · near | grip-pad-near | Tip and separate |
| grip-rib-near-4 | Grip ridge 4 · near | grip-pad-near | Tip and separate |
| grip-rib-near-5 | Grip ridge 5 · near | grip-pad-near | Tip and separate |
| grip-rib-near-6 | Grip ridge 6 · near | grip-pad-near | Tip and separate |
| grip-rib-near-7 | Grip ridge 7 · near | grip-pad-near | Tip and separate |
| grip-rib-near-8 | Grip ridge 8 · near | grip-pad-near | Tip and separate |
| guard | Lower loop | grip | Lift |
| copper-tab | Copper tab | guard | Offset |

## Receiver

| ID | Detail | Parent | Response |
| --- | --- | --- | --- |
| receiver | Receiver body | — | Lift |
| face-far | Receiver plate · far | receiver | Lift |
| face-near | Receiver plate · near | receiver | Lift |
| id-plate-far | Serial plate · far | face-far | Lift |
| id-plate-near | Serial plate · near | face-near | Lift |
| status-far-1 | Status strip 1 · far | face-far | Light pulse |
| status-far-2 | Status strip 2 · far | face-far | Light pulse |
| status-far-3 | Status strip 3 · far | face-far | Light pulse |
| status-near-1 | Status strip 1 · near | face-near | Light pulse |
| status-near-2 | Status strip 2 · near | face-near | Light pulse |
| status-near-3 | Status strip 3 · near | face-near | Light pulse |
| face-bolt-far-1 | Receiver fastener 1 · far | face-far | Turn and lift |
| face-bolt-far-2 | Receiver fastener 2 · far | face-far | Turn and lift |
| face-bolt-near-1 | Receiver fastener 1 · near | face-near | Turn and lift |
| face-bolt-near-2 | Receiver fastener 2 · near | face-near | Turn and lift |
| socket-far | Copper socket · far | receiver | Turn and lift |
| socket-near | Copper socket · near | receiver | Turn and lift |
| face-stud-far-1 | Plate stud 1 · far | face-far | Offset |
| face-stud-far-2 | Plate stud 2 · far | face-far | Offset |
| face-stud-far-3 | Plate stud 3 · far | face-far | Offset |
| face-stud-near-1 | Plate stud 1 · near | face-near | Offset |
| face-stud-near-2 | Plate stud 2 · near | face-near | Offset |
| face-stud-near-3 | Plate stud 3 · near | face-near | Offset |

## Core chamber

| ID | Detail | Parent | Response |
| --- | --- | --- | --- |
| lower-cradle | Lower cradle | chamber | Lift |
| chamber | Chamber arch | — | Lift |
| upper-panel-far | Upper chamber panel · far | chamber | Lift |
| upper-panel-near | Upper chamber panel · near | chamber | Lift |
| lower-panel-far | Lower chamber panel · far | chamber | Lift |
| lower-panel-near | Lower chamber panel · near | chamber | Lift |
| chamber-bolt-far | Chamber fastener · far | lower-panel-far | Turn and lift |
| chamber-bolt-near | Chamber fastener · near | lower-panel-near | Turn and lift |
| bearing-far | Copper bearing · far | chamber | Offset |
| bearing-near | Copper bearing · near | chamber | Offset |
| bearing-arc-far-1 | Bearing arc 1 · far | bearing-far | Offset |
| bearing-arc-far-2 | Bearing arc 2 · far | bearing-far | Offset |
| bearing-arc-far-3 | Bearing arc 3 · far | bearing-far | Offset |
| bearing-arc-far-4 | Bearing arc 4 · far | bearing-far | Offset |
| bearing-arc-far-5 | Bearing arc 5 · far | bearing-far | Offset |
| bearing-arc-far-6 | Bearing arc 6 · far | bearing-far | Offset |
| bearing-arc-near-1 | Bearing arc 1 · near | bearing-near | Offset |
| bearing-arc-near-2 | Bearing arc 2 · near | bearing-near | Offset |
| bearing-arc-near-3 | Bearing arc 3 · near | bearing-near | Offset |
| bearing-arc-near-4 | Bearing arc 4 · near | bearing-near | Offset |
| bearing-arc-near-5 | Bearing arc 5 · near | bearing-near | Offset |
| bearing-arc-near-6 | Bearing arc 6 · near | bearing-near | Offset |
| core-clamp-far-1 | Core support 1 · far | bearing-far | Offset |
| core-clamp-far-2 | Core support 2 · far | bearing-far | Offset |
| core-clamp-far-3 | Core support 3 · far | bearing-far | Offset |
| core-clamp-far-4 | Core support 4 · far | bearing-far | Offset |
| core-clamp-far-5 | Core support 5 · far | bearing-far | Offset |
| core-clamp-far-6 | Core support 6 · far | bearing-far | Offset |
| core-clamp-near-1 | Core support 1 · near | bearing-near | Offset |
| core-clamp-near-2 | Core support 2 · near | bearing-near | Offset |
| core-clamp-near-3 | Core support 3 · near | bearing-near | Offset |
| core-clamp-near-4 | Core support 4 · near | bearing-near | Offset |
| core-clamp-near-5 | Core support 5 · near | bearing-near | Offset |
| core-clamp-near-6 | Core support 6 · near | bearing-near | Offset |
| arch-tab-far-1 | Arch tab 1 · far | upper-panel-far | Offset |
| arch-tab-far-2 | Arch tab 2 · far | upper-panel-far | Offset |
| arch-tab-far-3 | Arch tab 3 · far | upper-panel-far | Offset |
| arch-tab-far-4 | Arch tab 4 · far | upper-panel-far | Offset |
| arch-tab-far-5 | Arch tab 5 · far | upper-panel-far | Offset |
| arch-tab-near-1 | Arch tab 1 · near | upper-panel-near | Offset |
| arch-tab-near-2 | Arch tab 2 · near | upper-panel-near | Offset |
| arch-tab-near-3 | Arch tab 3 · near | upper-panel-near | Offset |
| arch-tab-near-4 | Arch tab 4 · near | upper-panel-near | Offset |
| arch-tab-near-5 | Arch tab 5 · near | upper-panel-near | Offset |
| sink | Heat sink base | chamber | Lift |
| sink-fin-1 | Heat sink fin 1 | sink | Tip and separate |
| sink-fin-2 | Heat sink fin 2 | sink | Tip and separate |
| sink-fin-3 | Heat sink fin 3 | sink | Tip and separate |
| sink-fin-4 | Heat sink fin 4 | sink | Tip and separate |
| sink-fin-5 | Heat sink fin 5 | sink | Tip and separate |
| sink-fin-6 | Heat sink fin 6 | sink | Tip and separate |
| sink-fin-7 | Heat sink fin 7 | sink | Tip and separate |
| sink-fin-8 | Heat sink fin 8 | sink | Tip and separate |
| sink-fin-9 | Heat sink fin 9 | sink | Tip and separate |
| sink-fin-10 | Heat sink fin 10 | sink | Tip and separate |
| sink-fin-11 | Heat sink fin 11 | sink | Tip and separate |
| core | Suspended core | chamber | Chamber reveal and glow |

## Muzzle trim

| ID | Detail | Parent | Response |
| --- | --- | --- | --- |
| muzzle-far | Muzzle trim · far | barrel | Lift |
| muzzle-near | Muzzle trim · near | barrel | Lift |
| port-1 | End socket 1 | barrel | Offset |
| port-2 | End socket 2 | barrel | Offset |
| port-3 | End socket 3 | barrel | Offset |

## Upper rail

| ID | Detail | Parent | Response |
| --- | --- | --- | --- |
| rail-1 | Forward rail tooth 1 | barrel | Tip and separate |
| rail-2 | Forward rail tooth 2 | barrel | Tip and separate |
| rail-3 | Forward rail tooth 3 | barrel | Tip and separate |
| rail-4 | Forward rail tooth 4 | barrel | Tip and separate |
| rail-5 | Forward rail tooth 5 | barrel | Tip and separate |
| rail-6 | Forward rail tooth 6 | barrel | Tip and separate |
| rail-7 | Forward rail tooth 7 | barrel | Tip and separate |
| rail-8 | Forward rail tooth 8 | barrel | Tip and separate |
| rail-9 | Forward rail tooth 9 | barrel | Tip and separate |
| rail-10 | Forward rail tooth 10 | barrel | Tip and separate |
| rail-11 | Forward rail tooth 11 | barrel | Tip and separate |
| rail-12 | Forward rail tooth 12 | barrel | Tip and separate |
| rail-13 | Forward rail tooth 13 | barrel | Tip and separate |
| rear-rail-1 | Rear rail tooth 1 | receiver | Tip and separate |
| rear-rail-2 | Rear rail tooth 2 | receiver | Tip and separate |
| rear-rail-3 | Rear rail tooth 3 | receiver | Tip and separate |
| rear-rail-4 | Rear rail tooth 4 | receiver | Tip and separate |
| rear-rail-5 | Rear rail tooth 5 | receiver | Tip and separate |
| rear-rail-6 | Rear rail tooth 6 | receiver | Tip and separate |
| rear-rail-7 | Rear rail tooth 7 | receiver | Tip and separate |
| rear-rail-8 | Rear rail tooth 8 | receiver | Tip and separate |
| sight | Sight crest | receiver | Lift |
| sight-light | Sight light | sight | Light pulse |
| rail-inlay-far-1 | Rail inlay 1 · far | barrel | Offset |
| rail-inlay-far-2 | Rail inlay 2 · far | barrel | Offset |
| rail-inlay-far-3 | Rail inlay 3 · far | barrel | Offset |
| rail-inlay-near-1 | Rail inlay 1 · near | barrel | Offset |
| rail-inlay-near-2 | Rail inlay 2 · near | barrel | Offset |
| rail-inlay-near-3 | Rail inlay 3 · near | barrel | Offset |

