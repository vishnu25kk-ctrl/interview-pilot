import test from 'node:test';
import assert from 'node:assert/strict';
import {selectQuestions} from '../data/questions.js';
import {review, markdown} from '../js/report.js';
import {offlineScore, delivery} from '../js/scoring.js';

test('a wrong answer shows a concrete correct answer for the exact question', () => {
  const qs = selectQuestions({role:'other', title:'Data Engineer', round:'Mixed', level:2, count:12},
    {skills:['SQL'], highlights:['Built Snowflake pipelines']});
  const q = qs.find(x => /used SQL/.test(x.q));
  assert.ok(q, 'skill question selected');
  assert.match(q.modelAnswer, /I used SQL to/);
  assert.doesNotMatch(q.modelAnswer, /\{/);
  const r = {question:q, answer:'I like pizza', delivery:delivery('I like pizza',10,90), skipped:false, ...offlineScore(q,'I like pizza')};
  const html = review(r);
  assert.match(html, /did not cover what the question asks/);
  assert.match(html, /Correct answer/);
  assert.match(html, /I used SQL to/);
  assert.match(html, /How to answer/);
  assert.match(markdown({role:'Data Engineer', round:'Mixed', date:Date.now(), results:[r]}), /### Correct answer/);
});
