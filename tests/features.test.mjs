import test from 'node:test';
import assert from 'node:assert/strict';
import {questions} from '../data/questions.js';
import {packs} from '../js/roles.js';
import {delivery, offlineScore, paceNote, paces} from '../js/scoring.js';
import {pickLocal, pickVoice} from '../js/speech.js';
import {loadProgress, loadSettings, saveSession} from '../js/storage.js';
import {compare, rolesIn} from '../js/history.js';
import {comparison} from '../js/setup.js';
import {markdown, review, summarise} from '../js/report.js';
import {studyMarkdown, studySheet} from '../js/prep.js';

const dims = (a, d, s, c) => ({Accuracy:a, Depth:d, Structure:s, Communication:c});
const store = () => { const data = new Map(); return {getItem:k=>data.get(k) ?? null, setItem:(k,v)=>data.set(k,v)}; };

test('every role pack has scenarios where both good answers score well', () => {
  const scenarios = questions.filter(q => q.alternate);
  for (const role of Object.keys(packs)) assert.ok(scenarios.filter(q => q.role === role).length >= 2, role);
  for (const q of scenarios) for (const answer of [q.modelAnswer, q.alternate]) {
    const result = offlineScore(q, answer);
    assert.ok(result.score >= 8 && !result.missed.length, `${q.id}: ${result.score}, missed ${result.missed}`);
  }
  // Saved reviews point at questions by ID, so the original order must not change.
  assert.equal(questions[154].id, 'project-155');
  assert.equal(questions.findIndex(q => q.alternate), 155);
});

test('the second good answer appears in feedback, the report and the study sheet', () => {
  const question = questions.find(q => q.alternate);
  const result = {...offlineScore(question, 'I would rotate it'), question, answer:'I would rotate it', delivery:delivery('I would rotate it', 20, 90), method:'typed'};
  assert.match(review(result), /Another good answer/);
  assert.match(markdown({results:[result], role:'Developer', round:'Technical', date:0}), /### Another good answer/);
  assert.match(studyMarkdown('Developer', studySheet([question])), /\*\*Another good answer\*\*/);
  assert.doesNotMatch(review({...result, question:questions[0]}), /Another good answer/);
});

test('history saves the four averages and compares them within one role', () => {
  const storage = store();
  const save = (date, role, job, score, scores) => saveSession({date, role, job, round:'Mixed', results:[{score, scores, question:questions[0]}]}, storage);
  save(1, 'Nurse', 'Nurse', 4, dims(4, 3, 5, 6));
  save(2, 'Data Analyst', 'Data Analyst', 9, dims(9, 9, 9, 9));
  save(3, 'nurse at City Hospital', 'nurse', 7, dims(8, 3, 6, 5));
  save(4, 'Nurse', 'Nurse', 10, {});
  const {history} = loadProgress(storage);
  assert.deepEqual(rolesIn(history), ['Nurse', 'Data Analyst']);
  const {sessions, rows, points} = compare(history, {role:'Nurse', measure:'Accuracy'});
  assert.equal(sessions.length, 3);
  assert.deepEqual(points.map(p => p.score), [8, 4]);
  assert.deepEqual(Object.fromEntries(rows.map(r => [r.name, r.change])), {Overall:6, Accuracy:4, Depth:0, Structure:1, Communication:-1});
});

test('older and damaged history still loads and shows an overall score', () => {
  const entry = {date:1, role:'<b>Chef</b>', round:'HR', score:5, count:1, breakdown:[{category:'x', score:5}]};
  const storage = store();
  storage.setItem('interviewPilot.progress.v1', JSON.stringify({history:[{...entry, scores:{Accuracy:99}, job:7}, entry]}));
  const {history} = loadProgress(storage);
  assert.equal(history.length, 2);
  assert.ok(history.every(s => s.scores === undefined && s.job === undefined));
  const html = comparison(history, {role:'<b>Chef</b>', measure:'Depth'});
  assert.match(html, /not recorded/);
  assert.match(html, /overall score only/);
  assert.doesNotMatch(html, /<b>Chef/);
  assert.doesNotMatch(comparison([]), /NaN|undefined/);
});

test('the pace target changes the pace note, confidence and advice', () => {
  const at = pace => delivery('word '.repeat(60), 40, 90, 40, 60 * 180 / 90, pace);
  assert.equal(at('Fast').wpm, 180);
  assert.equal(paceNote(at('Fast')), 'On your 140–190 WPM target');
  assert.equal(paceNote(at('Relaxed')), 'Faster than your 90–130 WPM target');
  assert.equal(paceNote(delivery('typed', 5, 60)), '');
  assert.ok(at('Fast').confidence > at('Relaxed').confidence);
  const fixes = pace => summarise([{...offlineScore(questions[0], 'x'), question:questions[0], answer:'x', missed:[], delivery:at(pace)}]).fixes.join();
  assert.match(fixes('Standard'), /Slow down/);
  assert.doesNotMatch(fixes('Fast'), /Slow down/);
  assert.deepEqual(paces.Standard, [110, 165]);
});

test('the chosen accent wins when installed, and personal questions stay on a local voice', () => {
  const voices = [{name:'Online Natural', lang:'en-US', localService:false}, {name:'Ravi', lang:'en_IN', localService:true}, {name:'Zira', lang:'en-US', localService:true}];
  assert.equal(pickVoice(voices).name, 'Online Natural');
  assert.equal(pickVoice(voices, 'en-IN').name, 'Ravi');
  assert.equal(pickVoice(voices, 'en-GB').name, 'Online Natural');
  assert.equal(pickLocal(voices, 'en-US').name, 'Zira');
  assert.equal(pickLocal(voices, 'en-GB').name, 'Ravi');
  assert.equal(pickLocal(voices.slice(0, 1), 'en-US'), undefined);
});

test('unknown pace and accent settings fall back to the defaults', t => {
  const old = globalThis.localStorage;
  t.after(() => { globalThis.localStorage = old; });
  const read = prefs => { globalThis.localStorage = {getItem:() => JSON.stringify(prefs)}; const {pace, accent} = loadSettings(); return [pace, accent]; };
  assert.deepEqual(read({}), ['Standard', 'auto']);
  assert.deepEqual(read({pace:'Fast', accent:'en-GB'}), ['Fast', 'en-GB']);
  assert.deepEqual(read({pace:'toString', accent:'xx'}), ['Standard', 'auto']);
});
