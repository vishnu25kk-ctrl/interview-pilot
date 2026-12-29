import test from 'node:test';
import assert from 'node:assert/strict';
import { countFillers, countWords, wpm, delivery, offlineScore } from '../js/scoring.js';
import { parseJSON, complete, validateQuestions, validateScore, assess } from '../js/ai.js';

const q = { q: 'How does this join work?', category: 'SQL', timeSec: 90,
  keyPoints: ['left rows|all customers', 'nulls?|missing values', 'matching keys?|join condition'],
  modelAnswer: 'Keep left rows, use matching keys and return nulls for missing values.' };

test('counts whole fillers, multi-word fillers and contractions', () => {
  assert.equal(countFillers('Um, uh, like ... basically ACTUALLY, you know, so, um.'), 8);
  assert.equal(countFillers('Unlike some columns, the summary is sortable.'), 0);
  assert.equal(countWords("I'm checking year-to-date totals."), 4);
  assert.equal(countWords('  ... '), 0);
});

test('pace uses speaking time and excludes typed words, even in a mixed answer', () => {
  assert.equal(wpm(60, 30), 120);
  assert.equal(wpm(12, 0), 0);
  const d = delivery('I think so', 42, 90, 1, 2);
  assert.deepEqual({words:d.words, fillers:d.fillers, seconds:d.seconds, limit:d.limit,
    speechSeconds:d.speechSeconds, spokenWords:d.spokenWords, wpm:d.wpm},
    {words: 3, fillers: 1, seconds: 42, limit: 90, speechSeconds: 1, spokenWords: 2, wpm: 120});
  assert.equal(typeof d.confidence, 'number', 'delivery includes confidence score');
  assert.equal(delivery('Typing only', 45, 60).wpm, null);
});

test('offline scoring matches rubric alternatives and gives useful feedback', () => {
  const good = offlineScore(q, 'First keep all customers. Then match on matching keys. For example, missing values appear as NULL.');
  assert.equal(good.covered.length, 3);
  assert.deepEqual(good.missed, []);
  assert.equal(good.scores.Accuracy, 10);
  assert.ok(good.score > 7 && good.score <= 10);
  const partial = offlineScore(q, 'All customers');
  assert.ok(partial.score < good.score);
  assert.deepEqual(partial.missed, ['nulls', 'matching keys']);
  assert.ok(partial.better.includes('left rows'));
  assert.equal(offlineScore(q, '   ').score, 0);
  assert.equal(offlineScore(q, 'nullable').covered.length, 0);
});

test('behavioural structure rewards evidence of STAR over unrelated length', () => {
  const hr = { ...q, behavioural: true };
  const story = 'When demand spiked, my goal was to protect delivery. I prioritised urgent work. As a result, delays fell.';
  assert.equal(offlineScore(hr, story).scores.Structure, 10);
  assert.ok(offlineScore(hr, 'It was fine. '.repeat(15)).scores.Structure < 5);
});

test('AI JSON accepts arrays, objects and fenced blocks, rejects broken JSON', () => {
  assert.deepEqual(parseJSON(' {"score": 5} '), {score:5});
  assert.deepEqual(parseJSON('```json\n[{"q":"Hi?"}]\n```'), [{q:'Hi?'}]);
  assert.deepEqual(parseJSON('Here it is:\n```\n{"a":"}"}\n```'), {a:'}'});
  assert.throws(() => parseJSON('{"score": 8'));
  assert.throws(() => validateQuestions([{}], 1, {}));
  assert.throws(() => validateScore({score:50}, q));
});

test('malformed or duplicated AI questions cannot replace the bank', () => {
  const config = {role:'sql', level:1, round:'Technical'};
  assert.throws(() => validateQuestions([q,q], 2, config));
  const [item] = validateQuestions([{...q,keyPoints:['a.*','join condition']}], 1, config);
  assert.equal(offlineScore(item, 'any string').covered.length, 0);
});

test('Gemini and OpenAI use the selected endpoint, header and JSON response format', async t => {
  const key = 'test-only';
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const body = JSON.parse(init.body);
    assert.equal(url.includes(key), false);
    if (url.startsWith('https://generativelanguage.googleapis.com/')) {
      assert.match(url, /gemini-3\.5-flash-lite:generateContent$/);
      assert.equal(init.headers['x-goog-api-key'], key);
      assert.equal(body.generationConfig.responseMimeType, 'application/json');
      return Response.json({candidates:[{content:{parts:[{text:'{"value":42}'}]}}]});
    }
    assert.equal(url, 'https://api.openai.com/v1/chat/completions');
    assert.equal(init.headers.Authorization, 'Bearer test-only');
    assert.equal(body.model, 'gpt-4.1-mini');
    assert.equal(body.response_format.type, 'json_object');
    return Response.json({choices:[{message:{content:'{"value":12}'}}]});
  });
  assert.equal((await complete('Answer in JSON', {json:true, provider:'gemini', key})).value, 42);
  assert.equal((await complete('Answer in JSON', {json:true, provider:'openai', key})).value, 12);
});

test('provider errors surface actionable, safe messages', async t => {
  let status = 401;
  t.mock.method(globalThis, 'fetch', async () => new Response('sensitive', {status}));
  await assert.rejects(complete('hello', {key:'test-only'}), /key/i);
  status = 429;
  await assert.rejects(complete('hello', {key:'test-only'}), /limit|quota/i);
});

test('a rewrite that adds a personal achievement or unsupported metric falls back to the reference', async t => {
  const data = {score:6, scores:{Accuracy:8,Depth:5,Structure:5,Communication:6},covered:[0]};
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    choices:[{message:{content:JSON.stringify(data)}}]
  }));
  const check = () => assess(q,'I checked the left rows.',false,{provider:'openai',key:'test-only'});
  for (const better of ['This cut latency by 45%.', 'I led a team and delivered a new product.']) {
    data.better = better;
    const feedback = await check();
    assert.equal(feedback.better,q.modelAnswer);
    assert.equal(feedback.score,6);
    assert.ok(feedback.referenceOnly);
  }
  data.better = 'I checked the left rows for missing values.';
  assert.equal((await check()).better,data.better);
});
