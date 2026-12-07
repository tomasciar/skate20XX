import {BASE_BUILD} from './buildDefaults.ts';
import type {CharacterPalette} from './catalog.ts';

export const editionRiders = [
  {id: 'tony-stock', name: 'Tony Stock', modelName: 'Tony Hawk as Tony Stock'},
  {id: 'bam-margera', name: 'Bam Margera'},
  {id: 'eric-glyman', name: 'Eric Glyman'},
  {id: 'veeral-patel', name: 'Veeral Patel'},
] as const;
export type GuestId = typeof editionRiders[number]['id'];

function clothes(skin: number, hair: number, shirt: number, pants: number, shoes: number, accent: number, arms = shirt): CharacterPalette {
  return {skin, hair, shirt, pants, shoes, accent, arms, sleeves: shirt, helmet: hair, gloves: skin, knees: pants};
}

export const editionPalettes = {
  'tony-stock': clothes(0xe0ae8d, 0x765a43, 0x2e3544, 0x343946, 0x23282f, 0xa13648),
  'bam-margera': clothes(0xd7a38a, 0x382a26, 0x28272d, 0x4b4d52, 0x27252c, 0xbb90b0, 0xd7a38a),
  'eric-glyman': clothes(0xd7a687, 0x352c26, 0x6c8796, 0x353d41, 0xe7e4d9, 0x33494f),
  'veeral-patel': clothes(0xbb825e, 0x29242a, 0x344a3d, 0x394958, 0xd4d2bf, 0xe7c873),
} satisfies Record<GuestId, CharacterPalette>;

export const editionBuilds = {
  'tony-stock': {...BASE_BUILD, bodyScale: 1.055, chestWidth: .95, chestDepth: .64, thigh: .96, shin: .93, shoulderSpan: .97},
  'bam-margera': {...BASE_BUILD, chestWidth: 1.11, chestDepth: .74, upperarm: 1.09, thigh: 1.12, shin: 1.16, pelvisWidth: 1.06},
  'eric-glyman': {...BASE_BUILD, bodyScale: 1.025, chestWidth: 1.06, chestDepth: .71, shoulderSpan: 1.03, thigh: 1.02},
  'veeral-patel': {...BASE_BUILD, chestWidth: .98, chestDepth: .67, upperarm: .97, pelvisWidth: .98},
} satisfies Record<GuestId, typeof BASE_BUILD>;

export const hasHeldWeapons = false;
export function characterHasShorts(_id: string) { return false; }
export function characterHasCartoonHands(_id: string) { return false; }
