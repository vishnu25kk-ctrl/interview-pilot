// Filters past sessions by role and compares scores over time. Works on saved numbers only.
import {dimensions, round1} from './scoring.js';

export const measures = ['Overall', ...dimensions];
const jobOf = entry => (entry.job || entry.role).trim();
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const valueOf = (entry, measure) => measure === 'Overall' ? entry.score : entry.scores?.[measure];

// One name per role, newest first, whatever capital letters were typed.
export function rolesIn(history) {
  const roles = new Map();
  for (const entry of history) if (!roles.has(jobOf(entry).toLowerCase())) roles.set(jobOf(entry).toLowerCase(), jobOf(entry));
  return [...roles.values()];
}

// History is stored newest first. Each row compares the first and latest session that has that score.
export function compare(history, {role = '', measure = 'Overall'} = {}) {
  const sessions = history.filter(entry => !role || same(jobOf(entry), role));
  const series = name => sessions.filter(entry => Number.isFinite(valueOf(entry, name)))
    .map(entry => ({date:entry.date, score:valueOf(entry, name)}));
  const rows = measures.flatMap(name => {
    const list = series(name);
    if (!list.length) return [];
    const first = list.at(-1).score, latest = list[0].score;
    return [{name, first, latest, count:list.length, change:list.length > 1 ? round1(latest - first) : null}];
  });
  return {sessions, rows, points:series(measure)};
}
