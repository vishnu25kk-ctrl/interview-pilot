import {questions} from '../data/questions.js';

const bank = new Map(questions.map(question=>[question.id,question]));
const progressKey = 'interviewPilot.progress.v1';
const preferencesKey = 'interviewPilot.settings.v1';
const defaults = { provider:'gemini', key:'', read:true, handsFree:false, followUp:true };
export const weakThreshold = 7;

function read(key, fallback, storage) {
  try { return JSON.parse((storage ?? localStorage).getItem(key)) ?? fallback; }
  catch { return fallback; }
}

export function loadSettings() {
  const prefs = read(preferencesKey, {});
  const options = {...defaults};
  options.provider = prefs.provider === 'openai' ? 'openai' : 'gemini';
  if (typeof prefs.key === 'string') options.key = prefs.key;
  for (const name of ['read','handsFree','followUp']) {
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
    && entry.breakdown.every(row=>typeof row?.category === 'string' && validScore(row.score)));
  const queue = list(data.queue).filter(item => bank.has(item?.id) && Number.isFinite(item.due)
    && [0,1,2].includes(item.step)).map(({id,due,step})=>({question:bank.get(id),due,step}));
  return {history,queue};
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
  const {history, queue} = loadProgress(storage);
  const {date, role, round, results} = session;
  const score = Math.round(10 * results.reduce((n,r) => n + r.score, 0) / results.length) / 10;
  const entry = { date, role, round, score, count: results.length,
    breakdown: results.map(r => ({category:r.question.generated ? 'AI question' : r.question.category,
      score:r.score, skipped:r.skipped})) };
  const data = { history:[entry, ...history].slice(0,100),
    queue:reviseQueue(queue, results, date).map(({question,step,due})=>({id:question.id,step,due})) };
  (storage ?? localStorage).setItem(progressKey, JSON.stringify(data));
}
