import type gsap from 'gsap';

export const assemblyKeys = ['crown', 'cradle', 'forebody', 'stock', 'core'] as const;
export type Assembly = typeof assemblyKeys[number];
export const seated = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0 };
export type AssemblyPose = typeof seated;
const poseFields = ['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const;
const shotFields = ['pitch', 'yaw', 'roll', 'framing', 'opening', 'idle', 'progress'] as const;
type Shot = Record<typeof shotFields[number], number>;

export function createScrollPose() {
  return {
    shot: { pitch: .23, yaw: -.67, roll: .34, framing: 0, opening: 1, idle: 1, progress: 0 } as Shot,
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
  { at: .20, name: 'Chamber alignment' },
  { at: .40, name: 'Containment release' },
  { at: .60, name: 'Event horizon' },
  { at: .80, name: 'Project loadout' },
] as const;

export function buildScrollStory(timeline: gsap.core.Timeline, pose: ScrollPose) {
  for (const beat of storyBeats) timeline.addLabel(beat.name, beat.at);
  timeline
    .to(pose.shot, { progress: 1, ease: 'none', duration: 1 }, 0)
    .to(pose.shot, { pitch: -.06, yaw: -.15, roll: .09, framing: 1, opening: 0, idle: 0, ease: 'sine.inOut', duration: .20 }, 0)
    .to(pose.shot, { pitch: 0, yaw: 0, roll: 0, ease: 'sine.inOut', duration: .20 }, .20)
    .to(pose.crown, { y: .22, z: .12, roll: .045, duration: .10, ease: 'power2.inOut' }, .20)
    .to(pose.cradle, { y: -.19, z: .09, roll: -.04, duration: .10, ease: 'power2.inOut' }, .215)
    .to(pose.core, { z: .58, duration: .19, ease: 'sine.inOut' }, .245);
}
