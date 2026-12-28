import test from 'node:test';
import assert from 'node:assert/strict';
import { complete, GEMINI_MODELS } from '../js/ai.js';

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
  GEMINI_MODELS.forEach((m, i) => assert.match(seen[i], new RegExp(m.replaceAll('.', '\\.') + ':generateContent$')));
});

test('a bad key stops immediately instead of trying every model', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return new Response('{}', {status:401}); });
  await assert.rejects(complete('hi', {provider:'gemini', key:'bad'}), /API key/);
  assert.equal(calls, 1);
});
