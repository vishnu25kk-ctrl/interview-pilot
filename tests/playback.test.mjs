import test from 'node:test';
import assert from 'node:assert/strict';
import * as speech from '../js/speech.js';

function camera(t, getUserMedia) {
  let stopped = 0;
  const stream = {getTracks:()=>[{stop(){stopped++;}}]};
  class Recorder {
    start() { this.state = 'recording'; }
    stop() {
      this.state = 'inactive';
      queueMicrotask(()=>{
        this.ondataavailable({data:new Blob(['sound'],{type:'audio/webm'})});
        this.onstop();
      });
    }
  }
  globalThis.MediaRecorder = Recorder;
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:getUserMedia ?? (async ()=>stream)}});
  t.after(()=>{delete globalThis.MediaRecorder; delete navigator.mediaDevices;});
  return {stream, stopped:()=>stopped};
}

test('recorded mic segments become playable object URLs and are revoked on disposal', async t=>{
  const mic = camera(t);
  const clips = [];
  const audio = speech.answerAudio(url=>clips.push(url));
  for (let i=0;i<2;i++) {
    await audio.start();
    audio.stop();
    await Promise.resolve();
  }
  assert.equal(mic.stopped(),2);
  assert.equal(clips.length,2);
  for (const url of clips) {
    assert.match(url,/^blob:/);
    assert.equal(await (await fetch(url)).text(),'sound');
  }
  audio.dispose();
  for (const url of clips) await assert.rejects(fetch(url));
});

test('leaving while permission or final audio is pending releases the mic and produces no clip', async t=>{
  let grant;
  const mic = camera(t,()=>new Promise(resolve=>{grant=resolve;}));
  const clips = [];
  for (const late of [true,false]) {
    const audio = speech.answerAudio(url=>clips.push(url));
    const starting = audio.start();
    if (late) audio.dispose();
    grant(mic.stream);
    await starting;
    if (!late) audio.dispose();
    await Promise.resolve();
  }
  assert.equal(mic.stopped(),2);
  assert.deepEqual(clips,[]);
});

test('denied permission and missing recorder are silent and do not block speech', async t=>{
  camera(t,async ()=>{throw Error('denied');});
  const clips = [];
  const audio = speech.answerAudio(url=>clips.push(url));
  await audio.start();
  audio.stop();
  delete globalThis.MediaRecorder;
  await audio.start();
  audio.dispose();
  assert.deepEqual(clips,[]);
});
