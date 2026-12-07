import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { createInput } from '../src/input.ts';
import { createController } from '../src/player/controller.ts';
import { createBoardPlayer } from '../src/player/board.ts';
import { createTrickSystem } from '../src/player/tricks/tricks.ts';
import { createTutorial } from '../src/ui/tutorial.ts';
import { gameEdition } from '../src/gameEdition.ts';
import { createRamp } from '../src/world/ramp.ts';

const dt = 1 / 120;
const canvasContext = new Proxy({}, { get: () => () => {} });
Object.assign(globalThis, {
  document: { createElement: () => ({getContext: () => canvasContext}) },
  window: Object.assign(new EventTarget(), {performance}),
});

for (const course of ['classic', 'nyc'] as const) for (const mode of ['skate', 'snowboard'] as const) {
  test(`${mode} can finish both tutorials with the displayed keys on ${course}`, async () => {
    await RAPIER.init();
    const world = new RAPIER.World({x: 0, y: -18, z: 0});
    world.timestep = dt;
    const scene = new THREE.Scene();
    const ramp = createRamp(scene, world, {course, mode});
    const player = createBoardPlayer(scene, world, ramp, mode, gameEdition.rider, gameEdition.board);
    const input = createInput(), controller = createController(), tricks = createTrickSystem(), guide = createTutorial();
    const key = (type: 'keydown' | 'keyup', code: string) => {
      window.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code }));
    };
    function tick() {
      input.beginFrame();
      const move = controller.update(input.state, dt, player.airborne, player.canOllie);
      tricks.setGround(move.groundDX ?? 0, move.groundDY ?? 0, !player.airborne && !player.slide.active && !move.wantSlide, undefined, move.grabPress);
      tricks.setGrab(move.grabDX, move.grabDY, move.grabModifier, player.airborne, undefined, move.grabPress);
      if (move.flickReady) tricks.tryFlick(move.flickDX, move.flickDY, player.airborne);
      tricks.holdFlick(move.flickHoldDX ?? 0, move.flickHoldDY ?? 0);
      player.update(dt, move, tricks.state, guide.difficulty);
      input.consume();
      if (tricks.state.bail) tricks.clearBail();
      if (!player.crashed) tricks.update(dt, !player.airborne || player.grind.active, player.uprightDot, player.speed, guide.difficulty);
      world.step();
      player.sync(false);
      guide.step(dt, player, move, tricks.state);
    }
    function ticks(count: number) { for (let i = 0; i < count; i++) tick(); }
    function until(predicate: () => boolean, max: number) {
      for (let i = 0; i < max && !predicate(); i++) tick();
      assert.ok(predicate(), `stuck on lesson ${guide.index + 1}: ${guide.cue}`);
    }
    try {
      world.step();
      scene.updateMatrixWorld(true);
      ticks(90);
      guide.start(player, tricks.state);
      assert.equal(guide.index, 0);
      assert.equal(guide.waiting(false), true);
      key('keydown', 'KeyW');
      assert.equal(guide.waiting(input.state.push), false);
      until(() => guide.index === 1, 120);
      key('keyup', 'KeyW');
      key('keydown', 'KeyA'); ticks(12); key('keyup', 'KeyA');
      key('keydown', 'KeyD'); ticks(12); key('keyup', 'KeyD');
      assert.equal(guide.index, 2);
      key('keydown', 'KeyS'); ticks(35); assert.equal(guide.index, 2);
      key('keyup', 'KeyS'); tick(); assert.equal(guide.index, 3);
      key('keydown', 'Space'); ticks(45); key('keyup', 'Space');
      until(() => guide.index === 4, 500);
      until(() => player.canOllie, 120);
      key('keydown', 'Space'); ticks(45); key('keyup', 'Space');
      until(() => player.airborne, 60);
      assert.equal(guide.waiting(false), false);
      ticks(5);
      key('keydown', 'ShiftLeft'); key('keydown', 'ArrowLeft'); tick();
      key('keyup', 'ArrowLeft'); key('keyup', 'ShiftLeft');
      assert.equal(guide.complete, false, 'starting the trick is only half the lesson');
      until(() => guide.complete, 500);
      assert.equal(tricks.state.landed?.[0]?.id, 'kickflip');
      assert.equal(guide.waiting(false), true, 'the finish screen waits for a choice');
      guide.start(player, tricks.state, 'extended');
      assert.equal(guide.difficulty, 'easy');
      key('keydown', 'ArrowDown');
      until(() => tricks.state.groundTime >= 0.51, 500);
      key('keyup', 'ArrowDown'); tick();
      assert.equal(guide.index, 1);
      // A deliberate restart should retain the advanced lesson and its difficulty.
      key('keydown', 'Tab'); tick(); key('keyup', 'Tab'); ticks(30);
      assert.equal(guide.index, 1);
      function ollie() {
        until(() => player.canOllie, 420);
        key('keydown', 'Space'); ticks(45); key('keyup', 'Space');
        until(() => player.airborne, 60);
      }
      ollie();
      key('keydown', 'ArrowUp'); ticks(26); key('keyup', 'ArrowUp');
      until(() => guide.index === 2, 500);
      assert.equal(guide.title, 'Land a frontflip or backflip');
      // Build enough speed for a full rotation, then follow the midair prompts.
      key('keydown', 'KeyW');
      until(() => player.speed >= 14, 1200);
      key('keyup', 'KeyW');
      ollie();
      assert.match(guide.cue, /flip mode/);
      key('keydown', 'Space'); tick(); key('keyup', 'Space');
      assert.ok(player.aerial.active);
      const flipKey = mode === 'skate' ? 'KeyW' : 'KeyS';
      key('keydown', flipKey);
      until(() => guide.cue.startsWith('Let go'), 180);
      assert.equal(guide.index, 2, 'the rotation must land to count');
      key('keyup', flipKey);
      until(() => guide.index === 3, 160);
      assert.equal(tricks.state.landedRotation, mode === 'skate' ? 'Frontflip' : 'Backflip');
      tick();
      assert.equal(tricks.state.landedRotation, null, 'the touchdown is reported once');
      ollie();
      key('keydown', 'ShiftLeft'); key('keydown', 'ArrowLeft'); key('keydown', 'ArrowUp'); tick();
      key('keyup', 'ArrowLeft'); key('keyup', 'ArrowUp'); key('keyup', 'ShiftLeft');
      until(() => guide.index === 4, 500);
      ollie();
      key('keydown', 'ShiftLeft'); key('keydown', 'ArrowLeft'); tick(); key('keyup', 'ArrowLeft');
      ticks(18);
      key('keydown', 'ArrowRight'); tick(); key('keyup', 'ArrowRight'); key('keyup', 'ShiftLeft');
      until(() => guide.complete, 500);
      assert.deepEqual(tricks.state.landed?.map(trick => trick.id), ['kickflip', 'heelflip']);
      guide.freeRide('easy');
      assert.equal(guide.active, false); assert.equal(guide.difficulty, 'easy');
      guide.freeRide('regular');
      assert.equal(guide.difficulty, 'regular');
      player.reset(ramp.spawn);
      controller.reset(); tricks.reset();
      guide.start(player, tricks.state, 'basic');
      assert.equal(guide.index, 0, 'replay starts with the push lesson');
      assert.ok(guide.waiting(false));
      key('keydown', 'KeyW');
      assert.equal(guide.waiting(input.state.push), false);
      until(() => guide.index === 1, 240);
      key('keyup', 'KeyW');
    } finally {
      input.dispose();
      world.free();
    }
  });
}

