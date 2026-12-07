import type { EditionSettings } from './editionSettings.ts';

export function createTimeTrial(trial: NonNullable<EditionSettings['timeTrial']>) {
  let elapsed = 0;
  let previousDistance = 0;
  let state: 'riding' | 'finished' | 'bailed' = 'riding';
  function reset() {
    elapsed = previousDistance = 0;
    state = 'riding';
  }
  function step(dt: number, distance: number, crashed: boolean) {
    if (state !== 'riding') return;
    if (crashed) { state = 'bailed'; return; }
    if (distance >= trial.metres) {
      elapsed += dt * Math.max(0, (trial.metres - previousDistance) / (distance - previousDistance));
      state = 'finished';
    } else elapsed += dt;
    previousDistance = distance;
  }
  function label() {
    if (state === 'bailed') return 'Bailed · Tab to retry';
    if (state === 'finished') {
      const lead = trial.seconds - elapsed;
      return `${elapsed.toFixed(2)}s · ${Math.abs(lead).toFixed(2)}s ${lead >= 0 ? 'ahead' : 'behind'} · Tab to retry`;
    }
    return `${trial.name} · ${elapsed.toFixed(1)}s / ${trial.seconds}s · ${Math.max(0, Math.ceil(trial.metres - previousDistance))} m left`;
  }
  return { step, reset, label };
}
