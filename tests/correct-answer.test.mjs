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
  assert.match(q.modelAnswer, /I used SQL to build/);
  assert.equal(q.pointLabels[1], 'Why you chose this approach');
  assert.doesNotMatch(q.modelAnswer, /\{/);
  const r = {question:q, answer:'I like pizza', delivery:delivery('I like pizza',10,90), skipped:false, ...offlineScore(q,'I like pizza')};
  const html = review(r);
  assert.match(html, /did not cover what the question asks/);
  assert.match(html, /Correct answer/);
  assert.match(html, /I used SQL to build/);
  assert.match(html, /How to answer/);
  assert.match(markdown({role:'Data Engineer', round:'Mixed', date:Date.now(), results:[r]}), /### Correct answer/);
});

test('a partly right answer gets a partly right verdict naming the missed points', async () => {
  const {verdict} = await import('../js/report.js');
  const v = verdict({skipped:false, covered:['A real task where you used it'], missed:['Why you chose this approach','The result and how you checked it'], score:4.3, scores:{Accuracy:3.3}});
  assert.match(v, /^Partly right\. You covered 1 of 3/);
  assert.match(v, /why you chose this approach/);
});
