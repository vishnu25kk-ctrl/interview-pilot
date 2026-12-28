import test from 'node:test';
import assert from 'node:assert/strict';
import { stem, matchCredit, offlineScore } from '../js/scoring.js';

test('stem folds common word variants', () => {
  assert.equal(stem('filters'), stem('filter'));
  assert.equal(stem('filtering'), stem('filtered'));
  assert.equal(stem('replaces'), stem('replace'));
});

test('curated key point matches word variants, not only exact regex', () => {
  assert.equal(matchCredit('It changes the filters context of the measure', 'filter context|modifies filters?', false), 1);
  assert.equal(matchCredit('CALCULATE with filters', 'filter context', false), 0.5);
  assert.equal(matchCredit('I like pizza', 'filter context|modifies filters?', false), 0);
});

test('partly relevant answer gets partial accuracy instead of zero', () => {
  const q = { keyPoints: ['filter context|modifies filters?', 'replace|overwrite|overrides?|replaces', 'KEEPFILTERS|intersect', 'context transition|row context'],
    modelAnswer: 'x', generated: false };
  const r = offlineScore(q, 'CALCULATE changes how filters apply and replaces an existing filter on that column.');
  assert.ok(r.scores.Accuracy > 0, 'accuracy should be above zero');
  assert.ok(r.covered.length >= 2);
  const none = offlineScore(q, 'I enjoy working in teams and meeting deadlines.');
  assert.equal(none.scores.Accuracy, 0);
});
