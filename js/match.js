import {packs} from './roles.js';

const ignore = new Set(`a an the and or with in of for at on by from to as is are be can will must have has
  our your you we us who this that it their about what how why if so all any other someone looking seeking
  need join hiring work working team company role position job description title overview location remote
  responsibilities duties qualifications requirements required preferred essential desired skills technical
  experience knowledge expertise proficiency proficient familiarity strong excellent good ability years year
  minimum plus including using use build develop design manage support lead senior junior staff manager
  specialist professional engineer engineering developer analyst software data primary secondary school
  teacher registered nurse full time benefits apply candidates candidate ideal nice key proven summary highly motivated dedicated responsible duties certification certified
  communication verbal written ability detail oriented fast paced environment opportunity salary`.split(/\s+/));

// Match whole phrases before individual words so "Power BI" counts only once.
const skills = Object.values(packs).flatMap(pack=>pack.skills).sort((a,b)=>b.length-a.length);
const canonical = new Map(skills.map(skill=>[skill.toLowerCase(),skill]));
const literal = word=>word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const terms = new RegExp('(?<![a-z0-9])(?:' + skills.map(literal).join('|') +
  '|\\.?[a-z][a-z0-9]*(?:[./_-][a-z0-9]+)*(?:\\+\\+|#)?)(?![a-z0-9])','gi');
const technical = new Set('terraform graphql redis kafka postgresql mysql mongodb linux golang rust azure gcp spark airflow dbt jira angular vue django flask'.split(' '));

export function jobMatch(resume, job) {
  const normalise = text=>text.replace(/\s+/g,' ');
  const found = new Map();
  const source = job.replace(/[ \t]+/g,' ');
  const plainCap = word => /^[A-Z][a-z]+$/.test(word);
  // A capitalised word that opens a sentence or line ("Summary", "Highly") is ordinary English, not a skill.
  const opensSentence = index => /(?:^|[\n.!?:;•\-–—(]\s*)$/.test(source.slice(Math.max(0,index-3),index)) || index === 0;
  const matches = [...source.matchAll(terms)];
  for (let i = 0; i < matches.length; i++) {
    let term = matches[i][0];
    const index = matches[i].index;
    // Join neighbouring capitalised words into one phrase: "Machine Learning".
    const known = word => canonical.has(word.toLowerCase()) || technical.has(word.toLowerCase());
    while (plainCap(term.split(' ').pop()) && !known(term) && matches[i+1] && plainCap(matches[i+1][0]) && !known(matches[i+1][0])
      && source.slice(index + term.length, matches[i+1].index) === ' ' && !ignore.has(matches[i+1][0].toLowerCase())) {
      term += ' ' + matches[++i][0];
    }
    const key = term.toLowerCase();
    if (found.has(key) || term.length > 50) continue;
    const skill = canonical.get(key);
    if (!skill) {
      if (ignore.has(key) || term.length < 2) continue;
      const signal = /[A-Z].*[A-Z]|[0-9.+#/_]/.test(term) || technical.has(key) || term.includes(' ');
      const after = source.slice(index + term.length, index + term.length + 25);
      const toolLike = /^\s*(?:is\s+)?(?:a plus|preferred|required|experience|knowledge|skills?)\b/i.test(after);
      if (!signal && !(plainCap(term) && (!opensSentence(index) || toolLike))) continue;
    }
    found.set(key,skill || term);
  }
  // Drop a term that is only part of a longer one, e.g. "BI" when "Power BI" is listed.
  for (const [key] of found) {
    if ([...found.keys()].some(other => other !== key && new RegExp('(?:^|[^a-z0-9])'+literal(key)+'(?![a-z0-9])').test(other))) found.delete(key);
  }
  const text = normalise(resume);
  const matched = [], missing = [];
  for (const term of found.values()) {
    const present = new RegExp('(?:^|[^a-z0-9])'+literal(term)+'(?![a-z0-9])','i').test(text);
    (present ? matched : missing).push(term);
  }
  const percent = found.size ? Math.round(100 * matched.length / found.size) : 0;
  return {percent, matched:matched.slice(0,8), missing:missing.slice(0,8)};
}
