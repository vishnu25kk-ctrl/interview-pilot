import test from 'node:test';
import assert from 'node:assert/strict';
import {listen} from '../js/speech.js';
import {loadSettings, saveSettings} from '../js/storage.js';
import {offlineScore,delivery} from '../js/scoring.js';
import {review} from '../js/report.js';
import {assess} from '../js/ai.js';

const question = {q:'What was your task?',keyPoints:['task','result'],modelAnswer:'Describe the task and result.'};

test('speaking language defaults to English (India), persists valid choices and ignores invalid values', t=>{
  let saved;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>saved,setItem:(k,v)=>{saved=v;}}});
  t.after(()=>{delete globalThis.localStorage;});
  assert.equal(loadSettings().language,'en-IN');
  for (const language of ['en-IN','en-US','en-GB','hi-IN','ta-IN','te-IN','kn-IN','ml-IN','mr-IN','bn-IN']) {
    saveSettings({language});
    assert.equal(loadSettings().language,language);
  }
  saveSettings({language:'xx'});
  assert.equal(loadSettings().language,'en-IN');
});

test('speech recognition uses the selected language or the Indian English default', async ()=>{
  for (const language of [undefined,'te-IN','en-GB']) {
    const recognition = {start(){this.onstart();},stop(){this.onend();}};
    const mic = listen({recognition,language,onText:()=>{},onEnd:()=>{}});
    assert.equal(recognition.lang,language ?? 'en-IN');
    await mic.stop();
  }
});

test('non-English offline feedback explains the limitation and still measures words and pace', ()=>{
  const answer = 'मैंने काम किया';
  const metrics = delivery(answer,20,90,2,3);
  assert.equal(metrics.words,3);
  const html = review({question,answer,delivery:metrics,...offlineScore(question,answer,'hi-IN')});
  assert.ok(html.includes('Offline scoring understands English only. Add a Gemini key to score answers in Hindi.'));
  assert.match(html,/WPM<\/dt><dd>90/);
  assert.doesNotMatch(review({question,answer,delivery:metrics,...offlineScore(question,answer,'en-GB')}),/English only/);
});

test('AI scoring asks for meaning and simple English feedback in both answer fields', async t=>{
  let prompt;
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    prompt = JSON.parse(init.body).messages[0].content;
    const data = {score:7,scores:{Accuracy:7,Depth:7,Structure:7,Communication:7},covered:[0],
      better:'My task was [task].',ideal:'A clear answer names the task and result.'};
    return Response.json({choices:[{message:{content:JSON.stringify(data)}}]});
  });
  await assess(question,'நான்',false,{provider:'openai',key:'test',language:'ta-IN'});
  assert.match(prompt,/Tamil/);
  assert.match(prompt,/meaning/i);
  assert.match(prompt,/better.*ideal.*simple English/i);
});
