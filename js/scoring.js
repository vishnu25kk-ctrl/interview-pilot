export const dimensions = ['Accuracy', 'Depth', 'Structure', 'Communication'];
export const round1 = n => Math.round(n * 10) / 10;
export const countWords = text => text.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu)?.length ?? 0;
export const countFillers = text => text.match(/\b(?:um+|uh+|like|basically|actually|you\s+know|so)\b/gi)?.length ?? 0;
export const wpm = (words, seconds) => seconds > 0 ? Math.round(words * 60 / seconds) : 0;

export function delivery(text, seconds, limit, speechSeconds = 0, spokenWords = 0) {
  return { words: countWords(text), fillers: countFillers(text), seconds: Math.round(seconds), limit,
    speechSeconds, spokenWords, wpm: speechSeconds && spokenWords ? wpm(spokenWords, speechSeconds) : null };
}

// Only the curated bank contains regular expressions. Provider text is always literal.
export function labels(question) {
  return question.keyPoints.map(p => question.generated ? p : p.split('|')[0].replaceAll('?', '').replaceAll('.', '-'));
}

function matches(text, pattern, generated) {
  if (generated) {
    const terms = pattern.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(x => x.length > 2) ?? [];
    const tokens = new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu));
    return terms.length > 0 && terms.filter(x => tokens.has(x)).length >= Math.ceil(terms.length * .65);
  }
  return new RegExp('\\b(?:' + pattern + ')\\b', 'i').test(text);
}

const star = [
  /\b(when|during|once|project|situation|team|faced|at the time)\b/i,
  /\b(goal|task|needed|had to|responsible|asked|objective|deadline|challenge)\b/i,
  /\bI (?!was\b|had\b|needed\b|would\b|think\b)[a-z]+ed\b|\bI (took|led|built|made|met|ran|wrote|chose|set|found|did)\b/i,
  /\b(result|outcome|learned|learnt|reduced|saved|improved|increased|fell|delivered|resolved|finally)\b|\d+%/i
];

export function offlineScore(question, text) {
  const words = countWords(text);
  const covered = [], missed = [];
  const points = labels(question);
  question.keyPoints.forEach((pattern, index) => {
    const hit = words && matches(text, pattern, question.generated);
    (hit ? covered : missed).push(points[index]);
  });

  const coverage = covered.length / points.length;
  const evidence = /\b(because|therefore|example|so that|such as|instead|otherwise|trade.off|which|result|if|when)\b|\d/i.test(text);
  const ordered = /\b(first|second|then|next|finally|however|so|but|because|therefore|while)\b/i.test(text);
  const clauses = text.trim().split(/[.!?;\n]+/).filter(s => s.trim()).length;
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
  return { score, scores, covered, missed, better: question.modelAnswer, mode:'Offline' };
}
