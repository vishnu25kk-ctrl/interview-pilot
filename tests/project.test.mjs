import test from 'node:test';
import {finishAfterCurrent} from '../js/rounds.js';
import assert from 'node:assert/strict';
import { questions, selectQuestions } from '../data/questions.js';
import { offlineScore, delivery } from '../js/scoring.js';
import { reviseQueue, saveSession, loadProgress } from '../js/storage.js';
import { summarise, markdown } from '../js/report.js';

test('every bank question has a unique ID and a usable rubric', () => {
  assert.ok(questions.length >= 60);
  assert.equal(new Set(questions.map(q=>q.q)).size,questions.length);
  assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
  for (const q of questions) {
    assert.ok(q.timeSec >= 45 && q.difficulty && q.category && q.modelAnswer.length > 70, q.q);
    assert.ok(q.keyPoints.length >= 3 && q.keyPoints.every(p=>p.includes('|')), q.q);
    assert.ok(offlineScore(q,q.modelAnswer).scores.Accuracy >= 7, q.q);
  }
});

test('data specialities still support focused practice within the combined pack', () => {
  for (const [title,track] of [['Power BI Developer','bi'],['SQL Analyst','sql'],['Data Engineer','de']]) {
    const set = selectQuestions({role:'data',title,round:'Technical',count:12,level:2});
    const bank = set.filter(q=>!q.personal);
    assert.ok(bank.length >= 10 && bank.every(q=>q.id.startsWith(track+'-')));
  }
});

const question = questions[0];
const result = score => ({question, score, scores:{Accuracy:score,Depth:score,Structure:score,Communication:score},
  delivery:delivery('I checked values', 18, 90), answer:'private text', missed:['target'], covered:[], better:'example'});
test('weak questions return after a day, successful reviews space out then retire', () => {
  const day = 86400000;
  let queue = reviseQueue([], [result(4)], 0);
  assert.equal(queue[0].due, day);
  queue = reviseQueue(queue, [result(8)], day);
  assert.equal(queue[0].due, 4*day);
  queue = reviseQueue(queue, [result(9)], 4*day);
  assert.equal(queue[0].due, 11*day);
  assert.deepEqual(reviseQueue(queue,[result(8)],11*day), []);
  assert.equal(reviseQueue([], [result(9)], 0).length, 0);
});

test('report averages dimensions, counts skips, excludes a skipped strongest answer and exports details', () => {
  const summary = summarise([result(8), {...result(0),skipped:true,delivery:delivery('',10,90)}]);
  assert.equal(summary.score, 4);
  assert.equal(summary.scores.Depth, 4);
  assert.equal(summary.strongest.score, 8);
  assert.equal(summary.words, 3);
  assert.equal(summary.fixes.length, 3);
  assert.equal(summarise([{...result(0), skipped:true}]).strongest, undefined);
  const md = markdown({date:0, role:'SQL', results:[result(8)]});
  assert.ok(md.includes(question.q) && md.includes('private text') && md.includes('example'));
});

test('persisted progress contains no raw answers, resume or credentials', () => {
  const items = new Map();
  const store = {getItem:k=>items.get(k), setItem:(k,v)=>items.set(k,v)};
  saveSession({date:1,role:'SQL', results:[result(4)],resume:'private text',key:'private text'}, store);
  const saved = loadProgress(store);
  assert.equal(saved.history.length, 1);
  assert.equal(saved.queue.length, 1);
  assert.ok(!JSON.stringify([...items]).includes('private text'));
  assert.deepEqual(loadProgress({getItem:()=>'{invalid'}), {history:[],queue:[]});
  assert.deepEqual(loadProgress({getItem:()=>'{"history":[null,{}],"queue":[null,{"step":1}]}'}), {history:[],queue:[]});
});

test('AI responses that echo personal text stay out of history and review storage', () => {
  const store = {getItem:()=>null, setItem:(key,value)=>{store.data=value;}};
  const generated = {...question, generated:true, id:'custom-private', category:'private',
    q:'private details?', modelAnswer:'private reply'};
  saveSession({date:1,role:'SQL',results:[{...result(4),question:generated}]},store);
  assert.ok(!store.data.includes('private'));
  assert.equal(JSON.parse(store.data).history[0].score,4);
});

test('early reports and private history count only submitted and skipped questions', () => {
  for (const scores of [[8,6,7],[8,6,0]]) {
    const items = new Map();
    const store = {getItem:k=>items.get(k), setItem:(k,v)=>items.set(k,v)};
    const results = scores.map((score,i)=>({...result(score), question:questions[i], skipped:score === 0}));
    const session = {questions:questions.slice(0,10), index:2, results, date:1, role:'SQL', resume:'private text'};
    finishAfterCurrent(session);
    const average = scores[2] ? 7 : 4.7;
    assert.equal(summarise(results).score, average);
    saveSession(session,store);
    const {history, queue} = loadProgress(store);
    assert.equal(history.length, 1);
    assert.equal(history[0].count, 3);
    assert.equal(history[0].score, average);
    assert.deepEqual(history[0].breakdown.map(r=>r.skipped), scores.map(s=>s === 0));
    assert.deepEqual(queue.map(r=>r.question.id), results.filter(r=>r.score < 7).map(r=>r.question.id));
    assert.doesNotMatch(JSON.stringify([...items]), /private text/);
  }
});
