import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSessionMenu} from '../src/ui/sessionMenu.ts';

test('setup, guide and options wait for a deliberate drop-in and return focus to their opener', () => {
  const prior = new Map(['document','window','Element'].map(key => [key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  let focus = '';
  class Control extends EventTarget {
    id: string;
    dataset: Record<string,string> = {};
    hidden = false;
    disabled = false;
    inert = false;
    textContent = '';
    constructor(id: string) { super(); this.id = id; }
    focus() { focus = this.id; }
    querySelector(selector: string) { return node(this.id.replace('-screen', selector === 'h2' ? '-title' : '-back')); }
    closest() { return this.id === 'rider-select' ? this : null; }
    click() { this.dispatchEvent(new Event('click')); }
  }
  const nodes = new Map<string,Control>();
  function node(id: string) {
    if (!nodes.has(id)) nodes.set(id,new Control(id));
    return nodes.get(id)!;
  }
  const keyboard = new EventTarget();
  function key(code: string, target?: Control) {
    const event = Object.assign(new Event('keydown',{cancelable:true}), {code});
    if (target) Object.defineProperty(event,'target',{value:target});
    keyboard.dispatchEvent(event);
  }
  Object.assign(globalThis, {document:{getElementById:node},window:keyboard,Element:Control});
  try {
    for (const id of ['hud','controls-screen','options-screen']) node(id).hidden = true;
    node('start-ride').disabled = true;
    let rides = 0;
    const menu = createSessionMenu(() => {rides++; menu.ride();}, () => menu.pause());
    key('Enter');
    assert.equal(rides,0,'loading is not playable');
    menu.ready();
    node('loadout').dispatchEvent(new Event('pointerdown'));
    assert.equal(node('loadout').dataset.pointerFocus,'');
    key('Tab',node('rider-select'));
    assert.equal(node('loadout').dataset.pointerFocus,undefined);
    key('Escape'); key('Enter',node('rider-select')); node('overlay').click();
    assert.equal(rides,0,'editing or dismissing a selector must not start the session');
    for (const name of ['controls','options']) {
      node('open-' + name).click();
      assert.ok(node('setup-screen').hidden); assert.equal(focus,name + '-title');
      key('Enter'); assert.equal(rides,0);
      if (name === 'controls') key('Escape'); else node(name + '-back').click();
      assert.ok(menu.showsSetup); assert.equal(focus,'open-' + name);
    }
    node('start-ride').click();
    assert.equal(rides,1); assert.ok(node('overlay').hidden); assert.ok(!node('hud').hidden);
    assert.equal(focus,'game');
    key('Escape');
    assert.ok(menu.showsSetup); assert.ok(node('hud').hidden);
    assert.equal(node('start-label').textContent,'Resume ride'); assert.equal(focus,'start-ride');
    node('open-controls').click(); key('Escape');
    assert.ok(menu.showsSetup); assert.equal(rides,1,'closing a paused guide must not resume');
    key('Escape');
    assert.equal(rides,2); assert.equal(focus,'game');
    node('pause-ride').click(); assert.ok(menu.showsSetup);
    menu.ride();
    menu.finishTutorial('basic','skate');
    assert.ok(!node('overlay').hidden && node('hud').hidden && node('game').inert);
    assert.equal(focus,'finish-title');
    assert.equal(node('finish-title').textContent,'Are you ready to skate for real?');
    key('Enter'); key('Escape');
    assert.equal(rides,2,'the finish screen waits for a selected ride');
    menu.ride(); menu.pause();
    assert.ok(menu.showsSetup); assert.ok(node('tutorial-finish').hidden);
    menu.finishTutorial('extended','snowboard');
    assert.equal(node('finish-title').textContent,'Are you ready to ride for real?');
    assert.equal(node('finish-extended-label').textContent,'Replay the extended tutorial');
  } finally {
    for (const [key,descriptor] of prior) {
      if (descriptor) Object.defineProperty(globalThis,key,descriptor);
      else delete (globalThis as Record<string,unknown>)[key];
    }
  }
});
