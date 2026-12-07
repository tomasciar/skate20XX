import { Shape } from 'three';
import type { BoardBrush } from './boards.ts';
export const solar = 0xe4f222;
export const ink = 0x0c0a08;

// Ramp's two-piece logomark, from https://github.com/homarr-labs/dashboard-icons/blob/main/svg/ramp.svg
const lip = new Shape();
lip.moveTo(69.5, 58.7);
lip.lineTo(69.5, 59);
lip.lineTo(31.6, 59);
lip.lineTo(31.6, 58.7);
lip.bezierCurveTo(37.1, 55.6, 40.8, 52.5, 44.2, 49.2);
lip.lineTo(59.8, 49.2);
lip.closePath();

const sweep = new Shape();
sweep.moveTo(60.2, 9.4);
sweep.lineTo(50.6, 0);
sweep.lineTo(50.3, 0);
sweep.bezierCurveTo(50.3, 0, 50.5, 17.5, 34.3, 33.5);
sweep.bezierCurveTo(18.5, 49.1, 0, 49.2, 0, 49.2);
sweep.lineTo(0, 49.5);
sweep.lineTo(9.8, 59);
sweep.bezierCurveTo(9.8, 59, 28.1, 59.2, 44.2, 43.3);
sweep.bezierCurveTo(60.3, 27.6, 60.2, 9.4, 60.2, 9.4);
sweep.closePath();

export const rampMark = [sweep, lip].map(shape => shape.getPoints(16));

export function paintRampBoard(grip: boolean, brush: BoardBrush) {
  brush.rect(0, 0, 1, 1, solar);
  const width = grip ? 0.60 : 0.86;
  for (const path of rampMark) {
    brush.polygon(path.map(({x, y}) => [
      0.5 + (x / 69.5 - 0.5) * width,
      0.5 + (y - 29.5) / 69.5 * width / 4,
    ]), ink);
  }
}
