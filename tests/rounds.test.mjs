import test from 'node:test';
import assert from 'node:assert/strict';
import {adapt, canFinishEarly, finishAfterCurrent, nextLevel, opening, paced, practicalQuestions, spares, styles} from '../js/rounds.js';
import {selectQuestions, questions} from '../data/questions.js';
import {canFollowUpOffline, offlineFollowUp, offlineScore} from '../js/scoring.js';
import {tailor} from '../js/ai.js';
import {markdown, report} from '../js/report.js';

const done = (score, difficulty = 2, extra = {}) => ({score, question:{difficulty, ...extra}});

test('the interviewer style changes time, tone and probing, but not the score', () => {
  assert.deepEqual(['Friendly', 'Standard', 'Tough'].map(s => paced([{timeSec:100}], s)[0].timeSec), [125, 100, 75]);
  assert.equal(opening('Standard', 0), '');
  assert.ok(opening('Friendly', 0) && opening('Tough', 3));
  const q = questions[0], answer = 'It depends on the filter context of the report';
  const result = offlineScore(q, answer);
  const middling = {...result, score:8, skipped:false, missed:[result.missed[0]]};
  assert.equal(offlineFollowUp(q, middling, 'en-IN', 'Standard', styles.Standard.probeBelow), null);
  assert.match(offlineFollowUp(q, middling, 'en-IN', 'Tough', styles.Tough.probeBelow).q, /not enough/);
  assert.match(offlineFollowUp(q, {...middling, score:3}, 'en-IN', 'Friendly', styles.Friendly.probeBelow).q, /build on that/);
});

test('the level follows the answers and stays between 1 and 3', () => {
  assert.equal(nextLevel(2, [done(8)]), 3);
  assert.equal(nextLevel(3, [done(10)]), 3);
  assert.equal(nextLevel(2, [done(5)]), 2);
  assert.equal(nextLevel(2, [done(1)]), 1);
  assert.equal(nextLevel(1, [done(0)]), 1);
  assert.equal(nextLevel(2, [done(0, 2, {followUp:true})]), 2);
  const mcq = {kind:'aptitude'};
  assert.equal(nextLevel(2, [done(10, 2, mcq)]), 2);
  assert.equal(nextLevel(2, [done(10, 2, mcq), done(10, 2, mcq)]), 3);
});

test('adapting swaps in a question of the right level without changing the count or repeating one', () => {
  for (const [round, extra] of [['Technical', {}], ['Mixed', {}], ['HR', {}], ['Coding', {focus:'Both'}], ['Aptitude', {focus:'All'}]]) {
    const config = {role:'software', title:'Software Engineer', round, level:2, count:8, style:'Tough', ...extra};
    const list = paced(['Coding', 'Aptitude'].includes(round) ? practicalQuestions(config) : selectQuestions(config), 'Tough');
    for (const level of [1, 3]) {
      const session = {questions:[...list], level, spare:spares(config, list)};
      const at = list.findIndex((q, i) => i && !q.personal), behavioural = list[at].behavioural;
      const change = adapt(session, at);
      assert.equal(session.questions[at].difficulty, level, round);
      assert.equal(change, list[at].difficulty === level ? '' : level > list[at].difficulty ? 'harder' : 'easier');
      assert.equal(session.questions[at].behavioural, behavioural);
      assert.equal(new Set(session.questions.map(q => q.q)).size, 8);
    }
  }
});

test('personal and company questions are never swapped away', () => {
  const personal = {id:'gap-0', personal:true, difficulty:1, category:'x'}, company = {id:'company-why', difficulty:1, category:'x'};
  const session = {questions:[personal, company], level:3, spare:[{id:'a', difficulty:3, category:'x'}]};
  assert.equal(adapt(session, 0) + adapt(session, 1), '');
  assert.deepEqual(session.questions, [personal, company]);
});

test('practical rounds give exactly the number asked for', () => {
  for (const [round, focus] of [['Coding', 'SQL'], ['Aptitude', 'Verbal']]) {
    const list = practicalQuestions({round, focus, level:2, count:80});
    assert.equal(list.length, 80);
    assert.equal(new Set(list.map(q => q.id)).size, 80);
    assert.ok(list.some(q => q.repeat));
  }
});

test('AI questions carry the style and their own difficulty when adapting', async t => {
  let prompt;
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    prompt = JSON.parse(init.body).contents[0].parts[0].text;
    const rows = [1, 3].map(difficulty => ({q:'Question ' + difficulty, category:'Topic', keyPoints:['one', 'two'], modelAnswer:'Answer', timeSec:90, difficulty}));
    return {ok:true, status:200, json:async () => ({candidates:[{content:{parts:[{text:JSON.stringify({questions:rows})}]}}]})};
  });
  const config = {title:'Nurse', role:'healthcare', round:'Mixed', level:2, experience:'Fresher', count:2, style:'Tough', adaptive:true};
  assert.deepEqual((await tailor(config, '', '', {key:'k', provider:'gemini'})).map(q => q.difficulty), [1, 3]);
  assert.match(prompt, /demanding/);
  assert.deepEqual((await tailor({...config, adaptive:false}, '', '', {key:'k', provider:'gemini'})).map(q => q.difficulty), [2, 2]);
});

test('practical reports count right answers and escape code', () => {
  const [q] = practicalQuestions({round:'Coding', focus:'Algorithms', level:1, count:1});
  const answer = 'let a = "<img src=x onerror=alert(1)>"';
  const session = {role:'Dev', round:'Coding', date:0, style:'Tough', results:[{question:q, answer, language:'javascript', score:0, mode:'0/2 tests', delivery:{seconds:5, limit:900}, covered:[], missed:[], scores:{},
    run:{error:'', logs:['<b>'], passed:0, total:1, results:[{pass:false, args:q.tests[0][0], want:q.tests[0][1], got:'<i>'}]}}]};
  const html = report(session);
  assert.ok(html.includes('0 of 1') && html.includes('Tough interviewer') && !/<img|<b>\s*<\/pre|<i>/.test(html));
  assert.ok(markdown(session).includes('### Reference solution'));
});

test('the last offline question only offers early completion when it can be probed', () => {
  const session = {feedback:'end', questions:[questions[0]], index:0};
  const eligible = (question, language) => canFinishEarly(session, canFollowUpOffline(question, language));
  assert.ok(eligible(questions[0], 'en-IN'));
  assert.equal(eligible(questions[0], 'hi-IN'), false);
  assert.equal(eligible({...questions[0], repeat:true}, 'en-IN'), false);
});

test('early completion requires deferred feedback and another possible question', () => {
  const session = {feedback:'end', questions:[1,2], index:0};
  assert.ok(canFinishEarly(session, false));
  session.index = 1;
  assert.equal(canFinishEarly(session, false), false);
  assert.ok(canFinishEarly(session, true));
  session.feedback = 'each';
  assert.equal(canFinishEarly(session, true), false);
});

test('finishing at the first, middle or last question keeps results in order', () => {
  for (const index of [0,2,4]) {
    const questions = [1,2,3,4,5], results = questions.slice(0,index+1);
    const session = {questions:[...questions], results:[...results], index};
    finishAfterCurrent(session);
    assert.deepEqual(session.questions, results);
    assert.deepEqual(session.results, results);
  }
});
