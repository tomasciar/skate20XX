import type { RideMode } from '../mode.ts';
import type { TutorialTrack } from './tutorial.ts';

/** Keep setup and its subpages out of the riding input path. Only an explicit drop-in starts the clock. */
export function createSessionMenu(start: () => void, pause: () => void) {
  const overlay = document.getElementById('overlay')!;
  const hud = document.getElementById('hud')!;
  const canvas = document.getElementById('game')!;
  const setup = document.getElementById('setup-screen')!;
  const finish = document.getElementById('tutorial-finish')!;
  const startButton = document.getElementById('start-ride') as HTMLButtonElement;
  const startLabel = document.getElementById('start-label')!;
  const loadout = document.getElementById('loadout') as HTMLFieldSetElement;
  const preferences = document.getElementById('preferences') as HTMLFieldSetElement;
  let started = false;
  let setupScroll = 0;
  let page: HTMLElement = setup;
  let opener: HTMLButtonElement | undefined;
  canvas.inert = true;

  function openOverlay() {
    canvas.inert = true;
    hud.hidden = true;
    overlay.hidden = false;
    overlay.scrollTop = 0;
  }

  function back() {
    if (page === setup) return;
    page.hidden = true;
    setup.hidden = false;
    page = setup;
    overlay.scrollTop = setupScroll;
    opener?.focus({preventScroll:true});
  }
  for (const name of ['controls', 'options']) {
    const button = document.getElementById('open-' + name) as HTMLButtonElement;
    const section = document.getElementById(name + '-screen')!;
    button.addEventListener('click', () => {
      opener = button;
      setupScroll = overlay.scrollTop;
      setup.hidden = true;
      page = section;
      page.hidden = false;
      overlay.scrollTop = 0;
      page.querySelector<HTMLElement>('h2')!.focus({preventScroll:true});
    });
    section.querySelector('[data-back]')!.addEventListener('click', back);
  }

  // Native pickers can keep :focus-visible after a mouse or touch selection.
  loadout.addEventListener('pointerdown', () => { loadout.dataset.pointerFocus = ''; });
  startButton.addEventListener('click', start);
  document.getElementById('pause-ride')!.addEventListener('click', pause);
  window.addEventListener('keydown', event => {
    if (!overlay.hidden) delete loadout.dataset.pointerFocus;
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!overlay.hidden && page === finish) return;
    if (event.code === 'Escape') {
      if (overlay.hidden) pause();
      else if (page !== setup) back();
      else if (started) start();
      else return;
      event.preventDefault();
    }
    if (event.code === 'Enter' && !overlay.hidden && page === setup && !startButton.disabled &&
        !(event.target instanceof Element && event.target.closest('button,input,select,textarea,a'))) {
      event.preventDefault();
      start();
    }
  });

  return {
    get showsSetup() { return !overlay.hidden && page === setup; },
    ready() {
      loadout.disabled = preferences.disabled = startButton.disabled = false;
      (document.getElementById('start-tutorial') as HTMLButtonElement).disabled = false;
      (document.getElementById('start-extended') as HTMLButtonElement).disabled = false;
      startLabel.textContent = 'Drop in';
    },
    ride() {
      started = true;
      if (page === finish) {
        finish.hidden = true;
        setup.hidden = false;
        page = setup;
      }
      overlay.hidden = true;
      hud.hidden = false;
      canvas.inert = false;
      canvas.focus({preventScroll:true});
    },
    finishTutorial(track: TutorialTrack, mode: RideMode) {
      page.hidden = true;
      page = finish;
      finish.hidden = false;
      openOverlay();
      const extended = track === 'extended';
      document.getElementById('finish-note')!.textContent = extended ? 'Congrats on finishing the extended tutorial!' : 'Congrats on finishing the tutorial!';
      document.getElementById('finish-extended-label')!.textContent = extended ? 'Replay the extended tutorial' : 'Try the extended tutorial';
      const heading = document.getElementById('finish-title')!;
      heading.textContent = mode === 'snowboard' ? 'Are you ready to ride for real?' : 'Are you ready to skate for real?';
      heading.focus({preventScroll:true});
    },
    pause() {
      openOverlay();
      document.getElementById('setup-title')!.textContent = 'Run paused';
      document.getElementById('course-change-note')!.hidden = false;
      startLabel.textContent = 'Resume ride';
      startButton.focus();
    },
  };
}
