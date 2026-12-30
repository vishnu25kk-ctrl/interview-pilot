import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {selectQuestions, questions} from '../data/questions.js';
import {saveSession} from '../js/storage.js';
import {offlineScore} from '../js/scoring.js';
import * as ai from '../js/ai.js';

const fixture = (await readFile(new URL('./fixtures/mira-vale.txt',import.meta.url),'utf8')).replaceAll('\r\n','\n');
const packs = ['software','data','sales','support','marketing','finance','healthcare','teaching','design','engineering','recruiting','project'];

test('file reader accepts plain text and Markdown and rejects empty, unsupported and invalid documents', async () => {
  const {readResume} = await import('../js/resume.js');
  for (const name of ['resume.TXT','notes.md']) {
    assert.equal(await readResume(new File(['\uFEFF'+fixture.replaceAll('\n','\r\n')],name)),fixture.trim());
  }
  for (const name of ['blank.txt','legacy.doc','broken.docx']) {
    await assert.rejects(readResume(new File(['  '],name)),/paste/i);
  }
});

test('offline profile recognises a nurse, years, top skills and an achievement without using the name', async () => {
  const {localProfile} = await import('../js/roles.js');
  const profile = localProfile(fixture);
  assert.match(profile.targetRole,/nurse/i);
  assert.equal(profile.years,4);
  assert.equal(profile.level,2);
  assert.ok(profile.skills.includes('Triage'));
  assert.match(profile.highlights[0], /discharge education/);
  assert.doesNotMatch(JSON.stringify(profile),/Mira|Vale/);
});

test('a target overrides work history, never supplies candidate tenure, and unknown job titles work', async () => {
  const {localProfile, packFor} = await import('../js/roles.js');
  assert.equal(packFor(localProfile(fixture,'We need a UX designer with 8+ years of experience.').targetRole),'design');
  assert.equal(localProfile(fixture,'8+ years required').years,4);
  assert.equal(localProfile('Fresher, classroom internship','Museum Conservator').targetRole,'Museum Conservator');
  assert.equal(localProfile('New graduate').level,1);
  assert.equal(localProfile('Taylor Baker\nRegistered Nurse').targetRole,'Registered Nurse');
  assert.equal(localProfile('Sam Vale Software Engineer\nReact and Git').targetRole,'Software Engineer');
  assert.equal(localProfile('Pastry Chef\nSkills: lamination').targetRole,'Pastry Chef');
  assert.equal(localProfile('Rae Example\nrae@example.com').targetRole,'');
  assert.equal(localProfile('6+ yrs experience in payroll').level,3);
  assert.equal(localProfile('No years listed').years,null);
  for (const [i,text] of ['React, JavaScript and Git','SQL dashboards, DAX','Prospecting and cold calling',
    'Ticketing, Zendesk','SEO and copywriting','Bookkeeping and reconciliation','Triage and patient care',
    'Lesson planning and classroom management','Figma, wireframing','AutoCAD and structural analysis',
    'Sourcing and interviewing','Scrum, risk management and project planning'].entries()) {
    assert.equal(packFor(localProfile(text).targetRole),packs[i],text);
  }
});

test('12 packs, common behavioural and generic banks have enough questions and preserve old review IDs', () => {
  for (const role of packs) assert.ok(questions.filter(q=>q.role===role).length>=6,role);
  assert.ok(questions.filter(q=>q.behavioural).length>=25);
  assert.ok(questions.filter(q=>q.role==='generic').length>=15);
  for (const id of ['bi-1','sql-17','de-33','hr-49']) assert.ok(questions.some(q=>q.id===id));
});

