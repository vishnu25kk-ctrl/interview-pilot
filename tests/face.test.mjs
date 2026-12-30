import test from 'node:test';
import assert from 'node:assert/strict';
import {pickVoice} from '../js/speech.js';
import {faceCrop, loadFace, clearFace} from '../js/face.js';
import {photoInterviewer} from '../js/avatar.js';
import {frameSample, summariseBody} from '../js/body.js';

test('pickVoice prefers natural English voices, then Indian English', () => {
  const voices = [
    {name:'Microsoft David', lang:'en-US'},
    {name:'Google हिन्दी', lang:'hi-IN'},
    {name:'Microsoft Neerja Online (Natural) - English (India)', lang:'en-IN'},
    {name:'Google US English', lang:'en-US'}
  ];
  assert.match(pickVoice(voices).name, /Natural/);
  assert.equal(pickVoice(voices.slice(0, 2)).name, 'Microsoft David');
  assert.equal(pickVoice([{name:'Google हिन्दी', lang:'hi-IN'}]), null);
  assert.equal(pickVoice(), null);
});

test('faceCrop keeps a centred square, nearer the top for portrait photos', () => {
  assert.deepEqual(faceCrop(800, 600), {x:100, y:0, side:600});
  const tall = faceCrop(600, 1000);
  assert.equal(tall.side, 600);
  assert.equal(tall.x, 0);
  assert.equal(tall.y, 80);
});

test('interviewer photo storage only returns image data URLs', () => {
  const store = new Map();
  const storage = {getItem:k => store.get(k) ?? null, setItem:(k, v) => store.set(k, v), removeItem:k => store.delete(k)};
  assert.equal(loadFace(storage), '');
  storage.setItem('interviewPilot.face.v1', 'javascript:alert(1)');
  assert.equal(loadFace(storage), '');
  storage.setItem('interviewPilot.face.v1', 'data:image/jpeg;base64,AAAA');
  assert.equal(loadFace(storage), 'data:image/jpeg;base64,AAAA');
  clearFace(storage);
  assert.equal(loadFace(storage), '');
  assert.equal(loadFace({getItem() { throw new Error('blocked'); }}), '');
});

test('a blocked localStorage getter does not break photo controls or Settings', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked');}});
  assert.doesNotThrow(()=>clearFace());
  assert.equal(loadFace(),'');
});

test('photoInterviewer shows a valid photo and falls back to the ZapInterview AI tile otherwise', () => {
  const html = photoInterviewer('data:image/jpeg;base64,AbC+/=');
  assert.match(html, /photo-avatar/);
  assert.match(html, /voice-bars/);
  assert.match(photoInterviewer('data:image/jpeg;base64,x" onerror="alert(1)'), /brand-avatar/);
  assert.match(photoInterviewer('https://example.com/a.jpg'), /brand-avatar/);
});

test('a tilted head is reported with a tip', () => {
  const tilted = Array.from({length:10}, () => frameSample({face:true, pose:{yaw:0, pitch:0, roll:20},
    look:{gazeAway:0, smile:0.5}, nose:{x:0.5, y:0.5}}));
  const result = summariseBody(tilted);
  const level = result.metrics.find(m => m.label === 'Head level');
  assert.equal(level.value, '0%');
  assert.equal(level.ok, false);
  assert.ok(result.tips.some(t => /head level/i.test(t)));
  const straight = summariseBody(tilted.map(s => ({...s, roll:3})));
  assert.equal(straight.metrics.find(m => m.label === 'Head level').ok, true);
});
