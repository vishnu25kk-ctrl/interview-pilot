import test from 'node:test';
import assert from 'node:assert/strict';
import {learnFor, youtubeSearch, suggestions, videoLanguageFor} from '../js/learn.js';

test('known skills get curated ad-free courses plus YouTube in the chosen language', () => {
  const plan = learnFor('SQL', 'Tamil');
  assert.ok(plan.courses.length >= 3);
  assert.ok(plan.courses.every(c => c.url.startsWith('https://')));
  assert.match(decodeURIComponent(plan.youtube.url), /SQL full course for beginners in Tamil/);
  assert.match(plan.youtubeEnglish.url, /search_query=SQL%20full%20course/);
});

test('any skill still gets free general sources and a YouTube search', () => {
  const plan = learnFor('Forklift operation', 'English');
  assert.equal(plan.courses.length, 0);
  assert.ok(plan.general.some(c => c.provider === 'NPTEL'));
  assert.ok(plan.general[0].url.includes('Forklift%20operation'));
  assert.equal(plan.youtubeEnglish, null);
  assert.equal(learnFor('   '), null);
});

test('skill text is encoded, never injected into URLs', () => {
  assert.ok(!youtubeSearch('C# "><script>', 'English').includes('<'));
  assert.ok(!learnFor('a&b=c').general[0].url.includes('&b=c'));
});

test('suggestions put job gaps first and remove duplicates', () => {
  assert.deepEqual(suggestions({gaps:['Tableau','SQL'], weak:['sql','DAX'], skills:['Power BI','']}), ['Tableau','SQL','DAX','Power BI']);
  assert.equal(videoLanguageFor('ta-IN'), 'Tamil');
  assert.equal(videoLanguageFor('en-IN'), 'English');
});

test('many video options: full courses, playlists, interview, projects, plus English and official channels', () => {
  const plan = learnFor('Power BI', 'Telugu');
  assert.equal(plan.videos.length, 6);
  assert.match(decodeURIComponent(plan.videos[1].url), /Power BI complete course in Telugu/);
  assert.ok(plan.videos[1].url.endsWith('&sp=EgIQAw%253D%253D'));
  assert.match(decodeURIComponent(plan.videos[2].url), /interview questions and answers in Telugu/);
  assert.ok(plan.channels[0].url.startsWith('https://www.youtube.com/@MicrosoftPowerBI/search?query=Power%20BI'));
  assert.ok(plan.channels.some(c => c.url.includes('/@iit/')));
  assert.ok(plan.more.some(c => c.provider === 'Coursera' && c.url.includes('isFree=true')));
});

test('any typed language works and is cleaned', () => {
  assert.equal(learnFor('SQL', 'swahili').language, 'swahili');
  assert.equal(learnFor('SQL', 'tamil').language, 'Tamil');
  assert.equal(learnFor('SQL', '<>"123').language, 'English');
  assert.equal(learnFor('SQL', '<b>Tamil</b>').language, 'bTamilb');
  assert.equal(learnFor('SQL', 'English').videos.length, 4);
  assert.equal(videoLanguageFor('gu-IN'), 'Gujarati');
  assert.equal(videoLanguageFor('fil-PH'), 'Filipino');
});

test('new skill areas have curated free courses', () => {
  for (const skill of ['Tableau','Linux','Cybersecurity','Data engineering','Spark','MongoDB','Flutter','Nursing','Spoken English','Digital marketing','C++'])
    assert.ok(learnFor(skill).courses.length >= 1, skill);
});

test('weak answers learn the real skill, not the question category', async () => {
  const {learnTopic} = await import('../js/learn.js');
  assert.equal(learnTopic({category:'Job match', skill:'Tableau'}), 'Tableau');
  assert.equal(learnTopic({category:'Job match'}), '');
  assert.equal(learnTopic({category:'Resume'}), '');
  assert.equal(learnTopic({category:'Values', role:'hr', behavioural:true}), 'Interview skills');
  assert.equal(learnTopic({category:'Variance analysis', role:'finance'}), 'Variance analysis');
  const {selectQuestions} = await import('../data/questions.js');
  const qs = selectQuestions({role:'data', title:'Data Analyst', round:'Mixed', level:2, count:6, gaps:['Tableau']},
    {skills:['SQL'], highlights:[], gaps:['Tableau']});
  const gap = qs.find(q => q.category === 'Job match');
  if (gap) assert.equal(gap.skill, 'Tableau');
});
