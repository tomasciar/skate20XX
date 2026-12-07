import type { EditionSettings } from './editionSettings.ts';

export const gameEdition: EditionSettings = {
  course: 'nyc',
  rider: 'tony-stock',
  board: 'ramp-yellow',
  loadoutStoragePrefix: 'skate20XX.ramp',
  name: 'Ramp edition',
  accent: '#e4f222',
  boost: {paint: 0x5545b2, trail: 0x9582ff, core: 0xf2ecff},
  bootLeather: 0x484779,
  timeTrial: { name: 'Beat Eric’s time', metres: 250, seconds: 7.5 },
};
