import {nonEnglish} from './speech.js';

export const dimensions = ['Accuracy', 'Depth', 'Structure', 'Communication'];
export const round1 = n => Math.round(n * 10) / 10;

export function bestAttempt(previous, current) {
  const best = previous && (previous.score > current.score || current.skipped) ? previous : current;
  return {...best, attempts:(previous?.attempts ?? 0)+1, firstScore:previous?.firstScore ?? current.score};
}

export function attemptLabel(best, current) {
  if (best.attempts === 1) return '';
  const change = round1(current.score - best.firstScore);
  return `Attempt ${best.attempts} · ${current.score.toFixed(1)}/10 (${change > 0 ? '+' : ''}${change.toFixed(1)} since attempt 1)`;
}

export const countWords = text => text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:[-'\u2019][\p{L}\p{N}\p{M}]+)*/gu)?.length ?? 0;
export const countFillers = text => text.match(/\b(?:um+|uh+|like|basically|actually|you\s+know|so)\b/gi)?.length ?? 0;
export const wpm = (words, seconds) => seconds > 0 ? Math.round(words * 60 / seconds) : 0;

// The speaking pace you aim for, in words per minute.
export const paces = {Relaxed:[90,130], Standard:[110,165], Fast:[140,190]};
export const paceRange = name => paces[name] ?? paces.Standard;
export function paceNote({wpm:rate, pace}) {
  if (!rate) return '';
  const [low, high] = paceRange(pace);
  return `${rate < low ? 'Slower than' : rate > high ? 'Faster than' : 'On'} your ${low}–${high} WPM target`;
}

export function confidence(d) {
  if (!d.words) return null;
  const [low, high] = paceRange(d.pace);
  const fillerPenalty = Math.max(0, 10 - (d.fillers / d.words) * 120);
  const pacePenalty = d.wpm === null ? 7 : d.wpm >= low && d.wpm <= high ? 10 : d.wpm > high ? Math.max(0, 10 - (d.wpm - high) * 0.12) : Math.max(0, 10 - (low - d.wpm) * 0.08);
  const timePct = d.seconds / d.limit;
  const timePenalty = timePct >= 0.3 && timePct <= 0.95 ? 10 : timePct > 0.95 ? 6 : Math.max(0, timePct * 30);
  const substance = Math.min(10, d.words * 0.25);
  return round1(fillerPenalty * 0.35 + pacePenalty * 0.3 + timePenalty * 0.15 + substance * 0.2);
}

export const confidenceLabel = score => score >= 8 ? 'High' : score >= 5.5 ? 'Moderate' : 'Low';

export function delivery(text, seconds, limit, speechSeconds = 0, spokenWords = 0, pace = 'Standard') {
  const d = { words: countWords(text), fillers: countFillers(text), seconds: Math.round(seconds), limit,
    speechSeconds, spokenWords, pace, wpm: speechSeconds && spokenWords ? wpm(spokenWords, speechSeconds) : null };
  d.confidence = confidence(d);
  return d;
}

// How the words in an answer got there. Null means there is no answer yet.
export const answerMethod = ({spoken = false, typed = false}) => spoken && typed ? 'both' : spoken ? 'voice' : typed ? 'typed' : null;
export const methodLabels = {voice:'Voice', typed:'Typed', both:'Voice + typed'};

// Only the curated bank contains regular expressions. Provider text is always literal.
export function labels(question) {
  if (question.pointLabels?.length === question.keyPoints.length) return question.pointLabels;
  return question.keyPoints.map(p => question.generated ? p : p.split('|')[0].replaceAll('?', '').replaceAll('.', '-'));
}

// Speech recognition often writes tech terms as everyday words ("sequel" for SQL).
const HEARD = [[/\bmy sequel\b/gi,'MySQL'],[/\bno sequel\b/gi,'NoSQL'],[/\bpost ?gres(?: sequel)?\b/gi,'PostgreSQL'],
  [/\bsequel\b/gi,'SQL'],[/\bpower b\.? ?i\b|\bpower be\b/gi,'Power BI'],[/\bdax\b|\bdacs\b/gi,'DAX'],
  [/\bjava script\b/gi,'JavaScript'],[/\bpie ?thon\b/gi,'Python'],[/\bsnow flake\b/gi,'Snowflake']];
export const normalizeSpeech = text => HEARD.reduce((t,[re,to]) => t.replace(re,to), text);

const STOP = new Set(['the','and','for','with','into','from','that','this','your','you','are','was','its','per','one','use','how','what','why']);

// Light stemmer so "filters", "filtered" and "filtering" all match "filter".
export function stem(word) {
  let w = word.toLowerCase();
  if (w.length <= 3) return w;
  for (const suf of ['ations','ation','ments','ment','ings','ing','ies','ied','ers','er','ed','es','s','ly']) {
    if (w.length - suf.length >= 3 && w.endsWith(suf)) {
      w = w.slice(0, -suf.length) + (suf === 'ies' || suf === 'ied' ? 'y' : '');
      break;
    }
  }
  return w.replace(/e$/, '');
}

const stemsOf = text => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
  .filter(x => x.length > 2 && !STOP.has(x)).map(stem);

// Fraction (0..1) of an alternative's meaningful words that appear in the answer, by stem.
function stemCoverage(answerStems, phrase) {
  const terms = [...new Set(stemsOf(phrase.replace(/[?()\\[\]^$*+{}.]/g, ' ')))];
  if (!terms.length) return 0;
  const hits = terms.filter(t => answerStems.some(a => a === t || (t.length >= 5 && a.startsWith(t)) || (a.length >= 5 && t.startsWith(a))));
  return hits.length / terms.length;
}

// Returns credit for one key point: 1 = covered, 0.5 = partly covered, 0 = missed.
export function matchCredit(text, pattern, generated) {
  const answerStems = stemsOf(text);
  if (generated) {
    const c = stemCoverage(answerStems, pattern);
    return c >= .65 ? 1 : c >= .4 ? .5 : 0;
  }
  try { if (new RegExp('\\b(?:' + pattern + ')\\b', 'i').test(text)) return 1; } catch { /* fall through to stem match */ }
  const best = Math.max(0, ...pattern.split('|').map(alt => stemCoverage(answerStems, alt)));
  return best >= 1 ? 1 : best >= .5 ? .5 : 0;
}

const star = [
  /\b(when|during|once|project|situation|team|faced|at the time)\b/i,
  /\b(goal|task|needed|had to|responsible|asked|objective|deadline|challenge)\b/i,
  /\bI (?!was\b|had\b|needed\b|would\b|think\b)[a-z]+ed\b|\bI (took|led|built|made|met|ran|wrote|chose|set|found|did)\b/i,
  /\b(result|outcome|learned|learnt|reduced|saved|improved|increased|fell|delivered|resolved|finally)\b|\d+%/i
];

export function offlineScore(question, raw, language) {
  const text = normalizeSpeech(raw);
  const words = countWords(text);
  const covered = [], missed = [];
  const points = labels(question);
  let credit = 0;
  question.keyPoints.forEach((pattern, index) => {
    const c = words ? matchCredit(text, pattern, question.generated) : 0;
    credit += c;
    if (c === 1) covered.push(points[index]);
    else if (c > 0) covered.push(points[index] + ' (partly)');
    else missed.push(points[index]);
  });

  const coverage = points.length ? credit / points.length : 0;
  const evidence = /\b(because|therefore|example|so that|such as|instead|otherwise|trade.off|which|result|if|when)\b|\d/i.test(text);
  const ordered = /\b(first|second|then|next|finally|however|so|but|because|therefore|while)\b/i.test(text);
  // Speech recognition returns no punctuation, so treat about 15 spoken words as one sentence.
  const sentences = text.trim().split(/[.!?;\n]+/).filter(s => s.trim()).length;
  const clauses = Math.max(sentences, Math.floor(words / 15));
  const structure = question.behavioural
    ? star.filter(re => re.test(text)).length * 2.5
    : Math.min(10, Math.min(clauses, 3) * 2 + (ordered ? 3 : 0) + (words >= 12 ? 1 : 0));
  const scores = {
    Accuracy: round1(10 * coverage),
    Depth: round1(coverage * (5 + Math.min(3, words / 10) + (evidence ? 2 : 0))),
    Structure: words ? structure : 0,
    Communication: words ? round1(Math.max(0, Math.min(10, words * .8) - 35 * countFillers(text) / words)) : 0
  };
  const score = round1(.45 * scores.Accuracy + .25 * scores.Depth + .15 * scores.Structure + .15 * scores.Communication);
  const name = nonEnglish(language);
  const note = name ? `Offline scoring understands English only. Add a Gemini key to score answers in ${name}.` : '';
  return { score, scores, covered, missed, better: question.modelAnswer, mode:'Offline', note };
}

// Without an AI key, a shallow answer still gets one probing follow-up about a point it missed.
export function canFollowUpOffline(question, language) {
  return !question.followUp && !question.repeat && !nonEnglish(language);
}

export function offlineFollowUp(question, result, language, style = 'Standard', probeBelow = 7) {
  if (!canFollowUpOffline(question, language) || result.skipped || result.score >= probeBelow || !result.missed.length) return null;
  const names = labels(question), index = names.indexOf(result.missed[0]);
  if (index < 0) return null;
  const point = /^[A-Z][a-z]/.test(names[index]) ? names[index][0].toLowerCase() + names[index].slice(1) : names[index];
  return {...question, id:question.id + '~follow', followUp:true, timeSec:60,
    q:style === 'Friendly' ? `Let\u2019s build on that. Could you also tell me a little about this: ${point}?`
      : style === 'Tough' ? `That is not enough for me yet. You left this out: ${point}. Explain it, and tell me why it matters.`
      : `Let\u2019s go one step further. You have not covered this yet: ${point}. What can you tell me about it?`,
    keyPoints:[question.keyPoints[index]], pointLabels:[names[index]]};
}
