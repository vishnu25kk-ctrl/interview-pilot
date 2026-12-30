import test from 'node:test';
import {finishAfterCurrent} from '../js/rounds.js';
import assert from 'node:assert/strict';
import * as storage from '../js/storage.js';
import * as scoring from '../js/scoring.js';
import {report, markdown} from '../js/report.js';
import {questions} from '../data/questions.js';

const result = (score, answer = 'My answer') => ({
  question:questions[0], answer, skipped:!answer, mode:'Offline', score,
  delivery:scoring.delivery(answer, 15, 75), covered:[], missed:[],
  scores:{Accuracy:score, Depth:score, Structure:score, Communication:score}
});

test('retries compare with the first score and report only the best answer', () => {
  const first = scoring.bestAttempt(undefined, result(4.3, 'First'));
  assert.equal(first.attempts, 1);
  const better = result(6.4, 'Best answer');
  const best = scoring.bestAttempt(first, better);
  assert.equal(scoring.attemptLabel(best, better), 'Attempt 2 · 6.4/10 (+2.1 since attempt 1)');
  const worse = result(3.1, 'Last answer');
  const final = scoring.bestAttempt(best, worse);
  assert.equal(scoring.attemptLabel(final, worse), 'Attempt 3 · 3.1/10 (-1.2 since attempt 1)');
  assert.equal(final.attempts, 3);
  assert.equal(final.score, 6.4);
  assert.equal(final.answer, 'Best answer');
  assert.equal(scoring.bestAttempt(final, result(0, '')).answer, 'Best answer');
  const session = {results:[final], role:'Analyst', date:0};
  for (const text of [report(session), markdown(session)]) {
    assert.match(text, /Best of 3 attempts/);
    assert.match(text, /Best answer/);
    assert.doesNotMatch(text, /Last answer/);
  }
  assert.doesNotMatch(report({results:[first]}), /Best of/);
});

test('practice streak counts unique consecutive calendar days through today or yesterday', () => {
  const dates = ['2024-02-29','2024-02-28','2024-03-01','2024-02-29','2024-02-26'];
  assert.equal(storage.streak(dates,'2024-03-01'), 3);
  assert.equal(storage.streak(dates,'2024-03-02'), 3);
  assert.equal(storage.streak(dates,'2024-03-03'), 0);
  assert.equal(storage.streak(['2025-12-31','2026-01-01'],'2026-01-01'), 2);
  assert.equal(storage.streak([], '2026-01-01'), 0);
  assert.equal(storage.streak(['2026-01-02','invalid'], '2026-01-01'), 0);
});

test('progress migrates old local dates and saves one date per day and one score per question', () => {
  const date = new Date(2025,11,31,23,59).getTime();
  let raw = JSON.stringify({history:[{date,role:'Analyst',score:7.4,breakdown:[],count:1}]});
  const store = {getItem:()=>raw, setItem:(k,v)=>{raw=v;}};
  const session = {date:new Date(2026,0,1,0,1).getTime(), role:'Analyst',
    results:[{...result(6.4), attempts:3, audio:'blob:private'}]};
  storage.saveSession(session,store);
  storage.saveSession(session,store);
  const progress = storage.loadProgress(store);
  assert.deepEqual(progress.dates.sort(), ['2025-12-31','2026-01-01']);
  assert.equal(progress.history[0].count, 1);
  assert.equal(progress.history[0].breakdown[0].attempts, 3);
  assert.doesNotMatch(raw, /blob:private|My answer/);
  assert.equal(storage.practiceLine(progress, '2026-01-01'), '2-day practice streak · 3 sessions · best score 7.4');
  for (let i=0; i<100; i++) storage.saveSession(session,store);
  const saved = storage.loadProgress(store);
  assert.equal(saved.history.length,100);
  assert.equal(storage.practiceLine(saved, '2026-01-01'), '2-day practice streak · 103 sessions · best score 7.4');
});

test('early completion exports the best attempt and omits the next question', () => {
  const best = scoring.bestAttempt(result(8,'Better answer'), result(5,'Worse answer'));
  const session = {questions:questions.slice(0,2), index:0, results:[best], role:'Analyst', date:0};
  finishAfterCurrent(session);
  for (const text of [report(session), markdown(session)]) {
    assert.match(text, /Better answer/);
    assert.doesNotMatch(text, /Worse answer/);
    assert.ok(!text.includes(questions[1].q));
  }
});
