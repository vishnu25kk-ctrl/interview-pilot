import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {Gate, limits, models} from '../server/worker.js';
import {GEMINI_MODELS, complete, withShared, tailor, setRetryWait, RETRY_WAIT_MS} from '../js/ai.js';

const site = 'https://vishnu25kk-ctrl.github.io';
function server() {
  const data = new Map();
  const storage = {get:async k => data.get(k), deleteAll:async () => data.clear(),
    put:async (k, v) => { for (const [a, b] of typeof k === 'object' ? Object.entries(k) : [[k, v]]) data.set(a, b); }};
  const env = {GEMINI_KEY:'secret-key'};
  const gate = new Gate({storage}, env);
  env.GATE = {idFromName:n => n, get:() => ({fetch:(url, init) => gate.fetch(new Request(url, init))})};
  const call = (path, {origin = site, ip = '1.1.1.1', country = 'IN', body, method = body ? 'POST' : 'GET'} = {}) => {
    const request = new Request('https://ai.example' + path, {method, body:body && JSON.stringify(body), headers:{...(origin && {Origin:origin}), 'CF-Connecting-IP':ip}});
    Object.defineProperty(request, 'cf', {value:{country}});
    return worker.fetch(request, env);
  };
  return {call, data, gate};
}
const ask = text => ({contents:[{parts:[{text}]}], generationConfig:{responseMimeType:'application/json'}, tools:[{x:1}]});
const path = `/models/${models[0]}:generateContent`;
const google = (t, status = 200) => t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({candidates:[{content:{parts:[{text:'{"a":1}'}]}}], error:{message:'secret-key'}}), {status}));

test('the shared AI forwards a prompt with the hidden key and returns only the text', async t => {
  const sent = google(t), {call, data} = server();
  const response = await call(path, {body:ask('private resume')});
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), site);
  assert.deepEqual(await response.json(), {candidates:[{content:{parts:[{text:'{"a":1}'}]}}]});
  const [, init] = sent.mock.calls[0].arguments;
  assert.equal(init.headers['x-goog-api-key'], 'secret-key');
  assert.equal(JSON.parse(init.body).tools, undefined);
  assert.ok(!JSON.stringify([...data]).match(/private resume|1\.1\.1\.1/), 'no text or address is stored');
});

test('other sites, models, sizes and regions are refused without calling Google', async t => {
  const sent = google(t), {call} = server();
  for (const [p, o, status] of [[path, {origin:'https://evil.example', body:ask('x')}, 403], [path, {origin:null, body:ask('x')}, 403],
    ['/models/gemini-3-pro:generateContent', {body:ask('x')}, 404], [path, {body:{}}, 400], [path, {body:ask('x'.repeat(limits.promptChars + 1))}, 413],
    [path, {country:'DE', body:ask('x')}, 403]]) assert.equal((await call(p, o)).status, status);
  assert.deepEqual(await (await call('/status', {country:'GB'})).json(), {available:false});
  assert.deepEqual(await (await call('/status')).json(), {available:true});
  assert.equal(sent.mock.callCount(), 0);
});

test('one visitor reaches a daily limit while others can continue', async t => {
  google(t); const {call, gate} = server();
  for (let i = 0; i < limits.visitorDay; i++) { gate.recent.clear(); assert.equal((await call(path, {body:ask('x')})).status, 200); }
  gate.recent.clear();
  const refused = await call(path, {body:ask('x')});
  assert.equal(refused.status, 429);
  assert.equal((await refused.json()).error.status, 'DAILY_LIMIT');
  assert.deepEqual(await (await call('/status')).json(), {available:false});
  assert.equal((await call(path, {ip:'2.2.2.2', body:ask('x')})).status, 200);
});

test('bursts are slowed, the whole site is capped and counts reset the next day', async t => {
  google(t); const {call, data} = server();
  for (let i = 0; i < limits.visitorMinute; i++) await call(path, {body:ask('x')});
  assert.equal((await (await call(path, {body:ask('x')})).json()).error.status, 'SLOW_DOWN');
  data.set('total', limits.siteDay);
  assert.equal((await (await call(path, {ip:'3.3.3.3', body:ask('x')})).json()).error.status, 'DAILY_LIMIT');
  data.set('day', '2000-01-01');
  assert.equal((await call(path, {ip:'3.3.3.3', body:ask('x')})).status, 200);
});

