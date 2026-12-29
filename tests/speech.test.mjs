import test from 'node:test';
import assert from 'node:assert/strict';
import { listen, speak } from '../js/speech.js';

class Recognition {
  start() { this.onstart(); }
  stop() { this.onend(); }
  result(text, isFinal) {
    this.onresult({results:[Object.assign([{transcript:text}], {isFinal})]});
  }
}

test('speech replaces interim text, retains final words and excludes initial and trailing silence', async () => {
  const recognition = new Recognition();
  let now = 0, transcript;
  const mic = listen({recognition, now:()=>now, onText:t=>{transcript=t;}, onEnd:()=>{}});
  assert.ok(recognition.continuous && recognition.interimResults);
  now = 2400;
  recognition.onspeechstart();
  recognition.result('I can',false);
  assert.equal(transcript,'I can');
  now = 4400;
  recognition.result('I can explain this',true);
  assert.equal(transcript,'I can explain this');
  now = 8200;
  const result = await mic.stop();
  assert.equal(result.seconds, 2);
  assert.equal(result.text,'I can explain this');
});

test('denied mic yields a typing notice without losing the answer', async () => {
  const recognition = new Recognition();
  let notice;
  const mic = listen({recognition, onText:()=>{}, onEnd:r=>{notice=r.notice;}});
  recognition.onerror({error:'not-allowed'});
  const result = await mic.stop();
  assert.match(notice,/permission|blocked/i);
  assert.match(notice,/typ/i);
  assert.equal(result.text,'');
});

test('hands-free only submits after four seconds of silence following speech', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const recognition = new Recognition();
  let auto = false;
  const mic = listen({recognition, onText:()=>{}, handsFree:()=>true, onEnd:r=>{auto=r.auto;}});
  t.mock.timers.tick(5000);
  assert.equal(auto, false);
  recognition.result('Interim',false);
  t.mock.timers.tick(3500);
  recognition.result('An answer',true);
  t.mock.timers.tick(3999);
  assert.equal(auto,false);
  t.mock.timers.tick(1);
  assert.equal(auto,true);
  await mic.stop();
});

test('a natural recognition end preserves the remaining hands-free delay', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const recognition = new Recognition();
  let end;
  listen({recognition, onText:()=>{}, handsFree:()=>true, onEnd:r=>{end=r;}});
  recognition.result('My last words',true);
  t.mock.timers.tick(2700);
  recognition.onend();
  t.mock.timers.tick(1299);
  assert.equal(end,undefined);
  t.mock.timers.tick(1);
  assert.equal(end.auto,true);
});

test('manual stop cancels a pending hands-free submission', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const recognition = new Recognition();
  const ended = [];
  const mic = listen({recognition, onText:()=>{}, handsFree:()=>true, onEnd:r=>ended.push(r.auto)});
  recognition.result('A sentence',true);
  recognition.onend();
  await mic.stop();
  t.mock.timers.tick(4000);
  assert.deepEqual(ended,[false]);
});

test('personalised questions use only on-device speech synthesis', t => {
  const remote = {lang:'en-US',localService:false}, local = {lang:'en-GB',localService:true};
  let spoken, notice;
  const voices = [remote];
  globalThis.speechSynthesis = {getVoices:()=>voices, speak(utterance){spoken = utterance; utterance.onend();}};
  globalThis.SpeechSynthesisUtterance = class { constructor(text){this.text = text;} };
  t.after(()=>{delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance;});
  speak('Private project',message=>{notice=message;},true);
  assert.equal(spoken,undefined);
  assert.match(notice,/local|on.device/i);
  voices.push(local);
  speak('Private project',()=>{},true);
  assert.equal(spoken.voice,local);
  assert.equal(spoken.text,'Private project');
});

test('speech without recognisable words is reported once, and real words reset it', () => {
  const recognition = {start() {}, stop() {}};
  let unclear = 0;
  listen({onText() {}, onEnd() {}, onUnclear:() => { unclear++; }, recognition});
  const say = text => recognition.onresult({results:[[{transcript:text}]]});
  say(''); say('');
  assert.equal(unclear, 0);
  say(''); say('');
  assert.equal(unclear, 1);
  say('hello'); say(''); say('');
  assert.equal(unclear, 1);
});
