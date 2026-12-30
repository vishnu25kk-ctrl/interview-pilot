import test from 'node:test';
import {finishAfterCurrent} from '../js/rounds.js';
import {practicalSummary} from '../js/practical.js';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {codingProblems, codingSet, snake, starter} from '../data/coding.js';
import {closeRunner, judge, runTests, sameRows, sameValue} from '../js/runner.js';

const algorithms = codingProblems.filter(p => p.language !== 'sql'), sql = codingProblems.filter(p => p.language === 'sql');
const check = (p, values) => judge(p, {values}, p.tests).forEach((r, i) => assert.ok(r.pass, `${p.id} test ${i + 1}: ${JSON.stringify(r)}`));

test('overlapping example and full runs each receive their own results', async t => {
  const original = globalThis.Worker;
  t.after(() => { closeRunner(); globalThis.Worker = original; });
  globalThis.Worker = class {
    constructor() { queueMicrotask(() => this.onmessage({data:{ready:true}})); }
    postMessage({calls}) {
      const values = calls.map(([n]) => ({json:JSON.stringify(n*2)}));
      queueMicrotask(() => this.onmessage({data:{values}}));
    }
    terminate() {}
  };
  const problem = {fn:'double', visible:1, tests:[[[2],4], [[3],6]]};
  const run = all => runTests(problem,'def double(n): return n*2','python',all);
  const [examples, submission] = await Promise.all([run(false),run(true)]);
  assert.equal(examples.passed,1);
  assert.equal(submission.passed,2);
});

test('problems have unique ids, all levels and enough hidden tests', () => {
  assert.equal(new Set(codingProblems.map(p => p.id)).size, codingProblems.length);
  for (const group of [algorithms, sql]) for (const level of [1, 2, 3]) assert.ok(group.filter(p => p.difficulty === level).length >= 3);
  for (const p of codingProblems) assert.ok((p.tests ?? p.data).length > p.visible, p.id);
});

test('every JavaScript reference solution passes every test, and the starter code passes none', () => {
  for (const p of algorithms) {
    const run = code => { const fn = Function(code + ';return ' + p.fn)(); return p.tests.map(([args]) => { const v = fn(...structuredClone(args)); return v === undefined ? {missing:true} : {json:JSON.stringify(v)}; }); };
    check(p, run(p.solution));
    assert.ok(judge(p, {values:run(starter(p, 'javascript'))}, p.tests).every(r => !r.pass), p.id);
  }
});

const python = ['python3', 'python'].find(name => spawnSync(name, ['--version']).status === 0);
test('every Python reference solution passes every test', {skip:!python}, () => {
  const jobs = algorithms.map(p => ({code:p.python, fn:snake(p.fn), calls:p.tests.map(t => t[0])}));
  const script = `import json,sys\nout=[]\nfor j in json.load(sys.stdin):\n s={}\n exec(j['code'],s)\n out.append([{'json':json.dumps(s[j['fn']](*a))} for a in j['calls']])\nprint(json.dumps(out))`;
  const run = spawnSync(python, ['-c', script], {input:JSON.stringify(jobs), encoding:'utf8'});
  assert.equal(run.status, 0, run.stderr);
  JSON.parse(run.stdout).forEach((values, i) => check(algorithms[i], values));
});

const sqlite = await import('node:sqlite').catch(() => null);
test('every SQL reference query runs, and the data sets give different answers', {skip:!sqlite}, () => {
  for (const p of sql) {
    const answers = p.data.map(setup => { const db = new sqlite.DatabaseSync(':memory:'); db.exec(setup); const s = db.prepare(p.solution); s.setReturnArrays?.(true); const rows = s.all(); db.close(); return JSON.stringify(rows); });
    assert.ok(new Set(answers).size > 1, p.id);
  }
});

test('results are compared by value', () => {
  assert.ok(sameValue([['b', 'a'], ['c']], [['c'], ['a', 'b']], true));
  assert.ok(!sameValue([1, 2], [2, 1]));
  assert.ok(sameValue(2, 2.0000000001) && sameValue(0, -0) && !sameValue(1, '1') && !sameValue(true, 1));
  const rows = (...values) => ({columns:['a'], values});
  assert.ok(sameRows(rows([1], [2]), rows([2], [1]), false) && !sameRows(rows([1], [2]), rows([2], [1]), true));
  assert.ok(sameRows(null, null) && !sameRows(rows([1]), null) && !sameRows(rows([1]), {columns:['a', 'b'], values:[[1, 2]]}));
});

test('the coding focus chooses the right problems, closest level first', () => {
  assert.ok(codingSet({level:1, count:3, focus:'SQL'}).every(p => p.language === 'sql' && p.difficulty === 1));
  assert.ok(codingSet({level:3, count:4, focus:'Algorithms'}).every(p => p.language !== 'sql' && p.difficulty === 3));
  assert.equal(codingSet({level:2, count:999, focus:'Both'}).length, codingProblems.length);
});

test('partial coding round credits only passing tests on the submitted problem', () => {
  const questions = algorithms.slice(0,3);
  const question = questions[0];
  const values = question.tests.map(([,expected],i)=>i ? {missing:true} : {json:JSON.stringify(expected)});
  const passed = judge(question,{values},question.tests).filter(r=>r.pass).length;
  assert.equal(passed, 1);
  const score = Math.round(100 * passed / values.length) / 10;
  const session = {questions, index:0, results:[{question,score,delivery:{seconds:30,limit:60}}]};
  finishAfterCurrent(session);
  assert.equal(session.questions.length, 1);
  assert.equal(practicalSummary(session.results).score, score);
});
