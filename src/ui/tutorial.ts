import type { PlayerIntent } from '../player/controller.ts';
import type { TrickState } from '../player/tricks/tricks.ts';
import type { AirRotationState } from '../player/movement/airRotation.ts';
import { PUSH_SPEED_LIMIT } from '../player/movement/pump.ts';
import { RIDE_DIFFICULTY, type RideDifficulty } from '../rideDifficulty.ts';

export type TutorialTrack = 'basic' | 'extended';

const basicLessons = [
  { id: 'push', title: 'Push off', cue: 'Hold <kbd>W</kbd> to push. Once you’re rolling, let go and coast.' },
  { id: 'carve', title: 'Carve both ways', cue: 'Steer a little with <kbd>A</kbd> and <kbd>D</kbd>. Try one gentle turn each way.' },
  { id: 'slide', title: 'Slide to slow down', cue: 'Hold <kbd>S</kbd> while rolling to turn the board sideways and slow down.' },
  { id: 'ollie', title: 'Pop an ollie', cue: 'On the ground, hold <kbd>Space</kbd> to crouch. Release it to jump.' },
  { id: 'kickflip', title: 'Land a kickflip', cue: 'Hold <kbd>Space</kbd> for a big ollie. Release, then tap <kbd>Shift</kbd> + <kbd>←</kbd> in the air.' },
] as const;

const extendedLessons = [
  { id: 'manual', title: 'Balance a manual', cue: 'While rolling, hold <kbd>↓</kbd> to lift the nose. Keep it up for half a second, then let go.' },
  { id: 'grab', title: 'Grab the board', cue: 'Charge an ollie with <kbd>Space</kbd> and release. In the air, hold an arrow to grab the board.' },
  { id: 'bodyFlip', title: 'Land a frontflip or backflip', cue: 'Get rolling and charge a full ollie. Release <kbd>Space</kbd>, then tap it again in the air. Hold <kbd>W</kbd> for a frontflip or <kbd>S</kbd> for a backflip.' },
  { id: 'varial', title: 'Land a varial flip', cue: 'Pop a high ollie. Hold <kbd>Shift</kbd> and tap <kbd>←</kbd> and <kbd>↑</kbd> together in the air.' },
  { id: 'combo', title: 'Link two tricks', cue: 'Get rolling and charge a full ollie. In the air, hold <kbd>Shift</kbd>, tap <kbd>←</kbd>, then tap <kbd>→</kbd> as the deck spins.' },
] as const;
const tracks = { basic: basicLessons, extended: extendedLessons };

type Rider = {
  speed: number; airborne: boolean; crashed: boolean; resetCount: number; ollieCount: number;
  pump: { active: boolean; phase: number };
  slide: { active: boolean; amount: number };
  grind: { active: boolean };
  aerial: Pick<AirRotationState, 'active' | 'pitch'>;
};
type Move = Pick<PlayerIntent, 'push' | 'steer' | 'crouchHold' | 'wantSlide'>;
type Tricks = Pick<TrickState, 'active' | 'landed' | 'landedRotation' | 'landings' | 'caught' | 'combo' | 'bail' | 'ground' | 'groundTime' | 'grab' | 'grabTime'>;