test('all packs and custom roles support each count and round without cross-role filler', () => {
  for (const role of [...packs,'other']) for (const round of ['Technical','HR','Mixed','Resume deep-dive']) {
    for (const count of [5,8,12]) for (const level of [1,2,3]) {
      const set = selectQuestions({role, title:role==='other'?'Baker':undefined, round, count, level});
      assert.equal(new Set(set.map(q=>q.id)).size,count,role+' '+round);
      assert.equal(new Set(set.map(q=>q.q)).size,count);
      assert.ok(set.every(q=>[role,'generic','hr'].includes(q.role)));
      if (round==='HR') assert.ok(set.every(q=>q.behavioural));
      if (round==='Technical') {
        assert.ok(set.every(q=>!q.behavioural));
        if (role!=='other') assert.ok(set.some(q=>q.role===role));
      }
      if (round==='Mixed') assert.ok(set.some(q=>q.behavioural) && set.some(q=>!q.behavioural));
    }
  }
});

test('deep-dive fills highlight, skill and role literally and private templates never enter progress', () => {
  const profile = {skills:['C++','Mentoring'],highlights:['Built a $& ticket tracker']};
  const set = selectQuestions({role:'other',title:'Studio Lead',round:'Resume deep-dive',level:2,count:12},profile);
  const prompts = set.map(q=>q.q).join('\n');
  for (const term of ['Built a $& ticket tracker','C++','Studio Lead']) assert.ok(prompts.includes(term),term);
  assert.doesNotMatch(prompts,/\{(skill|role|highlight)\}|undefined/);
  assert.equal(new Set(set.map(q=>q.q)).size,12);
  for (const q of set) assert.ok(offlineScore(q,q.modelAnswer).scores.Accuracy >= 7,q.q);
  const store = {getItem:()=>null, setItem:(key,value)=>{store.data=value;}};
  saveSession({date:1,role:'Studio Lead',round:'Resume deep-dive',results:set.map(question=>({question,score:1}))},store);
  assert.doesNotMatch(store.data,/tracker|C\+\+|Mentoring/);
  assert.ok(JSON.parse(store.data).queue.every(item=>questions.some(q=>q.id===item.id)));
});

test('offline mixed and technical sessions include resume prompts and relevant pack questions', () => {
  for (const round of ['Technical','Mixed']) {
    const set = selectQuestions({role:'healthcare',title:'Nurse',round,count:5,level:1},
      {skills:['Triage'],highlights:['Led a discharge project']});
    assert.ok(set.some(q=>/Triage|discharge project/.test(q.q)));
    assert.ok(set.some(q=>questions.includes(q) && q.role==='healthcare'));
  }
});

test('AI detection makes a single structured request including the job and validates the profile', async t => {
  const profile = {targetRole:'Registered Nurse',seniority:'Mid-level',industry:'Healthcare',
    skills:['Triage'],highlights:['Led a discharge project']};
  const calls = [];
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    calls.push(JSON.parse(init.body).messages[0].content);
    return Response.json({choices:[{message:{content:JSON.stringify(profile)}}]});
  });
  const detect = ()=>ai.detectProfile(fixture,'Community ward',{provider:'openai',key:'test'});
  assert.deepEqual(await detect(),profile);
  assert.equal(calls.length,1);
  assert.ok(calls[0].includes('Mira Vale') && calls[0].includes('Community ward'));
  profile.skills = 'invalid';
  await assert.rejects(detect(), /unusable/);
});

test('generation uses the confirmed role, round, resume and job for any field', async t => {
  let prompt;
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    prompt=JSON.parse(init.body).messages[0].content;
    return Response.json({choices:[{message:{content:JSON.stringify({questions:[
      {q:'How did you organise the class?',category:'Planning',keyPoints:['goal','lesson'],modelAnswer:'Outline the lesson goal.',timeSec:80}
    ]})}}]});
  });
  const [q]=await ai.tailor({count:1,title:'Art Teacher',round:'Resume deep-dive',level:2,experience:'2–5 yrs'},
    'Ran a pottery club','Teach ceramics',{provider:'openai',key:'test'});
  for (const text of ['Art Teacher','Resume deep-dive','Ran a pottery club','Teach ceramics']) assert.ok(prompt.includes(text));
  assert.doesNotMatch(prompt,/data interview coach/i);
  assert.equal(q.timeSec,80);
});

