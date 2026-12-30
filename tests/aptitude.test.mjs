import test from 'node:test';
import {finishAfterCurrent} from '../js/rounds.js';
import {practicalSummary} from '../js/practical.js';
import assert from 'node:assert/strict';
import {aptitudeSet} from '../data/aptitude.js';

test('long sets have different questions with one right choice among four', () => {
  for (const level of [1, 2, 3]) for (const focus of ['All', 'Quantitative', 'Logical']) {
    const set = aptitudeSet({level, count:1000, focus});
    assert.equal(set.length, 1000);
    assert.equal(new Set(set.map(q => q.q)).size, 1000);
    for (const q of set) {
      assert.equal(new Set(q.options).size, 4, q.q);
      assert.ok(q.answer >= 0 && q.modelAnswer.startsWith(q.options[q.answer].replace(/\.$/, '')), q.q);
      assert.ok(!/undefined|NaN|Infinity|\.\.|\b\d*1[1-3](?:st|nd|rd)|[^1]1th|[^1]2th|[^1]3th/.test([q.q, q.modelAnswer, ...q.options].join(' ')), q.q + ' ' + q.modelAnswer);
      if (focus !== 'All') assert.equal(q.category, focus);
    }
  }
});

// Work the answers out again from the wording, independently of the generator.
test('generated answers are right', () => {
  const nums = s => (s.replace(/(\d),(?=\d)/g, '$1').match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  let checked = 0;
  for (const level of [1, 2, 3]) for (const q of aptitudeSet({level, count:1500, focus:'Quantitative'}).concat(aptitudeSet({level, count:600, focus:'Logical'}))) {
    const [a, b, c] = nums(q.q), pick = q.options[q.answer], got = nums(pick)[0];
    let want;
    if (/^What is \d+% of/.test(q.q)) want = a * b / 100;
    else if (/^A can finish/.test(q.q)) want = 1 / (1 / a + 1 / b);
    else if (/^A and B together/.test(q.q)) want = 1 / (1 / a - 1 / b);
    else if (/^A train/.test(q.q)) want = a / (b * 1000 / 3600);
    else if (/^A bus/.test(q.q)) want = 2 * a / (a / b + a / c);
    else if (/^What is the simple/.test(q.q)) want = a * b * c / 100;
    else if (/^What is the compound/.test(q.q)) want = a * (1 + b / 100) ** 2 - a;
    else if (/^A shop marks/.test(q.q)) want = 100 * (1 + a / 100) * (1 - b / 100) - 100;
    else if (/^The average of/.test(q.q)) want = (a + 1) * c - a * b;
    else if (/smaller angle/.test(q.q)) { const d = Math.abs((a % 12) * 30 + b / 2 - b * 6); want = Math.min(d, 360 - d); }
    else if (/last digit/.test(q.q)) want = Number(BigInt(a) ** BigInt(b) % 10n);
    else if (/straight line/.test(q.q)) want = Math.hypot(a, b);
    else if (/salary of/.test(q.q)) want = a * (1 + b / 100) * (1 - c / 100);
    else continue;
    checked++;
    assert.ok(Math.abs(want - got) < 1e-6, `${q.q} → ${pick}, expected ${want}`);
  }
  assert.ok(checked > 1000, String(checked));
});

test('partial aptitude round counts correct, wrong and skipped answers', () => {
  const questions = aptitudeSet({level:1, count:5, focus:'Quantitative'});
  const results = [10,0,0].map((score,i)=>({question:questions[i], score, skipped:i === 2, delivery:{seconds:5,limit:60}}));
  const session = {questions, index:2, results};
  finishAfterCurrent(session);
  const summary = practicalSummary(results);
  assert.equal(session.questions.length, 3);
  assert.equal(summary.score, 3.3);
  assert.equal(summary.right, 1);
  assert.equal(summary.topics.reduce((sum,t)=>sum+t.total,0), 3);
});
