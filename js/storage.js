import {questions} from '../data/questions.js';
import {accents,languages,defaultLanguage} from './speech.js';
import {dimensions,paces,round1} from './scoring.js';

const bank = new Map(questions.map(question=>[question.id,question]));
const progressKey = 'interviewPilot.progress.v1';
const preferencesKey = 'interviewPilot.settings.v1';
const defaults = { provider:'gemini', key:'', free:true, read:true, voice:true, handsFree:true, pause:6, followUp:true, video:false, language:defaultLanguage, pace:'Standard', accent:'auto' };
export const pauses = [4,6,10];
export const weakThreshold = 7;

function localDay(timestamp) {
  const d = new Date(timestamp);
  const pad = n=>String(n).padStart(2,'0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

// Walk calendar labels in UTC so daylight saving changes cannot skip a day.
export function streak(dates, today) {
  const days = new Set(dates);
  const cursor = new Date(today + 'T00:00:00Z');
  if (!Number.isFinite(cursor.getTime())) return 0;
  const yesterday = ()=>cursor.setUTCDate(cursor.getUTCDate()-1);
  if (!days.has(today)) yesterday();
  let count = 0;
  while (days.has(cursor.toISOString().slice(0,10))) {
    count++;
    yesterday();
  }
  return count;
}

export function practiceLine({dates=[], total=0, best}, today = localDay(Date.now())) {
  return `${streak(dates,today)}-day practice streak · ${total} session${total===1?'':'s'}${best > 0 ? ' · best score ' + best.toFixed(1) : ''}`;
}

function read(key, fallback, storage) {
  try { return JSON.parse((storage ?? localStorage).getItem(key)) ?? fallback; }
  catch { return fallback; }
}

export function loadSettings() {
  const prefs = read(preferencesKey, {});
  const options = {...defaults};
  options.provider = prefs.provider === 'openai' ? 'openai' : 'gemini';
  if (typeof prefs.key === 'string') options.key = prefs.key;
  if (Object.hasOwn(languages,prefs.language)) options.language = prefs.language;
  if (Object.hasOwn(paces,prefs.pace)) options.pace = prefs.pace;
  if (Object.hasOwn(accents,prefs.accent)) options.accent = prefs.accent;
  if (pauses.includes(prefs.pause)) options.pause = prefs.pause;
  // Settings saved before voice-first practice stored handsFree:false as the old default, not a choice.
  const names = typeof prefs.voice === 'boolean' ? ['read','voice','handsFree','followUp','video'] : ['read','followUp','video'];
  if (prefs.free === false) options.free = false;
  for (const name of names) {
    if (typeof prefs[name] === 'boolean') options[name] = prefs[name];
  }
  return options;
}
export function saveSettings(settings) {
  localStorage.setItem(preferencesKey, JSON.stringify(settings));
}
export function loadProgress(storage) {
  const data = read(progressKey, {}, storage);
  const list = value => Array.isArray(value) ? value : [];
  const validScore = n => Number.isFinite(n) && n >= 0 && n <= 10;
  const history = list(data.history).filter(entry => Number.isFinite(entry?.date)
    && typeof entry.role === 'string' && validScore(entry.score)
    && Number.isInteger(entry.count) && Array.isArray(entry.breakdown)
    && entry.breakdown.every(row=>typeof row?.category === 'string' && validScore(row.score)))
    // The job and the four averages are newer than the rest. Drop damaged ones and keep the session.
    .map(({job, scores, ...entry}) => ({...entry, ...(typeof job === 'string' && job.trim() && {job}),
      ...(scores && dimensions.every(k=>validScore(scores[k])) && {scores})}));
  const queue = list(data.queue).filter(item => bank.has(item?.id) && Number.isFinite(item.due)
    && [0,1,2].includes(item.step)).map(({id,due,step})=>({question:bank.get(id),due,step}));
  if (!history.length) return {history,queue};
  // Older saves only have timestamps. Preserve dates and totals beyond the 100 visible entries.
  const dates = Array.isArray(data.dates) ? data.dates.filter(d=>typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
    : history.map(s=>localDay(s.date));
  const total = Number.isSafeInteger(data.total) && data.total >= history.length ? data.total : history.length;
  const best = Math.max(validScore(data.best) ? data.best : 0, ...history.map(s=>s.score));
  return {history,queue,dates:[...new Set(dates)],total,best};
}
export function clearProgress() {
  localStorage.removeItem(progressKey);
}

// A miss resets the interval. Three successful reviews retire a question.
export function reviseQueue(queue, results, now) {
  const entries = new Map(queue.map(item => [item.question.id, item]));
  for (const {question, score} of results) {
    // AI text can echo private context. Only bank questions can be recalled by ID.
    if (question.generated || !bank.has(question.id)) continue;
    const previous = entries.get(question.id);
    if (!previous && score >= weakThreshold) continue;
    const step = score < weakThreshold ? 0 : previous.step + 1;
    if (step >= 3) entries.delete(question.id);
    else entries.set(question.id, {question, step, due: now + [1,3,7][step] * 86400000});
  }
  return [...entries.values()].sort((a,b) => a.due - b.due);
}

export function saveSession(session, storage) {
  const {history, queue, dates=[], total=0, best=0} = loadProgress(storage);
  const {date, role, job, round, results} = session;
  const rated = results.length && results.every(r=>dimensions.every(k=>Number.isFinite(r.scores?.[k])));
  const score = Math.round(10 * results.reduce((n,r) => n + r.score, 0) / results.length) / 10;
  const entry = { date, role, round, score, count: results.length,
    ...(job && {job}),
    ...(rated && {scores:Object.fromEntries(dimensions.map(k=>[k,round1(results.reduce((n,r)=>n+r.scores[k],0)/results.length)]))}),
    breakdown: results.map(r => ({category:r.question.generated ? 'AI question' : r.question.category,
      score:r.score, skipped:r.skipped, attempts:r.attempts ?? 1})) };
  const data = { history:[entry, ...history].slice(0,100),
    dates:[...new Set([...dates,localDay(date)])], total:total+1, best:Math.max(best,score),
    queue:reviseQueue(queue, results, date).map(({question,step,due})=>({id:question.id,step,due})) };
  (storage ?? localStorage).setItem(progressKey, JSON.stringify(data));
}
