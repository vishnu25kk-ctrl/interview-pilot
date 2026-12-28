import test from 'node:test';
import assert from 'node:assert/strict';
import {headPose, expression, frameSample, liveStatus, summariseBody, bodyOverview, lumaStats} from '../js/body.js';
import {interviewer} from '../js/avatar.js';

// Column-major 4x4 rotation about the Y axis (head turned sideways).
const yawMatrix = deg => {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1];
};
const good = {face:true, pose:{yaw:2, pitch:5}, look:{gazeAway:.1, smile:.4}, nose:{x:.5, y:.5}, brightness:130, motion:3};
const away = {face:true, pose:{yaw:35, pitch:5}, look:{gazeAway:.7, smile:0}, nose:{x:.5, y:.5}, brightness:130, motion:3};

test('head pose reads yaw from the face matrix', () => {
  assert.deepEqual(Object.values(headPose([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1])).map(v => Math.round(v) + 0), [0,0,0]);
  assert.equal(Math.round(headPose(yawMatrix(30)).yaw), 30);
  assert.equal(Math.round(headPose(yawMatrix(-20)).yaw), -20);
  assert.deepEqual(headPose(null), {yaw:0, pitch:0, roll:0});
});

test('blendshapes give gaze away and smile', () => {
  const look = expression([{categoryName:'eyeLookOutLeft', score:.8}, {categoryName:'eyeLookInRight', score:.8},
    {categoryName:'mouthSmileLeft', score:.6}, {categoryName:'mouthSmileRight', score:.4}]);
  assert.equal(look.gazeAway, .8);
  assert.equal(look.smile, .5);
  assert.deepEqual(expression([]), {gazeAway:0, smile:0});
});

test('a frame counts eye contact only when facing the camera', () => {
  assert.equal(frameSample(good).eye, true);
  assert.equal(frameSample(away).eye, false);
  assert.equal(frameSample({}).eye, false);
  assert.deepEqual(liveStatus(frameSample(good)), {eye:true, centre:true, light:true});
  assert.equal(liveStatus(frameSample({...good, brightness:30})).light, false);
});

test('good on-camera presence scores high, looking away scores low with clear tips', () => {
  const strong = summariseBody(Array.from({length:20}, () => frameSample(good)));
  assert.ok(strong.score >= 9, strong.score);
  assert.equal(strong.metrics.find(m => m.label === 'Eye contact').value, '100%');
  assert.match(strong.tips[0], /Good presence/);
  const weak = summariseBody(Array.from({length:20}, (_, i) => frameSample(i % 2 ? away : {...away, pose:{yaw:-30, pitch:20}})));
  assert.ok(weak.score < 6, weak.score);
  assert.ok(weak.tips.some(t => /camera lens/.test(t)));
  assert.ok(weak.tips.some(t => /steadier/.test(t)));
  assert.ok(weak.tips.some(t => /Smile/.test(t)));
});

test('missing face, dark room and too few frames are handled', () => {
  const gone = summariseBody([...Array(10)].map(() => frameSample({brightness:30})));
  assert.ok(gone.tips.some(t => /Stay in view/.test(t)));
  assert.ok(gone.tips.some(t => /too dark/.test(t)));
  assert.equal(summariseBody([frameSample(good)]), null);
  const basic = summariseBody([...Array(5)].map(() => frameSample({brightness:120, motion:30})), 'basic');
  assert.equal(basic.mode, 'basic');
  assert.ok(basic.tips.some(t => /Sit still/.test(t)));
});

test('report overview averages video answers', () => {
  assert.equal(bodyOverview([{}, {}]), null);
  const o = bodyOverview([{body:{score:8, tips:['a']}}, {body:{score:6, tips:['a','b']}}, {}]);
  assert.deepEqual(o, {score:7, answers:2, tips:['a','b']});
});

test('brightness and motion from pixels', () => {
  const grey = v => new Uint8ClampedArray([v,v,v,255, v,v,v,255]);
  const first = lumaStats(grey(100));
  assert.equal(Math.round(first.brightness), 100);
  assert.equal(first.motion, 0);
  assert.equal(Math.round(lumaStats(grey(140), first.luma).motion), 40);
});

test('interviewer tile shows the InterviewPilot AI name with animated parts', () => {
  const html = interviewer();
  assert.match(html, /role="img"/);
  assert.match(html, /InterviewPilot <em>AI<\/em>/);
  assert.doesNotMatch(html, /Maya/);
  for (const part of ['brand-mark', 'ring', 'voice-bars']) assert.ok(html.includes(part), part);
});
