import "./style.css";
import { gameEdition } from './gameEdition';
import { setupCourseMenu } from './ui/courseMenu';
import { createTimeTrial } from './timeTrial';
import { metres, worldUnits } from './units';
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { basePixelRatio, createRenderQuality } from "./renderQuality";
import { createInput } from "./input";
import { createRamp,RAMP } from "./world/ramp";
import { createBoardPlayer } from "./player/board";
import { createController } from "./player/controller";
import { createTrickSystem } from "./player/tricks/tricks";
import { screenGrabFacing } from "./player/tricks/grabs";
import { createChaseCamera } from "./camera/chase";
import { createFirstPersonCamera } from "./camera/firstPerson";
import { createGameAudio } from "./audio/sound";
import { soundtrack } from "./audio/soundtrack";
import type { TrackId } from "./audio/soundtrack";
import type { RideAudioState } from "./audio/events";
import { createHud } from "./ui/hud";
import { createSky } from "./render/sky";
import { createSunRig, applySkyEnvironment } from "./render/lighting";
import { createParticles, SPARK, DUST, SNOW } from "./render/particles";
import {createNitroEffects} from './render/nitroEffects';
import {loadRideMode} from './mode';
import {createModeControls} from './ui/modes';
import {createHudOptions} from './ui/hudOptions';
import {loadCharacter} from './characters';
import {preloadCharacterFace} from './player/characters/faces/faceArtwork';
import {loadBoardStyle} from './boards';
import {createBoardControls} from './ui/boards';
import {createCharacterControls} from './ui/characters';
import {captureCoursePrint, createRiderPortrait} from './ui/riderPortrait';
import {createSessionMenu} from './ui/sessionMenu';
import {hasHeldWeapons} from './player/characters/catalog';
import {createWeaponControls} from './ui/weapons';
import {createSensitivityControls} from './ui/sensitivity';
import {applyWeaponVisibility} from './player/characters/weapons';
import {createScore} from './player/score';
import {loadHighScore,saveHighScore} from './highScore';

