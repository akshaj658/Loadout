import { projects } from './projects';

export type CoreOrientation = { pitch: number; yaw: number; roll: number };

export type CorePreview = {
  element: HTMLButtonElement | null;
  shown: CoreOrientation;
  target: CoreOrientation;
  hoverX: number;
  hoverY: number;
  hovered: boolean;
  held: boolean;
};

export function createCorePreviews(): CorePreview[] {
  return projects.map((_, i) => {
    const initial = { pitch: [.26, .36, .17][i], yaw: [-.55, -.28, -.68][i], roll: [-.22, -.16, -.26][i] };
    return { element: null, shown: { ...initial }, target: { ...initial }, hoverX: 0, hoverY: 0, hovered: false, held: false };
  });
}
