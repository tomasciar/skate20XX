import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {editionRiders} from '../src/player/characters/edition.ts';
import {createSkaterVisual} from '../src/player/visuals/skaterVisual.ts';

const context = new Proxy({}, {get: () => () => {}});
Object.assign(globalThis, {document: {createElement: () => ({getContext: () => context})}});

test('each guest carries a distinct batched portrait and outfit through a mode switch and a crash', () => {
  const visual = createSkaterVisual();
  const heads = new Set<THREE.BufferGeometry>(), jackets = new Set<THREE.BufferGeometry>();
  for (const {id} of editionRiders) {
    visual.setCharacter(id);
    const head = visual.root.getObjectByName(`character-head-${id}`)!;
    const outfit = visual.root.getObjectByName(`character-outfit-${id}`)!;
    for (const [group, collected] of [[head, heads], [outfit, jackets]] as const) {
      assert.equal(group.children.length, 1);
      const mesh = group.children[0] as THREE.Mesh;
      const geometry = mesh.geometry;
      assert.ok(geometry.hasAttribute('color'));
      assert.equal(geometry.getAttribute('position').count, geometry.getAttribute('color').count);
      geometry.computeBoundingSphere();
      assert.ok(Number.isFinite(geometry.boundingSphere!.radius));
      collected.add(geometry);
    }
    visual.setMode('snowboard');
    assert.equal(visual.root.getObjectByName(head.name), head);
    const capture = visual.captureRagdoll();
    assert.ok(capture.parts.some(p => p.objects.some(object => object.getObjectByName(head.name))));
    visual.setMode('skate');
  }
  assert.equal(heads.size, 4);
  assert.equal(jackets.size, 4);
});

test('tied flannel follows Bam into a crash and clears with his loose denim when changing riders', () => {
  const visual = createSkaterVisual('skate','bam-margera');
  const garment = 'character-hips-bam-margera';
  const flannel = visual.root.getObjectByName(garment);
  assert.ok(flannel);
  const jeans = (visual.root.getObjectByName('shin-1') as THREE.Mesh).geometry;
  const crash = visual.captureRagdoll();
  assert.ok(crash.parts.find(part => part.id === 'pelvis')?.objects.some(object => object.getObjectByName(garment)));
  visual.setCharacter('tony-stock');
  assert.equal(visual.root.getObjectByName(garment),undefined);
  const trousers = (visual.root.getObjectByName('shin-1') as THREE.Mesh).geometry;
  assert.notEqual(trousers,jeans);
  visual.setCharacter('bam-margera');
  assert.equal(visual.root.getObjectByName(garment),flannel);
  assert.equal((visual.root.getObjectByName('shin-1') as THREE.Mesh).geometry,jeans);
});

test('Tony’s eyes and smile stay on the visible side of the sculpted face', () => {
  const rider=createSkaterVisual('skate','tony-stock','ramp-yellow');
  const face=rider.root.getObjectByName('character-head-tony-stock')!.clone(true);
  face.updateMatrixWorld(true);
  const front=new THREE.Vector3(0,0,1);
  function sample(x:number,y:number) {
    const hit=new THREE.Raycaster(new THREE.Vector3(x,y,-.4),front).intersectObject(face,true)[0];
    assert.ok(hit?.face);
    const colors=(hit.object as THREE.Mesh).geometry.getAttribute('color');
    return {z:hit.point.z,color:new THREE.Color().fromBufferAttribute(colors,hit.face.a).getHex()};
  }
  assert.equal(sample(-.03055,.0094).color,0x2c2524);
  assert.equal(sample(.03055,.012).color,0x2c2524);
  assert.equal(sample(0,-.067).color,0xefdebf);
  assert.ok(sample(0,-.035).z < sample(0,.020).z - .020, 'the bridge projects in profile');
});