test('retries retain the lesson and stale landings cannot finish a replay', () => {
  const guide = createTutorial(), tricks = createTrickSystem().state;
  const player = {speed: 0, crashed: false, airborne: false, resetCount: 1, ollieCount: 0,
    pump: {active: false, phase: 0}, slide: {active: false, amount: 0}, grind: {active: false},
    aerial: {active: false, pitch: 0}};
  const move = {push: 0, steer: 0, crouchHold: 0};
  tricks.landings = 1; tricks.landed = [{id:'kickflip', spins:1}];
  guide.start(player, tricks);
  guide.skip(); guide.skip(); guide.skip();
  guide.step(dt, {...player, airborne:true, ollieCount:1}, move, tricks);
  guide.step(dt, {...player, crashed:true}, move, tricks);
  player.resetCount++;
  guide.step(dt, player, move, tricks);
  assert.equal(guide.index, 3);
  guide.skip();
  guide.step(dt, player, move, tricks);
  assert.equal(guide.complete, false);
  guide.end();
  assert.equal(guide.difficulty, 'regular');
  guide.start({...player, speed:80}, tricks);
  assert.equal(guide.index, 1, 'join a fast run at the first carve');

  guide.freeRide('easy');
  guide.start(player, tricks, 'extended');
  guide.skip(); guide.skip();
  tricks.lastLanded = 'Frontflip';
  for (const landedRotation of [null, 'Barrel Roll', 'Corkscrew'] as const) {
    guide.step(dt, player, move, {...tricks, landedRotation});
    assert.equal(guide.index, 2, 'only a new frontflip or backflip counts');
  }
  guide.step(dt, player, move, {...tricks, landedRotation: 'Backflip', bail: true});
  assert.equal(guide.index, 2, 'a bail cannot clear the lesson');
  guide.skip(); guide.skip();
  for (let i=0; i<2; i++) {
    tricks.landings++;
    guide.step(dt, player, move, tricks);
    assert.equal(guide.complete, false, 'two separate jumps are not one combo');
  }
  guide.end();
  assert.equal(guide.difficulty, 'easy', 'leaving a tutorial restores the chosen free ride difficulty');
});
