import test from 'node:test';
import assert from 'node:assert/strict';
import {selectQuestions} from '../data/questions.js';
import {offlineScore} from '../js/scoring.js';
import {tailor} from '../js/ai.js';

test('job match finds whole skills across packs, keeps phrases intact and ignores job boilerplate', async () => {
  const {jobMatch} = await import('../js/match.js');
  const match = jobMatch('JavaScript, POWER BI, c++, patient care and node.js',
    'We are hiring a Senior Software Engineer. Required skills: Java, Power BI, C++, C#, Patient Care, Node.js, JAVA.');
  assert.equal(match.percent,67);
  assert.deepEqual(match.matched.sort(), ['C++','Node.js','Patient care','Power BI']);
  assert.deepEqual(match.missing.sort(), ['C#','Java']);
});

test('additional job terms are matched case-insensitively, including technical punctuation', async () => {
  const {jobMatch} = await import('../js/match.js');
  const match = jobMatch('terraform and ci/cd', 'Experience with Terraform, CI/CD and GraphQL. Terraform preferred.');
  assert.deepEqual(match.matched.sort(), ['CI/CD','Terraform']);
  assert.deepEqual(match.missing, ['GraphQL']);
  assert.deepEqual(jobMatch('SQL', 'We are looking for someone with experience.'), {percent:0,matched:[],missing:[]});
});

test('match percentage uses all terms before limiting both lists to eight', async () => {
  const {jobMatch} = await import('../js/match.js');
  const resume = 'JavaScript TypeScript React Python Java Docker Kubernetes Git AWS';
  const job = resume+' SQL Excel Scrum Jira Agile Tableau Snowflake Pandas SEO SEM DAX';
  const match = jobMatch(resume,job);
  assert.equal(match.matched.length,8);
  assert.equal(match.missing.length,8);
  assert.equal(match.percent,45);
});

test('gap questions fit the selected round and count and have an assessable answer', () => {
  const profile = {gaps:['Terraform','C++','GraphQL'],skills:['Python']};
  for (const round of ['Technical','Mixed','HR','Resume deep-dive']) {
    for (const count of [1,5,100]) {
      const set = selectQuestions({role:'software', title:'Software Engineer', round, level:2, count},profile);
      const fresh = set.filter(q=>!q.repeat);
      const gaps = fresh.filter(q=>q.q.startsWith('The job asks for '));
      assert.equal(gaps.length, ['Technical','Mixed'].includes(round) ? Math.min(2,count) : 0);
      assert.equal(new Set(fresh.map(q=>q.q)).size,fresh.length);
      assert.equal(set.length,count);
      if (round==='Mixed' && count===5) assert.ok(set.some(q=>q.behavioural));
      gaps.forEach((q,i)=>{
        assert.equal(q.q,`The job asks for ${profile.gaps[i]}. How would you get up to speed with it, and what related experience can you show?`);
        assert.ok(q.personal && q.tip && q.modelAnswer.includes(profile.gaps[i]));
        assert.ok(offlineScore(q,q.modelAnswer).scores.Accuracy >= 7);
      });
    }
  }
});

test('tailoring asks for a gap question with the missing skills as data', async t => {
  let prompt;
  t.mock.method(globalThis,'fetch',async (url,init)=>{
    prompt = JSON.parse(init.body).messages[0].content;
    const q = {q:'How would you learn Terraform?', category:'Growth', timeSec:90,
      keyPoints:['practice','feedback'], modelAnswer:'I would ask for feedback.'};
    return Response.json({choices:[{message:{content:JSON.stringify({questions:[q]})}}]});
  });
  await tailor({round:'Technical',count:1,level:2,title:'Engineer',experience:'Mid',gaps:['Terraform']},
    'Python','Terraform',{provider:'openai',key:'test'});
  assert.deepEqual(JSON.parse(prompt.split('Data: ').at(-1)).gaps,['Terraform']);
  assert.match(prompt,/at least one .*gap/i);
});

test('sentence-opening words are not skills, but real tools and phrases are kept', async () => {
  const {jobMatch} = await import('../js/match.js');
  const a = jobMatch('SQL', 'Software Engineer (Remote)\nJob Summary\nMust Have: AWS, Java and React. Highly motivated. Machine Learning a plus.');
  assert.deepEqual(a.missing, ['AWS','Java','React','Machine Learning']);
  const b = jobMatch('Skills: SQL, Power BI, DAX', 'Senior BI Developer. Must have SQL, Power BI, Tableau and Azure. Looker a plus.');
  assert.deepEqual(b.matched, ['SQL','Power BI']);
  assert.deepEqual(b.missing, ['Tableau','Azure','Looker']);
});
