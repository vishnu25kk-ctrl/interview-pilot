// Interviewer styles, the Coding and Aptitude rounds, and difficulty that follows your answers.
import {aptitudeSet} from '../data/aptitude.js';
import {codingSet} from '../data/coding.js';
import {spareQuestions} from '../data/questions.js';

// A style changes the tone, time and follow-ups. It never changes how an answer is scored.
export const styles = {
  Friendly:{time:1.25, every:4, probeBelow:5, rate:.93, pitch:1.08, about:'Encouraging, 25% more time and few follow-ups.',
    first:'Thanks for joining me. Take your time, and just tell me what you know.', next:['Thank you. Here is the next one.', 'Thanks for that. Let’s keep going.', 'Good to know. Let’s move on.']},
  Standard:{time:1, every:3, probeBelow:7, rate:.97, pitch:1, about:'Balanced time and follow-ups.', first:'', next:['']},
  Tough:{time:.75, every:1, probeBelow:9, rate:1.04, pitch:.88, about:'Direct, 25% less time and a follow-up on any answer that is not strong.',
    first:'Let’s start. Be specific, and get to the point.', next:['Next question. Keep it precise.', 'Moving on. I want details here.', 'Next. Convince me.']}
};
export const styleOf = name => styles[name] ?? styles.Standard;
export function opening(name, index) {
  const style = styleOf(name);
  return index === 0 ? style.first : style.next[(index - 1) % style.next.length];
}
export const paced = (questions, name) => questions.map(q => ({...q, timeSec:Math.round(q.timeSec * styleOf(name).time / 5) * 5}));

export function canFinishEarly(session, followUpPossible) {
  return session.feedback === 'end' && (session.index + 1 < session.questions.length || followUpPossible);
}

export function finishAfterCurrent(session) {
  session.questions.length = session.index + 1;
}

export const isPractical = round => round === 'Coding' || round === 'Aptitude';
export function practicalQuestions({round, level, count, focus}) {
  const unique = round === 'Coding' ? codingSet({level, count, focus}) : aptitudeSet({level, count, focus});
  const all = [...unique];
  for (let pass = 2; all.length < count && unique.length; pass++)
    all.push(...unique.slice(0, count - all.length).map(q => ({...q, id:q.id + '~' + pass, repeat:pass})));
  return all;
}

// Questions held back, so the interview can become easier or harder as it goes.
export function spares(config, questions) {
  const used = new Set(questions.map(q => q.q));
  const list = config.round === 'Coding' ? codingSet({...config, count:999})
    : config.round === 'Aptitude' ? [1, 2, 3].flatMap(level => aptitudeSet({level, focus:config.focus, count:Math.min(40, config.count)}, new Set(used)))
    : spareQuestions(config);
  return paced(list.filter(q => !used.has(q.q)), config.style);
}

export function nextLevel(level, results) {
  const last = results.at(-1);
  if (!last || last.question.followUp) return level;
  // One lucky guess is not enough: a multiple-choice round needs two right answers in a row.
  const before = results.at(-2);
  const up = last.score >= 7.5 && (last.question.kind !== 'aptitude' || (before?.score >= 7.5 && before.question.difficulty === last.question.difficulty));
  return up ? Math.min(3, level + 1) : last.score < 4 ? Math.max(1, level - 1) : level;
}

// Questions about your resume, a skill gap or the company always stay where they are.
const movable = q => !q.followUp && !q.repeat && !q.personal && !String(q.id).startsWith('company-');
export function adapt(session, index) {
  const {questions, spare, level} = session, next = questions[index];
  if (!next || !movable(next) || next.difficulty === level) return '';
  const old = next.difficulty;
  const fits = q => movable(q) && q.difficulty === level && Boolean(q.behavioural) === Boolean(next.behavioural) && q.category !== undefined;
  const later = questions.findIndex((q, i) => i > index && fits(q));
  if (later > 0) [questions[index], questions[later]] = [questions[later], next];
  else {
    const at = spare.findIndex(fits);
    if (at < 0) return '';
    [questions[index]] = spare.splice(at, 1, next);
  }
  return level > old ? 'harder' : 'easier';
}
