import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameEdition } from '../src/gameEdition.ts';
import { CHARACTERS, loadCharacter, saveCharacter } from '../src/characters.ts';
import { BOARD_STYLES, boardTexture, loadBoardStyle, saveBoardStyle } from '../src/boards.ts';
import { loadRideMode, saveRideMode } from '../src/mode.ts';
import { createTimeTrial } from '../src/timeTrial.ts';
import * as THREE from 'three';
import { rooftopBillboard } from '../src/world/props/editionBillboard.ts';
import { batchChunk } from '../src/world/rendering/batching.ts';
import { createWorldAppearance } from '../src/world/rendering/appearance.ts';
import { createSkaterVisual } from '../src/player/visuals/skaterVisual.ts';
import { characterPalette } from '../src/player/characters/catalog.ts';

test('invite opens in New York with Tony Stock and the yellow deck', () => {
  assert.equal(gameEdition.course, 'nyc');
  const blank = {getItem: () => null, setItem() {}};
  assert.equal(loadCharacter(blank, gameEdition.rider), 'tony-stock');
  assert.equal(loadBoardStyle(blank, gameEdition.board), 'ramp-yellow');
  assert.deepEqual(new Set(CHARACTERS.map(r => r.id)), new Set(['boy','girl','tony-stock','bam-margera','eric-glyman','veeral-patel']));
  assert.equal(BOARD_STYLES.length, 6);
  for (const grip of [true, false]) {
    const data = boardTexture('ramp-yellow', grip).image.data;
    let yellow = 0, ink = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === 228 && data[i+1] === 242 && data[i+2] === 34) yellow++;
      if (data[i] === 12 && data[i+1] === 10 && data[i+2] === 8) ink++;
    }
    assert.equal(yellow + ink, data.length / 4);
    assert.ok(yellow > ink && ink > 100);
  }
});

test('the city time trial finishes at the line and a restart clears a bail', () => {
  const trial = createTimeTrial(gameEdition.timeTrial!);
  trial.step(10, 200, false);
  trial.step(4, 300, false);
  assert.match(trial.label(), /12.00s · 4.50s behind/);
  trial.step(2, 340, true);
  assert.match(trial.label(), /12.00s/);
  trial.reset();
  trial.step(1, 1, true);
  assert.match(trial.label(), /Bailed/);
  trial.reset();
  assert.match(trial.label(), /250 m left/);
});

test('the rooftop rotation reuses three weatherproof posters as blocks stream past', t => {
  const context = new Proxy({}, {get: () => () => {}});
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {configurable:true, value:{createElement: () => ({getContext: () => context})}});
  t.after(() => original ? Object.defineProperty(globalThis, 'document', original) : Reflect.deleteProperty(globalThis, 'document'));
  const posters = Array.from({length:6}, (_, i) => {
    const sign = rooftopBillboard(i);
    assert.equal(sign.userData.collision, false);
    const panel = sign.children.find(child => child instanceof THREE.Mesh && child.material.map) as THREE.Mesh<THREE.BoxGeometry,THREE.MeshBasicMaterial>;
    assert.ok(panel);
    assert.equal(panel.material.map!.colorSpace, THREE.SRGBColorSpace);
    assert.equal(panel.material.map!.generateMipmaps, true);
    assert.equal(panel.material.map!.minFilter, THREE.LinearMipmapLinearFilter);
    assert.equal(panel.material.userData.surface, 'obstacle');
    // A second, almost coplanar front underneath the print aliases into the same depth samples on approach.
    const appearance = createWorldAppearance();
    for (const _step of batchChunk(sign, appearance)) {}
    for (const season of ['summer', 'winter'] as const) {
      appearance.setSeason(season, sign);
      const ray = new THREE.Raycaster(new THREE.Vector3(2, 3.7, 220), new THREE.Vector3(0, 0, -1));
      const hits = ray.intersectObject(sign);
      assert.equal(hits.length, 1);
      assert.equal((hits[0].object as THREE.Mesh).material, panel.material);
    }
    return panel.material;
  });
  assert.equal(new Set(posters).size, 3);
  assert.deepEqual(posters.slice(0, 3), posters.slice(3));
});

test('switching modes swaps indigo snowboard leather back to the selected skater’s shoes', () => {
  const visual = createSkaterVisual('snowboard', 'tony-stock', 'ramp-yellow');
  const foot = visual.root.getObjectByName('foot-1')!;
  const boot = foot.children.find(child => child.userData.rideSkin === 'snowboard')!;
  const upper = boot.children.find(child => child instanceof THREE.Mesh && !child.material.userData.boardSurface) as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
  assert.ok(upper);
  for (const rider of ['tony-stock', 'bam-margera'] as const) {
    visual.setCharacter(rider);
    visual.setMode('snowboard');
    assert.ok(boot.visible);
    assert.equal(upper.material.color.getHex(), 0x484779);
    visual.setMode('skate');
    assert.equal(boot.visible, false);
    assert.equal(upper.material.color.getHex(), characterPalette(rider, 'skate').shoes);
  }
});

test('the Ramp loadout is independent of the public game on the same origin', () => {
  const publicSave = {'skate20XX.character':'girl', 'skate20XX.boardStyle':'neon', 'skate20XX.rideMode':'snowboard'};
  const values = new Map(Object.entries(publicSave));
  const storage = {getItem:(key:string) => values.get(key) ?? null, setItem:(key:string, value:string) => {values.set(key,value);}};
  assert.equal(loadCharacter(storage,gameEdition.rider), 'tony-stock');
  assert.equal(loadBoardStyle(storage,gameEdition.board), 'ramp-yellow');
  assert.equal(loadRideMode(storage), 'skate');
  saveCharacter('bam-margera', storage);
  saveBoardStyle('classic', storage);
  saveRideMode('snowboard', storage);
  assert.equal(loadCharacter(storage), 'bam-margera');
  assert.equal(loadBoardStyle(storage), 'classic');
  assert.equal(loadRideMode(storage), 'snowboard');
  for (const [key,value] of Object.entries(publicSave)) assert.equal(values.get(key), value);
});
