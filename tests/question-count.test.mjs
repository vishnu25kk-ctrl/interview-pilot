import test from 'node:test';
import assert from 'node:assert/strict';
import {selectQuestions} from '../data/questions.js';
import {tailor, BATCH} from '../js/ai.js';

const profile = {skills:['SQL','Power BI'], highlights:['Built Snowflake views']};

test('offline returns every unique question it has for big counts, never duplicates', () => {
  const qs = selectQuestions({role:'data', title:'Power BI Developer', round:'Mixed', level:3, count:150}, profile);
  assert.ok(qs.length > 12, String(qs.length));
  assert.ok(qs.length <= 150);
  assert.equal(new Set(qs.map(q => q.q)).size, qs.length);
});

test('small counts still return exactly that many', () => {
  for (const count of [1, 5, 8, 20]) {
    const qs = selectQuestions({role:'data', title:'Power BI Developer', round:'Mixed', level:2, count}, profile);
    assert.equal(qs.length, count);
  }
});

test('AI generates 100 questions in batches without duplicates', async () => {
  let n = 0, calls = 0;
  globalThis.fetch = async (url, init) => {
    calls++;
    const size = Number(JSON.parse(init.body).contents[0].parts[0].text.match(/Generate exactly (\d+)/)[1]);
    const questions = Array.from({length:size}, () => ({q:'Question number ' + (++n) + '?', category:'Skills', behavioural:false,
      keyPoints:['one','two','three'], modelAnswer:'Answer.', timeSec:90}));
    return {ok:true, status:200, json:async () => ({candidates:[{content:{parts:[{text:JSON.stringify({questions})}]}}]})};
  };
  const progress = [];
  const qs = await tailor({role:'data', title:'Power BI Developer', round:'Mixed', level:3, experience:'5+ yrs', count:100},
    'resume', '', {provider:'gemini', key:'test', onProgress:(d)=>progress.push(d)});
  assert.equal(qs.length, 100);
  assert.equal(new Set(qs.map(q => q.q)).size, 100);
  assert.equal(calls, Math.ceil(100 / BATCH));
  assert.deepEqual(progress, [20, 40, 60, 80, 100]);
});
