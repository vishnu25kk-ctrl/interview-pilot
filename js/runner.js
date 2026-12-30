// Runs the candidate's code on this device, in a separate worker that can be stopped.
// JavaScript works offline. Python and SQL download their engine from jsDelivr on first use.
import {snake} from '../data/coding.js';
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.29.0/full/';
const SQLJS = 'https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/';

const show = `const text = v => { if (typeof v === 'string') return v; try { return JSON.stringify(v) ?? String(v); } catch { return String(v); } };`;
const sources = {
  javascript:`${show}
postMessage({ready:true});
onmessage = ({data:{code, fn, calls}}) => {
  const logs = [];
  console.log = console.info = console.warn = console.error = (...a) => { if (logs.length < 50) logs.push(a.map(text).join(' ')); };
  let solve;
  try {
    solve = (0, eval)('(function () {' + code + '\\n;return typeof ' + fn + ' === "function" ? ' + fn + ' : null; })')();
    if (!solve) throw Error('The function ' + fn + ' was not found. Keep its name.');
  } catch (e) { postMessage({error:String(e), logs}); return; }
  postMessage({logs, values:calls.map(args => {
    try { const v = solve(...args); return v === undefined ? {missing:true} : {json:JSON.stringify(v)}; }
    catch (e) { return {error:String(e)}; }
  })});
};`,
  python:`importScripts('${PYODIDE}pyodide.js');
const boot = loadPyodide({indexURL:'${PYODIDE}'}).then(py => { py.runPython(\`
import json, io, contextlib, traceback
def _run(code, fn, calls):
    out, space, values = io.StringIO(), {'__name__': 'solution'}, []
    def short(e):
        lines = [x for x in traceback.format_exception_only(type(e), e)]
        spots = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == 'solution.py']
        return (f'Line {spots[-1]}: ' if spots else '') + lines[-1].strip()
    with contextlib.redirect_stdout(out):
        try:
            exec(compile(code, 'solution.py', 'exec'), space)
            if not callable(space.get(fn)): raise NameError(f'The function {fn} was not found. Keep its name.')
        except BaseException as e:
            where = f'Line {e.lineno}: ' if isinstance(e, SyntaxError) else ''
            return json.dumps({'error': where + short(e), 'logs': out.getvalue().splitlines()[:50]})
        for args in json.loads(calls):
            try:
                v = space[fn](*args)
                values.append({'missing': True} if v is None else {'json': json.dumps(v)})
            except BaseException as e: values.append({'error': short(e)})
    return json.dumps({'values': values, 'logs': out.getvalue().splitlines()[:50]})
\`); postMessage({ready:true}); return py; }).catch(e => postMessage({failed:String(e)}));
onmessage = async ({data:{code, fn, calls}}) => {
  const py = await boot;
  const run = py.globals.get('_run');
  postMessage(JSON.parse(run(code, fn, JSON.stringify(calls))));
};`,
  sql:`importScripts('${SQLJS}sql-wasm.js');
const boot = initSqlJs({locateFile:f => '${SQLJS}' + f}).then(s => { postMessage({ready:true}); return s; }).catch(e => postMessage({failed:String(e)}));
onmessage = async ({data:{code, solution, sets}}) => {
  const SQL = await boot;
  const run = (setup, text) => { const db = new SQL.Database(); try { db.run(setup); return db.exec(text).at(-1) ?? null; } finally { db.close(); } };
  postMessage({logs:[], values:sets.map(setup => {
    const want = run(setup, solution);
    try { return {want, got:run(setup, code)}; } catch (e) { return {want, error:String(e)}; }
  })});
};`
};

const names = {javascript:'JavaScript', python:'Python', sql:'SQL'};
const limits = {javascript:4000, python:10000, sql:6000};
const workers = {};
let queues = new Map();

