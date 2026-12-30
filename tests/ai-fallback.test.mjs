import test from 'node:test';
import assert from 'node:assert/strict';
import { complete, endsAI, GEMINI_MODELS } from '../js/ai.js';

test('Gemini falls back to the next model when one is retired or overloaded', async t => {
  const seen = [];
  t.mock.method(globalThis, 'fetch', async url => {
    seen.push(url);
    if (seen.length === 1) return new Response('{"error":{"code":404}}', {status:404});
    if (seen.length === 2) return new Response('{"error":{"code":503}}', {status:503});
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'OK'}]}}]}), {status:200});
  });
  const out = await complete('hi', {provider:'gemini', key:'k'});
  assert.equal(out, 'OK');
  assert.equal(seen.length, 3);
  GEMINI_MODELS.slice(0, 3).forEach((m, i) => assert.match(seen[i], new RegExp(m.replaceAll('.', '\\.') + ':generateContent$')));
});

test('one unusable reply keeps AI on, but two in a row, a bad key or the daily limit end it', () => {
  const bad = Error('The AI returned an unusable response.'), session = {misses:0};
  assert.equal(endsAI(session,bad), false);
  assert.equal(endsAI(session,bad), true);
  assert.equal(endsAI({},Error('Check your API key and provider in Settings.')), true);
  assert.equal(endsAI({},Object.assign(Error('Limit'),{limit:true})), true);
});

test('a bad key stops immediately instead of trying every model', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return new Response('{}', {status:401}); });
  await assert.rejects(complete('hi', {provider:'gemini', key:'bad'}), /API key/);
  assert.equal(calls, 1);
});

test('when every Gemini model is busy it waits and retries the list once', async t => {
  const {setRetryWait} = await import('../js/ai.js');
  setRetryWait(1);
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    if (calls <= GEMINI_MODELS.length) return new Response('{"error":{"code":503}}', {status:503});
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'ok'}]}}]}), {status:200});
  });
  assert.equal(await complete('hi', {provider:'gemini', key:'k'}), 'ok');
  assert.equal(calls, GEMINI_MODELS.length + 1);
});

const reply = () => new Response(JSON.stringify({candidates:[{content:{parts:[{text:'ok'}]}}]}), {status:200});
const stuck = signal => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('x', 'AbortError'))));

test('a stuck model or a used-up quota moves on to the next model', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, {signal}) => {
    calls++;
    if (calls === 1) return stuck(signal);
    if (calls === 2) return new Response('{}', {status:429});
    return reply();
  });
  assert.equal(await complete('hi', {provider:'gemini', key:'k', limit:40}), 'ok');
  assert.equal(calls, 3);
});

test('stuck models never hold the candidate past three times the limit', async t => {
  t.mock.method(globalThis, 'fetch', (url, {signal}) => stuck(signal));
  const started = Date.now();
  await assert.rejects(complete('hi', {provider:'gemini', key:'k', limit:60}), /timed out/);
  assert.ok(Date.now() - started < 400);
});

test('choosing offline scoring stops at once without trying other models', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', (url, {signal}) => { calls++; return stuck(signal); });
  const stop = new AbortController();
  setTimeout(() => stop.abort(), 20);
  await assert.rejects(complete('hi', {provider:'gemini', key:'k', signal:stop.signal}));
  assert.equal(calls, 1);
});
