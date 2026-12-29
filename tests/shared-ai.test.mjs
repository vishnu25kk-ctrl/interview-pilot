import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {Gate, limits, models} from '../server/worker.js';
import {GEMINI_MODELS, complete, withShared} from '../js/ai.js';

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
