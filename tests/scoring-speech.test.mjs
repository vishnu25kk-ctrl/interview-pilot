import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSpeech, offlineScore} from '../js/scoring.js';

test('speech mishearings are normalised', () => {
  assert.equal(normalizeSpeech('I used sequel and my sequel'), 'I used SQL and MySQL');
});

test('a vague but real SQL answer is not scored zero accuracy', () => {
  const q = {keyPoints:['task|problem|goal|project|built|created|loaded|load|transformed|transform|automated|migrated|analysed|analyzed|designed|wrote|queries|report',
    'choice|because|reason|so that|chose|instead|in order to|to improve|to reduce|needed to',
    'result|outcome|verified|validated|tested|checked|reduced|improved|saved|faster|accurate|delivered'], modelAnswer:'x'};
  const r = offlineScore(q, 'I used to sequel for a data load the data from using the snowflake and I used to load the sequel datas in a queries in advance form and like that extending the data transform data so most of the I will do in this');
  assert.ok(r.scores.Accuracy > 0 && r.scores.Accuracy < 7, String(r.scores.Accuracy));
  assert.ok(r.missed.includes('result'));
});
