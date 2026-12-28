import test from 'node:test';
import assert from 'node:assert/strict';
import {packs} from '../js/roles.js';
import {selectQuestions} from '../data/questions.js';

test('pitch moves from current skills to the first highlight and motivation, with prompts for missing facts', async () => {
  const {pitch} = await import('../js/prep.js');
  const text = pitch({targetRole:'Registered Nurse',years:4,skills:['Triage','Patient care'],
    highlights:['Led a ward project','Extra highlight']});
  assert.match(text,/4 years/);
  assert.match(text,/Triage.*Patient care/);
  assert.ok(text.indexOf('Triage') < text.indexOf('Led a ward project'));
  assert.ok(text.lastIndexOf('Registered Nurse') > text.indexOf('Led a ward project'));
  assert.doesNotMatch(text,/Extra highlight/);
  assert.ok(text.split(/\s+/).length >= 120 && text.split(/\s+/).length <= 195);
  const blank = pitch({targetRole:'Pastry Chef'});
  assert.match(blank,/Pastry Chef/);
  assert.match(blank,/\[.+?\]/);
  assert.doesNotMatch(blank,/undefined|null|\d/);
  assert.match(pitch({targetRole:'Chef',years:1}), /1 year\b/);
});

test('every pack has four distinct specialist prompts plus a general question, and custom roles get five', async () => {
  const {interviewerQuestions} = await import('../js/prep.js');
  const generic = interviewerQuestions('other');
  assert.equal(new Set(generic).size,5);
  const all = new Set();
  for (const role of Object.keys(packs)) {
    const list = interviewerQuestions(role);
    assert.equal(new Set(list).size,5);
    assert.ok(list.every(q=>q.endsWith('?')));
    for (const q of list) all.add(q);
  }
  assert.ok(all.size >= 49);
});

test('study sheet and Markdown keep the planned order, reference answers and tips even without explicit tips', async () => {
  const {studySheet,studyMarkdown} = await import('../js/prep.js');
  const questions = selectQuestions({role:'data',title:'Data Analyst',count:12,round:'Mixed',level:2},{skills:['SQL']});
  const sheet = studySheet(questions);
  const md = studyMarkdown('Data Analyst',sheet);
  assert.equal(sheet.length,12);
  let last = -1;
  for (const [i,q] of questions.entries()) {
    assert.equal(sheet[i].q,q.q);
    assert.equal(sheet[i].modelAnswer,q.modelAnswer);
    assert.ok(sheet[i].tip.length > 20);
    if (q.tip) assert.equal(sheet[i].tip,q.tip);
    const at = md.indexOf(q.q);
    assert.ok(at>last);
    assert.ok(md.includes(q.modelAnswer) && md.includes(sheet[i].tip));
    last = at;
  }
});

test('AI pitch requests only resume facts and rejects invented figures', async t => {
  const {improvePitch} = await import('../js/prep.js');
  const resume = '4 years of teaching. Created a reading club.';
  let prompt, reply = 'I have 4 years of teaching experience. I created a reading club for [students].';
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    prompt = JSON.parse(init.body).messages[0].content;
    return Response.json({choices:[{message:{content:reply}}]});
  });
  const improve = ()=>improvePitch('Primary Teacher',resume,{provider:'openai',key:'test'});
  assert.equal(await improve(),reply);
  assert.ok(prompt.includes(resume) && prompt.includes('Primary Teacher'));
  assert.match(prompt,/brackets/i);
  assert.match(prompt,/only.*resume/i);
  reply = 'I raised reading scores by 40% in my first month.';
  await assert.rejects(improve());
});
