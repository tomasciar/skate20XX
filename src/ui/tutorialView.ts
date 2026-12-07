import type { createTutorial, TutorialTrack } from './tutorial.ts';
import { saveRideDifficulty, type RideDifficulty } from '../rideDifficulty.ts';

export function createTutorialView(tutorial: ReturnType<typeof createTutorial>, begin: (track: TutorialTrack, restartCourse: boolean) => void, resume: () => void) {
  const entry = document.getElementById('start-tutorial')!;
  const extended = document.getElementById('start-extended')!;
  const invite = document.getElementById('tutorial-invite')!;
  const actions = document.getElementById('tutorial-actions')!;
  const pausedLesson = document.getElementById('paused-lesson')!;
  const pausedCue = document.getElementById('paused-cue')!;
  const skip = document.getElementById('skip-lesson')!;
  const end = document.getElementById('end-tutorial')!;
  const card = document.getElementById('tutorial-card')!;
  const progress = document.getElementById('tutorial-progress')!;
  const title = document.getElementById('tutorial-title')!;
  const body = document.getElementById('tutorial-cue')!;
  const easyToggle = document.getElementById('easy-toggle') as HTMLButtonElement;
  const easyDescription = document.getElementById('easy-description')!;
  const easyPace = document.getElementById('easy-pace')!;
  const savedKey = 'skate20XX.tutorialComplete';
  let finished = false;
  try { finished = localStorage.getItem(savedKey) === '1'; } catch { /* Storage is optional. */ }
  let lastIndex: number | undefined, lastTrack: TutorialTrack | undefined, lastDifficulty: RideDifficulty | undefined, lastCue = '';
  function render() {
    if (tutorial.index !== lastIndex || tutorial.track !== lastTrack || tutorial.difficulty !== lastDifficulty) {
      lastIndex = tutorial.index; lastTrack = tutorial.track; lastDifficulty = tutorial.difficulty;
      if (tutorial.complete && !finished) {
        finished = true;
        try { localStorage.setItem(savedKey, '1'); } catch { /* Remember it for this session. */ }
      }
      entry.textContent = finished ? 'Replay tutorial' : 'Try the tutorial';
      invite.hidden = finished;
      extended.hidden = !finished;
      entry.parentElement!.hidden = tutorial.active;
      actions.hidden = !tutorial.active;
      skip.hidden = tutorial.index === tutorial.count - 1;
      card.hidden = !tutorial.active;
      if (tutorial.active) {
        pausedLesson.textContent = title.textContent = tutorial.title;
        const label = tutorial.track === 'basic' ? 'First run' : 'Extended';
        progress.textContent = `${label} · ${tutorial.index + 1} / ${tutorial.count}`;
      }
      easyToggle.disabled = tutorial.active;
      easyToggle.setAttribute('aria-pressed', String(tutorial.difficulty === 'easy'));
      easyDescription.textContent = tutorial.active ? 'Tutorials use easy mode at 0.6× riding speed.' : '0.6× riding speed and more forgiving landings.';
      easyPace.hidden = tutorial.difficulty !== 'easy' || tutorial.index >= 0;
    }
    if (tutorial.cue !== lastCue) {
      lastCue = tutorial.cue;
      // Only authored lesson text and keyboard keycaps enter these elements.
      body.innerHTML = pausedCue.innerHTML = lastCue;
    }
  }
  function freeRide(difficulty: RideDifficulty) {
    tutorial.freeRide(difficulty);
    saveRideDifficulty(difficulty);
    render();
  }
  entry.addEventListener('click', () => begin('basic', finished));
  extended.addEventListener('click', () => begin('extended', true));
  document.getElementById('finish-extended')!.addEventListener('click', () => begin('extended', tutorial.track === 'extended'));
  document.getElementById('finish-replay')!.addEventListener('click', () => begin('basic', true));
  document.getElementById('restart-tutorial')!.addEventListener('click', () => begin(tutorial.track, true));
  document.getElementById('finish-easy')!.addEventListener('click', () => { freeRide('easy'); resume(); });
  document.getElementById('finish-regular')!.addEventListener('click', () => { freeRide('regular'); resume(); });
  easyToggle.addEventListener('click', () => freeRide(tutorial.difficulty === 'regular' ? 'easy' : 'regular'));
  skip.addEventListener('click', () => {
    tutorial.skip(); render();
    if (skip.hidden) end.focus();
  });
  end.addEventListener('click', () => {
    tutorial.end(); render();
    document.getElementById('start-ride')!.focus();
  });
  render();
  return render;
}