async function main() {
  let running = false;
  const menu = createSessionMenu(startSession, pause);
  const course = setupCourseMenu(gameEdition);
  const trial = course === 'nyc' ? gameEdition.timeTrial : undefined;
  const timeTrial = trial && createTimeTrial(trial);
  const timer = document.getElementById('time-trial')!;
  if (trial) {
    const goal = document.getElementById('trial-goal')!;
    goal.textContent = `${trial.name} · ${trial.metres} m in ${trial.seconds} seconds`;
    goal.hidden = false;
    timer.hidden = false;
  }
  await RAPIER.init();

  const canvas = document.getElementById("game") as HTMLCanvasElement;
  const hud = createHud();
  let mode=loadRideMode();hud.setMode(mode);
  const input = createInput(() => running);
  const controller = createController();
  const tricks = createTrickSystem();
  const trackControl = document.getElementById("music-track") as HTMLSelectElement;
  const musicControl = document.getElementById("music-volume") as HTMLInputElement;
  const effectsControl = document.getElementById("effects-volume") as HTMLInputElement;
  for (const track of soundtrack) trackControl.add(new Option(track.title + " · " + track.style, track.id));
  const audio = createGameAudio({ onTrackChange: id => { trackControl.value = id; } });
  const muteButton = document.getElementById("audio-mute") as HTMLButtonElement;
  const volumeControl = document.getElementById("audio-volume") as HTMLInputElement;
  function syncAudioControls() {
    muteButton.textContent = audio.available ? "Mute audio" : "Audio unavailable";
    muteButton.setAttribute("aria-pressed", String(audio.preferences.muted));
    muteButton.setAttribute("aria-label", "Mute audio");
    for (const control of [muteButton, volumeControl, trackControl, musicControl, effectsControl]) control.disabled = !audio.available;
    trackControl.value = audio.preferences.track;
    musicControl.value = String(Math.round(audio.preferences.music * 100));
    effectsControl.value = String(Math.round(audio.preferences.effects * 100));
    volumeControl.value = String(Math.round(audio.preferences.volume * 100));
  }
  function toggleMute() { audio.setMuted(!audio.preferences.muted); syncAudioControls(); }
  muteButton.addEventListener("click", toggleMute);
  musicControl.addEventListener("input", () => audio.setMusic(Number(musicControl.value) / 100));
  effectsControl.addEventListener("input", () => audio.setEffects(Number(effectsControl.value) / 100));
  trackControl.addEventListener("change", () => audio.selectTrack(trackControl.value as TrackId));
  volumeControl.addEventListener("input", () => { audio.setVolume(Number(volumeControl.value) / 100); });
  syncAudioControls();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const quality = createRenderQuality();
  function applyRenderSize() {
    renderer.setPixelRatio(basePixelRatio(window.innerWidth, window.innerHeight, window.devicePixelRatio) * quality.scale);
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  applyRenderSize();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 420);

  const world = new RAPIER.World({ x: 0, y: -18, z: 0 });
  const fixedDt = 1 / 120;
  world.timestep = fixedDt;

  const ramp = createRamp(scene, world,{mode,course,finishAt:trial && worldUnits(trial.metres)});
  const chase = createChaseCamera(camera, ramp.forward);
  const character=loadCharacter(undefined,gameEdition.rider),boardStyle=loadBoardStyle(undefined,gameEdition.board);
  await preloadCharacterFace(character);
  const player = createBoardPlayer(scene, world, ramp,mode,character,boardStyle);
  const firstPersonCamera=createFirstPersonCamera(camera,player.mesh);
  let firstPerson=false;
  const courseDirection=ramp.forward.clone();

  const sun = scene.getObjectByName("sun") as THREE.DirectionalLight;
  const sunRig = createSunRig(sun, scene);
  const sky = createSky((scene.fog as THREE.Fog).color, sunRig.direction, course);
  sky.setMode(mode,(scene.fog as THREE.Fog).color);
  scene.add(sky.mesh);
  applySkyEnvironment(renderer, scene, sky.mesh);
  const particles = createParticles();
  const nitroEffects=createNitroEffects(particles);
  scene.add(particles.points);

  // Let the suspension settle on the launch platform before the first frame.
  const idle = {
    grabModifier: false, grabDX: 0, grabDY: 0,
    push: 0,
    steer: 0,
    crouch: false,
    crouchHold: 0,
    wantOllie: false,
    olliePower: 0,
    reset: false,
    flickDX: 0,
    flickDY: 0,
    flickReady: false,
  };
  for (let i = 0; i < 90; i++) {
    player.update(fixedDt, idle, tricks.state);
    world.step();
    player.sync();
  }
  chase.snap(player.position,ramp.directionAt?.(player.position,courseDirection));
  sunRig.update(player.position);

  let last = performance.now();
  let acc = 0;
  let lastSteer = 0;
  let audioResetCount = player.resetCount;
  let pausedSceneDirty = true;
  let portraitDirty = true;
  let coursePrintDirty = true;
  let heldWeapons = true;
  let hudElapsed = 0;
  const cameraToggle=document.getElementById('camera-toggle') as HTMLButtonElement;
  function updateCamera(dt:number,snap=false) {
    const direction=ramp.directionAt?.(player.renderPosition,courseDirection,20);
    if(snap)chase.snap(player.renderPosition,direction);
    else chase.update(dt,player.renderPosition,direction);
    const useFirstPerson=firstPerson&&!player.crashed;
    const fov=(useFirstPerson?80:62)+nitroEffects.strength*9,near=useFirstPerson ? .025 : .1;
    if(Math.abs(camera.fov-fov)>.001 || camera.near!==near) {
      camera.fov=fov;camera.near=near;camera.updateProjectionMatrix();
    }
    if(useFirstPerson)firstPersonCamera.update();
  }
  function renderScene() {
    if(firstPerson&&!player.crashed)firstPersonCamera.render(()=>renderer.render(scene,camera));
    else renderer.render(scene,camera);
  }
  function toggleCamera() {
    firstPerson=!firstPerson;
    cameraToggle.setAttribute('aria-pressed',String(firstPerson));
    updateCamera(0,true);pausedSceneDirty=true;
  }
  cameraToggle.addEventListener('click',toggleCamera);
  const riderPortrait = createRiderPortrait(renderer, character, mode, boardStyle);
  createHudOptions();
  createSensitivityControls(values=>controller.setSensitivities(values));
  if (hasHeldWeapons) createWeaponControls(shown => {
    heldWeapons = shown; applyWeaponVisibility(scene, shown); portraitDirty = pausedSceneDirty = true;
  });
  createCharacterControls(character, next => {
    input.clear(); controller.reset(); player.setCharacter(next); portraitDirty = pausedSceneDirty = true;
    void preloadCharacterFace(next).then(() => { portraitDirty = pausedSceneDirty = true; });
  });
  createBoardControls(boardStyle, next => {
    input.clear(); controller.reset(); player.setBoardStyle(next); portraitDirty = pausedSceneDirty = true;
  });
  // Scoring: one run per spawn, and a best per ride mode that is kept in memory in case storage is blocked.
  const score=createScore(),bests={skate:loadHighScore('skate'),snowboard:loadHighScore('snowboard')};
  let toBeat=bests[mode],scoreResetCount=player.resetCount;
  function showScore() {
    hud.setScore(score.total,Math.max(bests[mode],score.total),toBeat>0 && score.total>toBeat);
    hud.setPoints(score.pending,score.event);
  }
  // Called wherever a run can end or the page can go away, so a best is never lost with the tab.
  function commitScore() { if(score.total>bests[mode])bests[mode]=saveHighScore(mode,score.total); }
  function newScoreRun() { commitScore();score.reset();hud.clearPoints(score.event);toBeat=bests[mode]; }
  showScore();
  createModeControls(mode,next=>{
    newScoreRun();
    mode=next;ramp.setMode!(mode);player.setMode(mode);hud.setMode(mode);
    sky.setMode(mode,(scene.fog as THREE.Fog).color);applySkyEnvironment(renderer,scene,sky.mesh);
    particles.clear();nitroEffects.reset();portraitDirty = coursePrintDirty = pausedSceneDirty = true;
    toBeat=bests[mode];showScore();
  });
  const alongCourse = new THREE.Vector3();
  // Sparks and dust follow what the board is doing; rates are per second so they look the same at any refresh rate.
  const effect = { owed: 0, landings: player.landingCount, at: new THREE.Vector3(), behind: new THREE.Vector3(), motion: new THREE.Vector3() };
  function emitEffects(dt: number) {
    const spray=mode==='snowboard'?SNOW:DUST;
    if (player.crashed) { effect.landings=player.landingCount; effect.owed = 0; return; }
    effect.at.copy(player.renderPosition).addScaledVector(ramp.surfaceNormal, -0.06);
    if (player.landingCount>effect.landings) {
      // Touchdown: a ring of dust sized by how hard the wheels came down.
      const puffs = Math.round(THREE.MathUtils.clamp(player.landingImpact * 1.6, 4, 20));
      for (let i = 0; i < puffs; i++) {
        const angle = Math.random() * Math.PI * 2;
        effect.motion.copy(player.velocity).multiplyScalar(0.3).addScaledVector(ramp.surfaceNormal, 0.5 + Math.random());
        effect.motion.x += Math.cos(angle) * 2.2; effect.motion.z += Math.sin(angle) * 2.2;
        particles.emit(spray, effect.at, effect.motion, 0.6);
      }
    }
    effect.landings=player.landingCount;
    const grinding = player.grind.active && player.speed > 2;
    const braking = player.grounded && player.slide.active && player.slide.amount > 0.12 && player.speed > 3;
    const carving = player.grounded && lastSteer !== 0 && player.speed > 16;
    const rate = grinding ? 110 : braking ? 70 : carving ? 40 : 0;
    if (!rate) { effect.owed = 0; return; }
    // Dust is kicked up by the trailing wheels, so it starts just past the tail in the direction of travel.
    effect.behind.copy(effect.at).addScaledVector(player.velocity, -0.9 / Math.max(player.speed, 0.001));
    for (effect.owed += rate * dt; effect.owed >= 1; effect.owed--) {
      if (grinding) {
        effect.motion.copy(player.velocity).multiplyScalar(0.45 + Math.random() * 0.3).addScaledVector(ramp.surfaceNormal, 0.8 + Math.random() * 2.2);
        particles.emit(SPARK, effect.at, effect.motion, 3.2);
      } else {
        effect.motion.copy(player.velocity).multiplyScalar(braking ? 0.3 : 0.5).addScaledVector(ramp.surfaceNormal, 0.4);
        particles.emit(spray, effect.behind, effect.motion, 1.1, braking ? 1 : 0.8);
      }
    }
  }
  function prepareCourse() {
    // Nibble upcoming chunks every frame so scroll never has to build on the camera frame.
    ramp.prepareNextChunk(RAMP.prepareBudgetMs);
  }
  function audioState(): RideAudioState {
    return {
      speed: player.speed, grounded: !player.airborne, grinding: player.grind.active,
      verticalSpeed: player.surfaceVerticalSpeed, braking: player.slide.active && player.slide.amount > 0.12, steer: lastSteer,
      landings:player.landingCount,landingImpact:player.landingImpact,
      pumpPhase: player.pump.phase, pumpStarts: player.pump.starts,
      trick: tricks.state.active ? `${tricks.state.active.id}:${tricks.state.started}` : null, bail: player.crashed || tricks.state.bail, resetCount: player.resetCount,
      ollieCount: player.ollieCount,
    };
  }

  function startSession() {
    input.clear();
    controller.reset();
    acc = 0;
    quality.reset();
    last = performance.now();
    running = true;
    audio.setRunning(true);
    syncAudioControls();
    if (timeTrial) timer.textContent = timeTrial.label();
    menu.ride();
  }

  menu.ready();

  function pause() {
    if (!running) return;
    running = false; acc = 0; pausedSceneDirty = true;
    lastSteer = 0;
    audio.setRunning(false);
    commitScore();showScore();
    input.clear(); controller.reset(); menu.pause();
  }
  window.addEventListener("keydown", event => {
    if (!running || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === "KeyV") { event.preventDefault(); toggleCamera(); }
    if (event.code === "KeyM") { event.preventDefault(); toggleMute(); }
  });
  window.addEventListener("blur", pause);
  window.addEventListener("pagehide", pause);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applyRenderSize();
    pausedSceneDirty = true;
  });

  function frame(now: number) {
    requestAnimationFrame(frame);
    const frameDt = (now - last) / 1000;
    const raw = Math.min(0.05, frameDt);
    last = now;

    input.beginFrame();

    if (!running) {
      if (portraitDirty && menu.showsSetup) {
        riderPortrait.refresh(player.character, mode, player.boardStyle, heldWeapons);
        portraitDirty = false;
        pausedSceneDirty = true;
      }
      if (pausedSceneDirty) {
        updateCamera(0, true);
        if (coursePrintDirty) {
          // The printed background shows the course; the studio supplies its own posed rider.
          const wasVisible = player.mesh.visible;
          player.mesh.visible = false;
          try {
            renderScene();
            captureCoursePrint(canvas);
          } finally { player.mesh.visible = wasVisible; }
          coursePrintDirty = false;
        } else renderScene();
        pausedSceneDirty = false;
      }
      return;
    }

    acc += raw;
    while (acc >= fixedDt) {
      ramp.stepProps?.(fixedDt);
      const intent = controller.update(input.state, fixedDt, player.airborne && !player.grind.active && !player.crashed,
        player.canOllie || player.grind.active);
      lastSteer = player.aerial.active ? 0 : intent.steer;

      const grabFacing=screenGrabFacing(player.forward,ramp.directionAt?.(player.position,courseDirection) ?? ramp.forward,ramp.surfaceNormal);
      tricks.setGround(intent.groundDX ?? 0,intent.groundDY ?? 0,!player.airborne && !player.grind.active && !player.crashed && !player.slide.active && !intent.wantSlide,
        grabFacing,intent.grabPress);
      tricks.setGrab(intent.grabDX, intent.grabDY, intent.grabModifier, player.airborne && !player.grind.active && !player.crashed,
        grabFacing,intent.grabPress);
      if (intent.flickReady && player.airborne && !player.grind.active && !player.crashed) {
        tricks.tryFlick(intent.flickDX, intent.flickDY, true);
      }
      tricks.holdFlick(intent.flickHoldDX ?? 0, intent.flickHoldDY ?? 0);

      if (intent.reset) { tricks.reset(); controller.reset(); timeTrial?.reset(); }
      player.update(fixedDt, intent, tricks.state);
      input.consume();
      if (tricks.state.bail) tricks.clearBail();

      const landingGrade=tricks.state.landing ?? null;
      if (!player.crashed) tricks.update(fixedDt, !player.airborne || player.grind.active, player.uprightDot, player.speed);

      world.step();
      player.sync(false);
      if (audioResetCount !== player.resetCount) {
        audio.reset(); controller.reset(); tricks.reset(); particles.clear();nitroEffects.reset(); effect.landings=player.landingCount; audioResetCount = player.resetCount;
        chase.snap(player.position,ramp.directionAt?.(player.position,courseDirection));
      }
      audio.step(fixedDt, audioState());
      if (scoreResetCount !== player.resetCount) { newScoreRun(); hud.newRun(); scoreResetCount = player.resetCount; }
      const distance = ramp.distance + Math.max(0, alongCourse.copy(player.position).sub(ramp.anchor).dot(ramp.forward));
      timeTrial?.step(fixedDt, metres(distance), player.crashed);
      score.step(tricks.state,{
        distance,
        grounded:!player.airborne,crashed:player.crashed,landing:landingGrade,grind:player.grind,pitch:player.aerial.pitch,roll:player.aerial.roll,
      });
      chase.shift(player.originShift);
      particles.shift(player.originShift);
      acc -= fixedDt;
    }

    if (alongCourse.copy(player.position).sub(ramp.anchor).dot(ramp.surfaceNormal) < -55 && !player.crashed) {
      timeTrial?.step(0, 0, true);
      player.respawn();
      audio.reset(); audioResetCount = player.resetCount;
      particles.clear();nitroEffects.reset(); effect.landings=player.landingCount;
      chase.snap(player.position,ramp.directionAt?.(player.position,courseDirection));
    }

    player.render(acc / fixedDt, raw);
    audio.mix(audioState());
    ramp.directionAt?.(player.renderPosition,courseDirection);
    nitroEffects.update(raw,player.nitro,player.renderPosition,player.velocity,ramp.surfaceNormal,player.forward,courseDirection,player.crashed);
    updateCamera(raw);
    sunRig.update(player.renderPosition);
    sky.update(raw);
    emitEffects(raw);
    particles.update(raw, renderer.domElement.height, camera.fov);
    hudElapsed += raw;
    if (hudElapsed >= 0.1) {
      if (timeTrial) timer.textContent = timeTrial.label();
      hud.update(player.speed, tricks.state, ramp.distance + Math.max(0, alongCourse.copy(player.position).sub(ramp.anchor).dot(ramp.forward)), player.grind, player.aerial,player.nitro);
      showScore();
      hudElapsed = 0;
    }
    if (quality.update(frameDt)) applyRenderSize();
    renderScene();
    prepareCourse();
  }

  requestAnimationFrame(frame);
}

main().catch((err) => {
  console.error(err);
  const overlay = document.getElementById("overlay");
  if (overlay) {
    const status = document.createElement('p');
    status.className = 'load-error';
    status.textContent = 'The game could not start. Check that WebGL is enabled, then reload.';
    status.setAttribute('role', 'alert');
    overlay.replaceChildren(status);
  }
});
