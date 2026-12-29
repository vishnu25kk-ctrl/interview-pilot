import test from 'node:test';
import assert from 'node:assert/strict';
import {tailor, topUp} from '../js/ai.js';
import {listen, speak} from '../js/speech.js';
import {countWords, answerMethod, delivery, offlineFollowUp, offlineScore} from '../js/scoring.js';
import {selectQuestions} from '../data/questions.js';
import {requestCamera} from '../js/body.js';
import {markdown, methodSummary, report} from '../js/report.js';
import {loadSettings} from '../js/storage.js';

class Recognition {
  starts = 0;
  start() { this.starts++; this.onstart?.(); }
  stop() { this.onend(); }
  hear(text) { this.onresult({results:[[{transcript:text}]]}); }
}

test('an answer continues across browser recognition runs without losing words or submitting early', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const recognition = new Recognition();
  let heard, ended;
  const mic = listen({recognition, handsFree:()=>true, silence:6000, onText:text=>{heard = text;}, onEnd:r=>{ended = r;}});
  recognition.hear('First part');
  recognition.onend();
  t.mock.timers.tick(400);
  assert.equal(recognition.starts,2);
  t.mock.timers.tick(4000);
  recognition.hear('second part');
  assert.equal(heard,'First part second part');
  t.mock.timers.tick(5999);
  assert.equal(ended,undefined);
  t.mock.timers.tick(1);
  await mic.stop();
  assert.equal(ended.auto,true);
  assert.equal(ended.text,'First part second part');
});

test('silence before the first word keeps listening, and a mic that cannot stay on ends with a typing notice', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const recognition = new Recognition();
  let ended;
  listen({recognition, handsFree:()=>true, onText:()=>{}, onEnd:r=>{ended = r;}});
  recognition.onerror({error:'no-speech'});
  recognition.onend();
  t.mock.timers.tick(400);
  assert.equal(ended,undefined);
  assert.equal(recognition.starts,2);
  for (let i=0;i<6 && !ended;i++) { recognition.onend(); t.mock.timers.tick(400); }
  assert.match(ended.notice,/type/);
});

test('the silence countdown is reported and cancelled when speech resumes', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const recognition = new Recognition(), quiet = [];
  listen({recognition, handsFree:()=>true, silence:6000, onQuiet:ms=>quiet.push(ms), onText:()=>{}, onEnd:()=>{}});
  recognition.hear('Hello');
  recognition.onspeechstart();
  assert.deepEqual(quiet,[6000,0]);
});

test('natural speech without punctuation earns credit on resume questions; unrelated speech does not', () => {
  const question = selectQuestions({role:'data',title:'Data Analyst',round:'Resume deep-dive',count:8,level:2},
    {skills:['SQL'],highlights:['Built sales dashboards'],gaps:[]}).find(q=>/personally contribute/.test(q.q));
  const good = offlineScore(question,'I built a sales dashboard for regional managers because they wanted one view of revenue I handled the data model by myself and it reduced monthly reporting time by 40% and the team still uses it every week');
  assert.ok(good.score >= 7,String(good.score));
  const poor = offlineScore(question,'I like pizza and the weather is nice today and tomorrow too');
  assert.equal(poor.scores.Accuracy,0);
  const next = offlineFollowUp(question,poor);
  assert.ok(next.followUp && next.keyPoints.length === 1 && next.pointLabels[0] === poor.missed[0]);
  assert.equal(offlineFollowUp(question,good),null);
  assert.equal(offlineFollowUp(next,poor),null);
});

test('curly apostrophes stay inside one word', () => assert.equal(countWords('I don\u2019t know'),3));

test('voice and hands-free are on by default, also for settings saved before voice-first practice', t => {
  let saved = '{"handsFree":false,"pause":99}';
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>saved}});
  t.after(()=>{delete globalThis.localStorage;});
  assert.deepEqual([loadSettings().voice,loadSettings().handsFree,loadSettings().pause],[true,true,6]);
  saved = '{"voice":true,"handsFree":false,"pause":10}';
  assert.deepEqual([loadSettings().handsFree,loadSettings().pause],[false,10]);
});

test('a camera that is briefly unavailable is retried, but a blocked camera is not', async t => {
  let calls = 0, name = 'NotFoundError';
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async ()=>{
    if (++calls < 3) throw Object.assign(new Error('camera'),{name});
    return 'stream';
  }}});
  t.after(()=>{delete navigator.mediaDevices;});
  assert.equal(await requestCamera(4,1),'stream');
  assert.equal(calls,3);
  calls = 0; name = 'NotAllowedError';
  await assert.rejects(requestCamera(4,1));
  assert.equal(calls,1);
});

test('each answer is labelled as voice, typed or both, and the report counts them', () => {
  assert.equal(answerMethod({spoken:true}),'voice');
  assert.equal(answerMethod({typed:true}),'typed');
  assert.equal(answerMethod({spoken:true,typed:true}),'both');
  assert.equal(answerMethod({}),null);
  const [question] = selectQuestions({role:'data',title:'Data Analyst',round:'Resume deep-dive',count:1,level:2});
  const result = method => ({question, answer:method ? 'I built it' : '', method, skipped:!method,
    delivery:delivery('I built it',10,90), ...offlineScore(question,'I built it')});
  const results = ['voice','voice','typed','both',null].map(result);
  assert.equal(methodSummary(results),'2 by voice · 1 typed · 1 voice + typed');
  const session = {role:'Data Analyst',round:'Technical',date:0,results};
  assert.match(report(session),/data-method="typed"/);
  assert.match(markdown(session),/Answers: 2 by voice/);
});

test('a target company gets its own questions without an AI key, and the count stays exact', () => {
  for (const round of ['Technical','HR','Mixed','Resume deep-dive']) for (const count of [1,2,8,300]) {
    const set = selectQuestions({role:'data',title:'Data Analyst',round,count,level:2,company:'TCS'},{skills:[],highlights:[],gaps:[]});
    assert.equal(set.length,count);
    assert.equal(set.some(q=>/TCS/.test(q.q)),count > 1);
  }
});

test('reading aloud moves on when the browser never reports the end', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const saved = [globalThis.speechSynthesis, globalThis.SpeechSynthesisUtterance];
  t.after(() => { [globalThis.speechSynthesis, globalThis.SpeechSynthesisUtterance] = saved; });
  globalThis.SpeechSynthesisUtterance = class {};
  globalThis.speechSynthesis = {getVoices:()=>[], cancel() {}, speak:u=>u.onstart()};
  let done = 0;
  speak('Short question?',()=>{ done++; });
  t.mock.timers.tick(5000);
  assert.equal(done,0);
  t.mock.timers.tick(1000);
  assert.equal(done,1);
});

test('one malformed AI question does not discard the good ones', async t => {
  const row = i=>({q:`Question ${i}?`,category:'Topic',keyPoints:i ? ['a point','b point'] : ['only one'],modelAnswer:'Answer',timeSec:90});
  let calls = 0;
  t.mock.method(globalThis,'fetch',async () => new Response(JSON.stringify({candidates:[{content:{parts:[{text:
    JSON.stringify({questions:calls++ ? [row(9)] : [0,1,2].map(row)})}]}}]})));
  const list = await tailor({role:'data',title:'Data Analyst',round:'Mixed',level:2,experience:'2–5 yrs',count:3},'','',{provider:'gemini',key:'k'});
  assert.deepEqual(list.map(q=>q.q),['Question 1?','Question 2?','Question 9?']);
  assert.equal(calls,2);
  assert.equal(topUp(list.slice(0,1),[{q:'x'},{q:'y'}],2).length,2);
});
