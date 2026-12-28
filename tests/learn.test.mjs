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
  const plan = learnFor('Patient care', 'English');
  assert.equal(plan.courses.length, 0);
  assert.ok(plan.general.some(c => c.provider === 'NPTEL'));
  assert.ok(plan.general[0].url.includes('Patient%20care'));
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