test('roles outside the packs use explicitly listed skills and relevant deep-dive questions', async () => {
  const {localProfile} = await import('../js/roles.js');
  const profile = localProfile('Sol River\nSkills: Sourdough, lamination, pastry decoration\nBuilt a menu for a cafe.', 'Pastry Chef');
  assert.deepEqual(profile.skills,['Sourdough','lamination','pastry decoration']);
  const set = selectQuestions({role:'other',title:profile.targetRole,level:2,count:5,round:'Resume deep-dive'},profile);
  assert.ok(set.some(q=>q.q.includes('Sourdough')));
  assert.ok(set.every(q=>!q.q.includes('Sol River')));
});

test('behavioural rounds use resume examples and empty setup stays role-neutral', () => {
  const config = {role:'other', count:5, level:2, round:'HR'};
  const set = selectQuestions(config,{highlights:['Led a school reading club']});
  assert.ok(set.every(q=>q.behavioural));
  assert.ok(set.some(q=>q.q.includes('reading club')));
  for (const round of ['Technical','Mixed','Resume deep-dive']) {
    const generic = selectQuestions({...config,round,title:'General interview'});
    assert.ok(generic.every(q=>!q.q.includes('General interview')));
  }
});

test('AI cannot use the candidate name or a contact line as a detected title', async t => {
  let targetRole = 'Mira Vale';
  t.mock.method(globalThis,'fetch',async ()=>Response.json({choices:[{message:{content:JSON.stringify({
    targetRole,seniority:'Mid-level',industry:'Health',skills:['Triage'],highlights:[]
  })}}]}));
  for (targetRole of ['Mira Vale','Mira Vale — Registered Nurse','555 123 4567','mira@example.com']) {
    await assert.rejects(ai.detectProfile(fixture,'',{provider:'openai',key:'test'}),/unusable/);
  }
});

test('one unusable skill or highlight is dropped without losing the AI profile', async t => {
  t.mock.method(globalThis,'fetch',async ()=>Response.json({choices:[{message:{content:JSON.stringify({
    targetRole:'Registered Nurse',seniority:'Mid-level',industry:'Health',
    skills:['Triage','x'.repeat(61),'mira@example.com','Mira Vale'],highlights:['y'.repeat(251),'Led a ward audit']
  })}}]}));
  const profile = await ai.detectProfile(fixture,'',{provider:'openai',key:'test'});
  assert.deepEqual(profile.skills,['Triage']);
  assert.deepEqual(profile.highlights,['Led a ward audit']);
});

test('AI recognises a job heading outside the packs but rejects echoed Markdown names', async t => {
  let targetRole = 'Pastry Chef';
  t.mock.method(globalThis,'fetch',async ()=>Response.json({choices:[{message:{content:JSON.stringify({
    targetRole,seniority:'Mid-level',industry:'Food service',skills:[],highlights:[]
  })}}]}));
  const detect = (resume,job='')=>ai.detectProfile(resume,job,{provider:'openai',key:'test'});
  assert.equal((await detect('Pastry Chef\nSkills: lamination')).targetRole,'Pastry Chef');
  targetRole = 'Museum Conservator';
  assert.equal((await detect('Museum Conservator\nArt restoration','Museum Conservator')).targetRole,targetRole);
  targetRole = 'Mira Vale — Registered Nurse';
  await assert.rejects(detect('# Mira Vale\nRegistered Nurse'),/unusable/);
  await assert.rejects(detect('Mira Vale — Registered Nurse\nTriage'),/unusable/);
});

test('a resume pasted into the job field never turns the candidate name into the role', async () => {
  const { localProfile } = await import('../js/roles.js');
  const nurse = 'Priya Sharma\nRegistered Nurse\n6 years of experience in emergency and ICU nursing.\nSkills: patient care, triage, wound care';
  assert.equal(localProfile('', nurse).targetRole, 'Registered Nurse');
  assert.equal(localProfile(nurse, '').targetRole, 'Registered Nurse');
  assert.equal(localProfile(nurse, 'Product Designer').targetRole, 'Product Designer');
  assert.equal(localProfile(nurse, 'Senior Data Analyst\nWe are hiring an analyst to own dashboards.').targetRole, 'Senior Data Analyst');
});
