import test from 'node:test';
import assert from 'node:assert/strict';
import { questions, selectQuestions } from '../data/questions.js';
import { offlineScore, delivery } from '../js/scoring.js';
import { reviseQueue, saveSession, loadProgress } from '../js/storage.js';
import { summarise, markdown } from '../js/report.js';

test('original bank covers all four tracks with valid, usable rubrics', () => {
  assert.ok(questions.length >= 60);
  assert.equal(new Set(questions.map(q=>q.q)).size,questions.length);
  assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
  for (const q of questions) {
    assert.ok(q.timeSec >= 45 && q.difficulty && q.category && q.modelAnswer.length > 70, q.q);
    assert.ok(q.keyPoints.length >= 3 && q.keyPoints.every(p=>p.includes('|')), q.q);
    assert.ok(offlineScore(q,q.modelAnswer).scores.Accuracy >= 7, q.q);
  }
});

test('every setup yields the requested count of distinct, relevant questions', () => {
  for (const role of ['bi','sql','de','hr']) for (const round of ['Technical','HR','Mixed']) {
    for (const count of [5,8,12]) for (const level of [1,2,3]) {
      const set = selectQuestions({role, round, count, level});
      assert.equal(new Set(set.map(q=>q.id)).size, count);
      if (round === 'HR') assert.ok(set.every(q=>q.behavioural));
      if (round === 'Technical' && role !== 'hr') assert.ok(set.every(q=>q.role===role));
      if (round === 'Mixed') assert.ok(set.some(q=>q.behavioural) && set.some(q=>!q.behavioural));
    }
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
