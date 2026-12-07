import * as THREE from 'three';
import { CHARACTERS } from '../characters.ts';
import type { CharacterId } from '../characters.ts';
import type { RideMode } from '../mode.ts';
import type { BoardStyleId } from '../boards.ts';
import { createSkaterVisual } from '../player/visuals/skaterVisual.ts';
import { applyWeaponVisibility } from '../player/characters/weapons.ts';

/** Photograph the loadout in a fixed skating pose, including if the real rider paused halfway through a bail. */
export function createRiderPortrait(renderer: THREE.WebGLRenderer, character: CharacterId, mode: RideMode, board: BoardStyleId) {
  const portrait = document.getElementById('rider-portrait') as HTMLCanvasElement;
  const title = document.getElementById('rider-portrait-name')!;
  const context = portrait.getContext('2d');
  const studio = new THREE.Scene();
  const model = createSkaterVisual(mode, character, board);
  studio.add(model.root, new THREE.HemisphereLight(0xfff5e7, 0xabacc1, 1.9));
  const key = new THREE.DirectionalLight(0xffedcf, 2.3);
  key.position.set(3, 4, -3);
  const rim = new THREE.DirectionalLight(0xd4e4ff, 2);
  rim.position.set(-2, 2, 3);
  studio.add(key, rim);
  const eye = new THREE.Vector3(3, .63, -1.65);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .05, 15);
  const bounds = new THREE.Box3(), piece = new THREE.Box3(), center = new THREE.Vector3(), size = new THREE.Vector3();
  const toCamera = new THREE.Matrix4();
  const viewport = new THREE.Vector4(), scissor = new THREE.Vector4();
  let currentMode = mode;
  const pose = {
    dt: 1 / 30, speed: 12, push: 0, verticalSpeed: 0, grinding: false, crouch: .22,
    lean: -.2, carve: -.22, airborne: false, bail: false, wheelRoll: 0, boardSpin: {x:0, y:0, z:0},
  };

  function refresh(next: CharacterId, nextMode: RideMode, nextBoard: BoardStyleId, weapons: boolean) {
    const name = CHARACTERS.find(item => item.id === next)!.name;
    title.textContent = name;
    portrait.setAttribute('aria-label', name + ' on the selected board');
    if (!context) return;
    if (currentMode !== nextMode) { model.setMode(nextMode); currentMode = nextMode; }
    if (model.character !== next) model.setCharacter(next);
    if (model.boardStyle !== nextBoard) model.setBoardStyle(nextBoard);
    applyWeaponVisibility(model.root, weapons);
    model.resetPose();
    for (let i = 0; i < 12; i++) model.setPose(pose);
    model.root.updateMatrixWorld(true);
    // In camera space, the board and the extremities all contribute to the framing.
    camera.position.copy(eye);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    bounds.makeEmpty();
    model.root.traverseVisible(object => {
      if (!(object instanceof THREE.Mesh)) return;
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      toCamera.multiplyMatrices(camera.matrixWorldInverse, object.matrixWorld);
      bounds.union(piece.copy(object.geometry.boundingBox!).applyMatrix4(toCamera));
    });
    bounds.getSize(size);
    bounds.getCenter(center);
    const aspect = portrait.width / portrait.height;
    const half = Math.max(size.y, size.x / aspect) * .54;
    camera.left = center.x - half * aspect; camera.right = center.x + half * aspect;
    camera.top = center.y + half; camera.bottom = center.y - half;
    camera.updateProjectionMatrix();

    const source = renderer.domElement, ratio = renderer.getPixelRatio();
    const scale = Math.min(1, source.width / portrait.width, source.height / portrait.height);
    const width = Math.floor(portrait.width * scale), height = Math.floor(portrait.height * scale);
    if (width < 1 || height < 1) return;
    renderer.getViewport(viewport); renderer.getScissor(scissor);
    const clipping = renderer.getScissorTest(), autoClear = renderer.autoClear;
    try {
      renderer.setViewport(0, 0, width / ratio, height / ratio);
      renderer.setScissor(0, 0, width / ratio, height / ratio);
      renderer.setScissorTest(true);
      renderer.autoClear = true;
      renderer.render(studio, camera);
      context.clearRect(0, 0, portrait.width, portrait.height);
      context.drawImage(source, 0, source.height - height, width, height, 0, 0, portrait.width, portrait.height);
    } finally {
      renderer.setViewport(viewport); renderer.setScissor(scissor);
      renderer.setScissorTest(clipping); renderer.autoClear = autoClear;
    }
  }
  return { refresh };
}

export function captureCoursePrint(source: HTMLCanvasElement) {
  const print = document.getElementById('course-print') as HTMLCanvasElement;
  if (!source.width || !source.height) return;
  print.height = Math.max(1, Math.round(print.width * source.height / source.width));
  print.getContext('2d')?.drawImage(source, 0, 0, print.width, print.height);
}