function engine(language) {
  if (workers[language]) return workers[language];
  const url = URL.createObjectURL(new Blob([sources[language]], {type:'text/javascript'}));
  const worker = new Worker(url);
  const entry = workers[language] = {worker, stop() { worker.terminate(); if (workers[language] === entry) delete workers[language]; }};
  entry.ready = new Promise((resolve, reject) => {
    const fail = () => { entry.stop(); reject(Error(`${names[language]} could not be downloaded. Check your connection${language === 'python' ? ' or switch to JavaScript' : ''}, then try again.`)); };
    const timer = setTimeout(fail, 90000);
    worker.onerror = fail;
    worker.onmessage = ({data}) => { clearTimeout(timer); URL.revokeObjectURL(url); data.ready ? resolve() : fail(); };
  });
  entry.ready.catch(() => {});
  return entry;
}
// Python takes a few seconds to download, so start as soon as it is chosen.
export const warmUp = language => engine(language).ready;
export function closeRunner() {
  queues = new Map();
  Object.values(workers).forEach(entry => entry.stop());
}

// Compare results by value. Object keys, and lists marked anyOrder, may come in any order.
const tidy = (v, any) => Array.isArray(v) ? (list => any ? list.sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1) : list)(v.map(x => tidy(x, any)))
  : typeof v === 'number' ? Math.round(v * 1e6) / 1e6 + 0 : v;
export const sameValue = (a, b, any = false) => JSON.stringify(tidy(a, any)) === JSON.stringify(tidy(b, any));
export function sameRows(want, got, ordered) {
  if (!got) return !want || !want.values.length;
  if (!want) return !got.values.length;
  if (got.values.length && got.columns.length !== want.columns.length) return false;
  const rows = list => ordered ? tidy(list) : list.map(r => JSON.stringify(tidy(r))).sort();
  return JSON.stringify(rows(want.values)) === JSON.stringify(rows(got.values));
}

export function judge(problem, reply, tests) {
  return tests.map((test, i) => {
    const value = reply.values[i];
    if (problem.language === 'sql') return {want:value.want, got:value.got, error:value.error, pass:!value.error && sameRows(value.want, value.got, problem.ordered)};
    const [args, want] = test;
    let got;
    try { got = value.json === undefined ? undefined : JSON.parse(value.json); } catch { got = value.json; }
    return {args, want, got, error:value.error ?? (value.missing ? 'Nothing was returned.' : undefined), pass:!value.error && !value.missing && got !== undefined && sameValue(want, got, problem.anyOrder)};
  });
}

// Each engine has one message handler. Queue submissions behind any examples already running.
export function runTests(problem, code, language, all = true) {
  const queue = queues;
  const previous = queue.get(language) ?? Promise.resolve();
  const result = previous.then(() => {
    if (queue !== queues) throw Error('This round has ended.');
    return runOnce(problem, code, language, all);
  });
  // A failed download must not prevent a new attempt.
  queue.set(language, result.then(() => {}, () => {}));
  return result;
}

async function runOnce(problem, code, language, all) {
  const list = problem.tests ?? problem.data, tests = all ? list : list.slice(0, problem.visible);
  const entry = engine(language);
  await entry.ready;
  const reply = await new Promise(resolve => {
    const timer = setTimeout(() => { entry.stop(); resolve({error:'Your code ran for too long and was stopped. Look for a loop that never ends.'}); }, limits[language]);
    const done = value => { clearTimeout(timer); resolve(value); };
    entry.worker.onmessage = ({data}) => done(data);
    entry.worker.onerror = event => { event.preventDefault?.(); entry.stop(); done({error:event.message || 'Your code stopped unexpectedly.'}); };
    entry.worker.postMessage(problem.language === 'sql' ? {code, solution:problem.solution, sets:tests}
      : {code, fn:language === 'python' ? snake(problem.fn) : problem.fn, calls:tests.map(t => t[0])});
  });
  // A fresh worker for each JavaScript run keeps one attempt from changing the next.
  if (language === 'javascript') entry.stop();
  const results = reply.error ? tests.map(() => ({pass:false})) : judge(problem, reply, tests);
  return {error:reply.error ?? '', logs:reply.logs ?? [], results, passed:results.filter(r => r.pass).length, total:tests.length};
}
