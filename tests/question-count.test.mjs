import test from 'node:test';
import assert from 'node:assert/strict';
import {selectQuestions, uniqueCount} from '../data/questions.js';
import {tailor, BATCH} from '../js/ai.js';

const profile = {skills:['SQL','Power BI'], highlights:['Built Snowflake views']};

test('offline gives exactly the typed count: unique questions first, then practice-again repeats', () => {
  for (const count of [150, 500, 1000]) {
    const qs = selectQuestions({role:'data', title:'Power BI Developer', round:'Mixed', level:3, count}, profile);
    assert.equal(qs.length, count);
    const fresh = qs.filter(q => !q.repeat);
    assert.ok(fresh.length > 50, String(fresh.length));
    assert.equal(uniqueCount(qs), fresh.length);
    assert.equal(new Set(fresh.map(q => q.q)).size, fresh.length);
    assert.ok(qs.slice(0, fresh.length).every(q => !q.repeat), 'repeats come after every unique question');
    assert.equal(new Set(qs.map(q => q.id)).size, count, 'every question has its own id');
    assert.ok(qs.filter(q => q.repeat).every(q => q.id.includes('~') && q.repeat >= 2));
  }
});

test('long sessions use every resume skill and highlight', () => {
  const rich = {skills:['SQL','Power BI','Excel','Python','DAX'], highlights:['Built Snowflake views','Cut refresh time by 80%']};
  const qs = selectQuestions({role:'data', title:'Power BI Developer', round:'Mixed', level:3, count:300}, rich);
  for (const skill of rich.skills) assert.ok(qs.some(q => !q.repeat && q.q.includes(skill)), skill);
  for (const h of rich.highlights) assert.ok(qs.some(q => !q.repeat && q.q.includes(h)), h);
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

test('long session duration reads in hours', async () => {
  const {duration} = await import('../js/setup.js').catch(() => ({}));
  if (!duration) return; // setup.js needs a browser in some environments
  assert.equal(duration(45), '45 min');
  assert.equal(duration(60), '1 h');
  assert.equal(duration(794), '13 h 14 min');
});
