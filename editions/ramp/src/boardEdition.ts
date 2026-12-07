import type { BoardBrush } from './boards.ts';

import { paintRampBoard, solar, ink } from './boardFinish.ts';

export const editionBoards = [{
  id: 'ramp-yellow', name: 'Ramp Yellow', description: 'Solar yellow grip and wheels with black Ramp prints',
  deck: solar, accent: solar, wheels: solar, ink, paintFinish: paintRampBoard,
}] as const;

export function boardShapeId(_id: string) { return 'hardware'; }
export function paintEditionBoard(_id: string, _colors: unknown, _brush: BoardBrush) {}
