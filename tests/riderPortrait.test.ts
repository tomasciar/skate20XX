import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CHARACTERS} from '../src/characters.ts';
import {createRiderPortrait} from '../src/ui/riderPortrait.ts';

test('the cover portrait frames the selected rider and board, and restores the live viewport even after a failed capture', () => {
  const oldDocument = globalThis.document;
  let label = '', copies = 0, fail = false;
  const portrait = {
    width: 520, height: 600, setAttribute(_key: string, value: string) { label = value; },
    getContext() { return {clearRect() {}, drawImage(_canvas: unknown, x: number, y: number, w: number, h: number) {
      assert.deepEqual([x,y,w,h], [0,120,520,600]); copies++;
    }}; },
  };
  const title = {textContent: ''};
  Object.assign(globalThis, {document: {getElementById: (id: string) => id === 'rider-portrait' ? portrait : title}});
  const viewport = new THREE.Vector4(2,3,640,480), scissor = new THREE.Vector4(4,5,320,240);
  const beforeViewport = viewport.clone(), beforeScissor = scissor.clone();
  let clipping = false, rendered: THREE.Scene;
  const renderer = {autoClear:false, domElement:{width:1280,height:720}, getPixelRatio:()=>1.5,
    getViewport:(out:THREE.Vector4)=>out.copy(viewport), getScissor:(out:THREE.Vector4)=>out.copy(scissor),
    getScissorTest:()=>clipping, setScissorTest:(value:boolean)=>{clipping=value;},
    setViewport:(x:number|THREE.Vector4,y?:number,w?:number,h?:number)=>{if(x instanceof THREE.Vector4)viewport.copy(x);else viewport.set(x,y!,w!,h!);},
    setScissor:(x:number|THREE.Vector4,y?:number,w?:number,h?:number)=>{if(x instanceof THREE.Vector4)scissor.copy(x);else scissor.set(x,y!,w!,h!);},
    render(scene:THREE.Scene,camera:THREE.OrthographicCamera) {
      rendered = scene;
      let minY = 1, maxY = -1;
      scene.traverseVisible(object => {
        if (!(object instanceof THREE.Mesh)) return;
        const box = object.geometry.boundingBox!;
        for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z]) {
          const p = new THREE.Vector3(x,y,z).applyMatrix4(object.matrixWorld).project(camera);
          assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1, 'equipment must fit inside the shot');
          minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
        }
      });
      assert.ok(maxY-minY > 1.05, 'use enough of the print for the rider');
      if (fail) throw Error('render failed');
    },
  };
  try {
    const preview = createRiderPortrait(renderer as never,'boy','skate','classic');
    for (const character of CHARACTERS) {
      preview.refresh(character.id,'snowboard','sakura',true);
      assert.equal(title.textContent, character.name);
      assert.ok(label.includes(character.name));
      assert.ok(rendered!.getObjectByName('character-head-' + character.id)?.visible);
    }
    assert.equal(copies, CHARACTERS.length);
    fail = true;
    assert.throws(() => preview.refresh('boy','skate','classic',false), /render failed/);
    assert.ok(viewport.equals(beforeViewport) && scissor.equals(beforeScissor));
    assert.equal(clipping,false); assert.equal(renderer.autoClear,false);
  } finally {
    if (oldDocument) globalThis.document = oldDocument;
    else delete (globalThis as Record<string,unknown>).document;
  }
});
