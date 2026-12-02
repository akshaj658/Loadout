import type gsap from 'gsap';

export const assemblyKeys = ['crown', 'cradle', 'forebody', 'stock', 'core'] as const;
export type Assembly = typeof assemblyKeys[number];
export const seated = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0 };
export type AssemblyPose = typeof seated;
const poseFields = ['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const;
const shotFields = ['pitch', 'yaw', 'roll', 'framing', 'opening', 'idle', 'exit'] as const;
type Shot = Record<typeof shotFields[number], number>;

export function createScrollPose() {
  return {
    shot: { pitch: .23, yaw: -.67, roll: .34, framing: 0, opening: 1, idle: 1, exit: 0 } as Shot,
    crown: { ...seated }, cradle: { ...seated },
    forebody: { ...seated }, stock: { ...seated }, core: { ...seated },
  };
}
export type ScrollPose = ReturnType<typeof createScrollPose>;

export function copyScrollPose(output: ScrollPose, from: ScrollPose) {
  Object.assign(output.shot, from.shot);
  for (const key of assemblyKeys) Object.assign(output[key], from[key]);
}

export function blendScrollPose(output: ScrollPose, from: ScrollPose, to: ScrollPose, weight: number) {
  if (weight <= 0 || weight >= 1) {
    copyScrollPose(output, weight <= 0 ? from : to);
    return;
  }
  for (const field of shotFields) {
    output.shot[field] = from.shot[field] + (to.shot[field] - from.shot[field]) * weight;
  }
  for (const key of assemblyKeys) {
    for (const field of poseFields) {
      output[key][field] = from[key][field] + (to[key][field] - from[key][field]) * weight;
    }
  }
}

export const storyBeats = [
  { at: 0, name: 'Equipped collectible' },
  { at: .08, name: 'Banking turn' },
  { at: .26, name: 'Chamber alignment' },
  { at: .35, name: 'Armor release' },
  { at: .52, name: 'Suspended core' },
  { at: .64, name: 'Reassembly' },
  { at: .82, name: 'Equipped collectible' },
] as const;

type Cue<T> = { from: number; to: number; pose: Partial<T>; ease?: string };
const shot: Cue<Shot>[] = [
  { from: .035, to: .17, pose: { yaw: -.32, roll: .47, pitch: .09, framing: .16, opening: .25, idle: .24 }, ease: 'sine.in' },
  { from: .17, to: .27, pose: { yaw: -.055, roll: .06, pitch: -.045, framing: .34, opening: 0, idle: 0 }, ease: 'sine.out' },
  { from: .28, to: .45, pose: { yaw: .23, roll: -.115, pitch: .14, framing: .55 } },
  { from: .64, to: .81, pose: { yaw: .58, roll: .34, pitch: .26, framing: .18 } },
  // Settle into a deliberate final three-quarter pose once reassembly completes.
  { from: .81, to: .91, pose: { yaw: .43, roll: .24, pitch: .19, framing: .10, idle: 0 }, ease: 'power2.out' },
  // Compose the assembled weapon for the upcoming handoff while keeping the hero focal.
  { from: .91, to: 1, pose: { exit: 1 }, ease: 'sine.inOut' },
];
const assemblies: Record<Assembly, Cue<AssemblyPose>[]> = {
  crown: [
    { from: .345, to: .41, pose: { y: .25, z: .13 } },
    { from: .41, to: .54, pose: { x: -.12, y: .88, z: .16, pitch: .13, yaw: -.11, roll: .10 } },
    { from: .70, to: .78, pose: { ...seated, y: .20, z: .12 } },
    { from: .78, to: .83, pose: { ...seated }, ease: 'power2.out' },
  ],
  cradle: [
    { from: .37, to: .43, pose: { y: -.21, z: .08 } },
    { from: .43, to: .55, pose: { x: .15, y: -.74, z: .22, pitch: -.15, yaw: .10, roll: -.105 } },
    { from: .68, to: .76, pose: { ...seated, y: -.18, z: .08 } },
    { from: .76, to: .81, pose: { ...seated }, ease: 'power2.out' },
  ],
  stock: [
    { from: .37, to: .49, pose: { x: -1.04, y: .05, z: -.24, pitch: .05, yaw: -.14, roll: .12 } },
    { from: .64, to: .77, pose: { ...seated }, ease: 'power2.inOut' },
  ],
  forebody: [
    { from: .39, to: .52, pose: { x: .90, y: .07, z: -.21, pitch: -.08, yaw: .12, roll: -.10 } },
    { from: .66, to: .79, pose: { ...seated }, ease: 'power2.inOut' },
  ],
  core: [
    { from: .47, to: .535, pose: { z: .67 }, ease: 'sine.in' },
    { from: .535, to: .60, pose: { x: .03, y: .49, z: 1.22, roll: -.18 }, ease: 'sine.out' },
    { from: .62, to: .695, pose: { ...seated, z: .67 }, ease: 'sine.in' },
    { from: .695, to: .755, pose: { ...seated }, ease: 'sine.out' },
  ],
};

export function buildScrollStory(timeline: gsap.core.Timeline, pose: ScrollPose) {
  function addTrack<T extends object>(target: T, cues: Cue<T>[]) {
    for (const { from, to, pose, ease = 'sine.inOut' } of cues) {
      timeline.to(target, { ...pose, duration: to - from, ease }, from);
    }
  }
  for (const beat of storyBeats) timeline.addLabel(beat.name, beat.at);
  addTrack(pose.shot, shot);
  for (const key of assemblyKeys) addTrack(pose[key], assemblies[key]);
}