test('a failed Google call is not counted and never leaks its message', async t => {
  google(t, 400); const {call, data} = server();
  const response = await call(path, {body:ask('x')});
  assert.equal(response.status, 502);
  assert.ok(!(await response.text()).includes('secret-key'));
  assert.equal(data.get('total'), 0);
});

test('an empty provider reply cannot consume a visitor or site credit', async t => {
  const {call, data} = server();
  t.mock.method(globalThis, 'fetch', async () => Response.json({candidates:[]}));
  const response = await call(path, {body:ask('practice')});
  assert.equal(response.status, 502);
  assert.equal(data.get('total'), 0);
  assert.ok([...data].every(([k,v]) => k === 'day' || v === 0));
});

test('a blocked or empty reply does not submit the same request to every model', async t => {
  const {call} = server();
  const wait = RETRY_WAIT_MS;
  t.after(() => setRetryWait(wait));
  setRetryWait(1);
  let attempts = 0;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.startsWith('https://generativelanguage.googleapis.com/')) {
      attempts++;
      return Response.json({promptFeedback:{blockReason:'OTHER'}});
    }
    return call(new URL(url).pathname, {body:JSON.parse(init.body)});
  });
  await assert.rejects(complete('test', {provider:'shared',key:'shared'}));
  assert.equal(attempts,1);
});

test('a late refund after UTC midnight leaves the next day’s successful call counted', async t => {
  t.mock.timers.enable({apis:['Date'], now:Date.parse('2026-12-30T23:59:59Z')});
  const {call, data} = server();
  const started = Promise.withResolvers(), delayed = Promise.withResolvers();
  let first = true;
  t.mock.method(globalThis, 'fetch', async () => {
    if (first) { first = false; started.resolve(); return delayed.promise; }
    return Response.json({candidates:[{content:{parts:[{text:'ok'}]}}]});
  });
  const previous = call(path, {body:ask('yesterday')});
  await started.promise;
  t.mock.timers.tick(2000);
  assert.equal((await call(path, {body:ask('today')})).status, 200);
  delayed.resolve(new Response(null, {status:503}));
  assert.equal((await previous).status, 503);
  assert.equal(data.get('day'), '2026-12-31');
  assert.equal(data.get('total'), 1);
});

test('a visitor-wide slowdown stops model retries but a provider-specific 429 still falls back', async t => {
  const wait = RETRY_WAIT_MS;
  t.after(() => setRetryWait(wait));
  setRetryWait(1);
  const opts = {provider:'shared',key:'shared'};
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    requests++;
    if (requests === 1) return Response.json({error:{status:'UPSTREAM'}}, {status:429});
    return Response.json({error:{status:'SLOW_DOWN'}}, {status:429});
  });
  await assert.rejects(complete('one question',opts), /limit|minute/i);
  assert.equal(requests,2);
});

test('a quota response partway through tailoring preserves prior questions and stops requesting batches', async t => {
  const row = {q:'How do you test?', category:'QA', keyPoints:['plan','test'], modelAnswer:'Use a test plan.', timeSec:60};
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async () => ++requests === 1
    ? Response.json({candidates:[{content:{parts:[{text:JSON.stringify({questions:[row]})}]}}]})
    : Response.json({error:{status:'DAILY_LIMIT'}}, {status:429}));
  const result = await tailor({count:2,round:'Technical',level:1},'','',{provider:'shared',key:'shared'});
  assert.deepEqual(result.map(q=>q.q),[row.q]);
  assert.equal(requests,2);
});

test('the app uses the shared AI only without a key, and stops at the daily limit', async t => {
  assert.deepEqual(GEMINI_MODELS, models);
  assert.equal(withShared({free:true, key:''}, true).provider, 'shared');
  assert.equal(withShared({free:true, key:'mine', provider:'openai'}, true).key, 'mine');
  assert.equal(withShared({free:false, key:''}, true).key, '');
  assert.equal(withShared({free:true, key:''}, false).key, '');
  const sent = t.mock.method(globalThis, 'fetch', async () => new Response('{"error":{"status":"DAILY_LIMIT"}}', {status:429}));
  await assert.rejects(complete('hi', {provider:'shared', key:'shared'}), err => err.limit && /free AI limit/.test(err.message));
  assert.equal(sent.mock.callCount(), 1);
  assert.equal(sent.mock.calls[0].arguments[1].headers['x-goog-api-key'], undefined);
});
