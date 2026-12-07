import type { BoardStyleId } from './boards.ts';
import type { CharacterId } from './characters.ts';
import type { CourseStyle } from './world/config.ts';

export type EditionSettings = {
  course: CourseStyle;
  rider: CharacterId;
  board: BoardStyleId;
  loadoutStoragePrefix?: string;
  name?: string;
  accent?: string;
  boost?: { paint: number; trail: number; core: number };
  bootLeather?: number;
  timeTrial?: { name: string; metres: number; seconds: number };
};