export function createTutorial(freeDifficulty: RideDifficulty = 'regular') {
  let track: TutorialTrack = 'basic';
  let lessons: typeof basicLessons | typeof extendedLessons = basicLessons;
  let heldManual = false, heldGrab = false;
  let index = -1, cue = '', waitForPush = false;
  let left = 0, right = 0, slid = false, popped = false;
  let resetCount = 0, ollies = 0, landings = 0;
  function select(next: number) {
    index = next;
    cue = lessons[index]?.cue ?? '';
    left = right = 0;
    slid = popped = waitForPush = heldGrab = heldManual = false;
  }
  function start(rider: Rider, tricks: Tricks, nextTrack: TutorialTrack = 'basic') {
    const pushLimit = PUSH_SPEED_LIMIT * RIDE_DIFFICULTY[difficulty()].travelScale;
    track = nextTrack;
    lessons = tracks[track];
    // A player who opens the tutorial downhill may already be too fast to push.
    select(track === 'basic' && rider.speed > pushLimit ? 1 : 0);
    waitForPush = track === 'basic' && index === 0 && !rider.airborne && !rider.crashed;
    resetCount = rider.resetCount;
    ollies = rider.ollieCount;
    landings = tricks.landings ?? 0;
  }
  function difficulty() { return index >= 0 ? 'easy' : freeDifficulty; }
  function waiting(pushing: boolean, resetting = false) {
    if (pushing) waitForPush = false;
    return index === lessons.length || (waitForPush && !resetting);
  }
  function step(dt: number, rider: Rider, move: Move, tricks: Tricks) {
    if (index < 0 || index === lessons.length) return;
    const lesson = lessons[index]!;
    const sameRun = resetCount === rider.resetCount;
    const tookOff = sameRun && rider.ollieCount > ollies;
    const landedTrick = sameRun && (tricks.landings ?? 0) > landings;
    resetCount = rider.resetCount;
    ollies = rider.ollieCount;
    landings = tricks.landings ?? 0;
    if (!sameRun || rider.crashed || tricks.bail) slid = popped = heldGrab = heldManual = false;
    if (rider.crashed || tricks.bail) {
      if (lesson.id === 'bodyFlip') {
        cue = 'For more airtime, build speed or pop off a ramp. Let go of the flip key as the board comes level.';
        return;
      }
      cue = lesson.id === 'kickflip'
        ? 'On your next jump, charge a full ollie and tap <kbd>Shift</kbd> + <kbd>←</kbd> right after takeoff.'
        : 'You’ll be back on the road in a moment. Try this move again when you’re up.';
      return;
    }

    const riding = !rider.airborne && !rider.grind.active;
    cue = lesson.cue;
    if (lesson.id === 'ollie' && tookOff) popped = true;
    if (!riding && track === 'basic' && lesson.id !== 'kickflip' && !popped) {
      cue = 'Keep the board straight. Try this move when you’re back on the ground.';
      return;
    }
    switch (lesson.id) {
      case 'push':
        if (move.push > 0 && ((rider.pump.active && rider.pump.phase > 0.7) || rider.speed > PUSH_SPEED_LIMIT * RIDE_DIFFICULTY.easy.travelScale)) select(index + 1);
        break;
      case 'carve':
        if (!rider.slide.active && rider.speed > 0.4) {
          if (move.steer < 0) left += dt;
          if (move.steer > 0) right += dt;
        }
        if (left >= 0.05 && right >= 0.05) select(index + 1);
        else if (left >= 0.05) cue = 'Now steer gently right with <kbd>D</kbd>.';
        else if (right >= 0.05) cue = 'Now steer gently left with <kbd>A</kbd>.';
        break;
      case 'slide':
        if (move.wantSlide && rider.slide.amount > 0.2) slid = true;
        if (slid && !move.wantSlide) select(index + 1);
        else if (slid) cue = 'That’s the slide. Release <kbd>S</kbd> to straighten out.';
        break;
      case 'ollie':
        if (popped && riding && !tookOff) select(index + 1);
        else if (popped) cue = 'You’re up. Let the board come down straight.';
        else if (riding && move.crouchHold > 0.9) cue = 'Crouch charged. Release <kbd>Space</kbd> to pop.';
        break;
      case 'manual':
        if (riding && tricks.ground?.manual === 1 && tricks.groundTime >= 0.5 && rider.speed > 0.4) heldManual = true;
        if (!riding) heldManual = false;
        if (heldManual && !tricks.ground) select(index + 1);
        else if (heldManual) cue = 'That’s a manual. Release <kbd>↓</kbd> to set the nose down.';
        break;
      case 'grab':
        if (rider.airborne && tricks.grab && tricks.grabTime >= 0.15) heldGrab = true;
        if (heldGrab && riding) select(index + 1);
        else if (heldGrab) cue = 'Grab caught. Let go of the arrow and ride out the landing.';
        else if (rider.airborne) cue = 'Reach for the deck. Hold any arrow for a moment.';
        break;
      case 'bodyFlip':
        if (sameRun && (tricks.landedRotation === 'Frontflip' || tricks.landedRotation === 'Backflip')) {
          select(index + 1);
        } else if (rider.airborne) {
          if (Math.abs(rider.aerial.pitch) >= 0.85 * 2 * Math.PI) cue = 'Let go as the board comes level and ride out the landing.';
          else if (rider.aerial.active) cue = 'Hold <kbd>W</kbd> to flip forward or <kbd>S</kbd> to flip backward. Let go as the board comes level.';
          else cue = 'Tap <kbd>Space</kbd> for flip mode, then hold <kbd>W</kbd> or <kbd>S</kbd> to rotate.';
        }
        break;
      case 'kickflip':
      case 'varial':
        if (landedTrick && tricks.landed?.some(trick => trick.id === lesson.id)) {
          select(index + 1);
        } else if (rider.airborne) {
          const flipping = tricks.active?.id === lesson.id || (tricks.combo.length && tricks.caught?.some(trick => trick.id === lesson.id));
          if (flipping) cue = 'Release the keys and let the deck finish rotating before you land.';
          else cue = lesson.id === 'kickflip' ? 'Hold <kbd>Shift</kbd> and tap <kbd>←</kbd> once.'
            : 'Hold <kbd>Shift</kbd> and tap <kbd>←</kbd> and <kbd>↑</kbd> together, then release.';
        } else if (lesson.id === 'kickflip' && move.crouchHold > 0.9) {
          cue = 'Release <kbd>Space</kbd> to pop. As you lift off, tap <kbd>Shift</kbd> + <kbd>←</kbd>.';
        }
        break;
      case 'combo':
        if (landedTrick && (tricks.landed?.length ?? 0) >= 2) select(index + 1);
        else if (rider.airborne) {
          if (tricks.combo.length >= 2 || (tricks.combo.length === 1 && tricks.active)) cue = 'Second trick in. Release the keys and line up the landing.';
          else if (tricks.active || tricks.combo.length) cue = 'Keep <kbd>Shift</kbd> down and tap <kbd>→</kbd> to queue a heelflip.';
          else cue = 'Hold <kbd>Shift</kbd> and tap <kbd>←</kbd> to start the kickflip.';
        }
        break;
    }
  }
  return {
    start, step, waiting,
    get track() { return track; },
    get title() { return lessons[index]?.title ?? ''; },
    get count() { return lessons.length; },
    get difficulty() { return difficulty(); },
    freeRide(choice: RideDifficulty) { freeDifficulty = choice; select(-1); },
    get index() { return index; },
    get cue() { return cue; },
    get active() { return index >= 0 && index < lessons.length; },
    get complete() { return index === lessons.length; },
    skip() { if (index >= 0 && index < lessons.length - 1) select(index + 1); },
    end() { select(-1); },
  };
}
