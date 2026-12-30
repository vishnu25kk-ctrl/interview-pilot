import {learnFor, learnTopic, videoLanguageFor} from './learn.js';
import {bodyOverview} from './body.js';
let videoLanguage = 'English';
export const setVideoLanguage = code => { videoLanguage = videoLanguageFor(code); };
import {dimensions, methodLabels, round1, wpm, confidence, confidenceLabel, paceNote, paceRange} from './scoring.js';
import {radar} from './charts.js';
import {escapeHTML as esc, time, icon, dateLabel, downloadMarkdown} from './ui.js';
import {weakThreshold} from './storage.js';
import {practicalMarkdown, practicalReview, practicalSummary} from './practical.js';
import {solutionFor} from '../data/coding.js';

function coaching(results, scores, stats) {
  const fixes = [];
  const gaps = results.flatMap((r,i) => r.missed.map(point => ({point, i, score:r.score}))).sort((a,b)=>a.score-b.score);
  if (results.some(r=>r.skipped)) fixes.push('Revisit skipped questions. Start with a definition or a concrete situation.');
  if (gaps.length) fixes.push(`For question ${gaps[0].i + 1}, explain "${gaps[0].point}" and give an example.`);
  if (stats.words && stats.fillers / stats.words > .04) fixes.push('Replace filler words with a short pause before each new point.');
  const [low, high] = paceRange(stats.pace);
  if (stats.wpm > high + 5) fixes.push('Slow down and pause between your reasoning and your conclusion.');
  if (stats.wpm && stats.wpm < low - 15) fixes.push('Rehearse a concise opening to keep your speaking pace steady.');
  if (results.some(r=>r.delivery.seconds >= r.delivery.limit)) fixes.push('Leave ten seconds at the end for a clear takeaway.');
  const tips = {
    Accuracy:'Check each technical term or claim against the reference before rehearsing.',
    Depth:'Include one concrete example and explain why your approach worked.',
    Structure:results.some(r=>r.question.behavioural) ? 'Use STAR. Name the situation, task, your action and the result.' : 'Lead with the answer, walk through the steps and finish with the outcome.',
    Communication:'Use short sentences and define specialist terms for the interviewer.'
  };
  return fixes.concat([...dimensions].sort((a,b)=>scores[a]-scores[b]).map(k=>tips[k])).slice(0,3);
}

export const methodTag = method => method ? `<span class="method" data-method="${method}">${icon(method === 'typed' ? 'keyboard' : 'mic')}${methodLabels[method]}</span>` : '';
// For example "3 by voice · 1 typed". Skipped questions have no method.
export function methodSummary(results) {
  const names = {voice:'by voice', typed:'typed', both:'voice + typed'};
  return Object.keys(names).map(k=>[results.filter(r=>r.method === k).length,names[k]])
    .filter(([n])=>n).map(([n,name])=>n+' '+name).join(' · ');
}

export function summarise(results) {
  const average = pick => round1(results.reduce((sum,r)=>sum+pick(r),0)/results.length);
  const sum = k => results.reduce((n,r)=>n+r.delivery[k],0);
  const scores = Object.fromEntries(dimensions.map(k=>[k, average(r=>r.scores[k])]));
  const stats = {words:sum('words'), fillers:sum('fillers'), seconds:sum('seconds'), limit:sum('limit'), pace:results.at(-1)?.delivery.pace,
    wpm:sum('speechSeconds') && sum('spokenWords') ? wpm(sum('spokenWords'),sum('speechSeconds')) : null};
  stats.confidence = confidence(stats);
  const strongest = results.filter(r=>!r.skipped && r.answer.trim()).sort((a,b)=>b.score-a.score)[0];
  return {score:average(r=>r.score), scores, strongest, ...stats, fixes:coaching(results,scores,stats)};
}

function stats(d) {
  const conf = d.confidence;
  const items = [['Words',d.words],['Filler words',d.fillers],['WPM',d.wpm ?? '–'],
    ['Time used',time(d.seconds)+' / '+time(d.limit)]];
  if (conf !== null && conf !== undefined) items.push(['Confidence', conf + '/10 · ' + confidenceLabel(conf)]);
  return `<dl class="stats">${items.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${paceNote(d) ? `<p class="muted small">Speaking pace: ${paceNote(d)}.</p>` : ''}`;
}
function dimensionsList(scores) {
  return `<dl class="stats dimensions">${dimensions.map(k=>`<div><dt>${k}</dt><dd>${scores[k]}<small> / 10</small></dd></div>`).join('')}</dl>`;
}
export const correctAnswer = r => r.ideal || r.question.modelAnswer;
const another = r => r.question.alternate;
const rewritten = r => r.mode === 'AI' && !r.referenceOnly && r.better && r.better !== correctAnswer(r);
export function verdict(r) {
  if (r.note) return r.note;
  if (r.skipped) return 'You skipped this question. Here is how to answer it.';
  if (!r.covered.length || r.scores.Accuracy < 2) return 'Your answer did not cover what the question asks. Study the correct answer below.';
  if (r.score < 7) return `Partly right. You covered ${r.covered.length} of ${r.covered.length + r.missed.length} key points. Add what you missed: ${r.missed.join(', ').toLowerCase() || 'more detail'}.`;
  return 'Good answer. Compare it with the model answer to make it even stronger.';
}
// Weak answers get free learning links for the question topic, inline so the interview is not lost.
function learnBlock(r, language = videoLanguage) {
  if (!r.skipped && r.score >= 7) return '';
  const topic = learnTopic(r.question);
  const plan = topic && learnFor(topic, language);
  if (!plan) return '';
  const a = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
  const free = (plan.courses[0] ?? plan.general[0]);
  return `<p class="learn-inline small"><strong>Learn ${esc(topic)} free:</strong> ${a(free.url, free.title + ' · ' + free.provider)}
    · ${a(plan.youtube.url, '▶ ' + plan.youtube.label)}</p>`;
}
function answerHelp(r) {
  return `<div class="correct-answer"><p class="verdict">${esc(verdict(r))}</p>
    <h3>Correct answer</h3>
    <p class="example">${esc(correctAnswer(r))}</p>
    <p class="muted small">${r.ideal ? 'AI model answer' : 'Model answer'}${/\[/.test(correctAnswer(r)) ? ' · Replace the [brackets] with your own details.' : ''}</p>
    ${another(r) ? `<details><summary>Another good answer ${icon('down')}</summary><p class="example">${esc(another(r))}</p></details>` : ''}
    ${r.question.tip ? `<p class="small"><strong>How to answer:</strong> ${esc(r.question.tip)}</p>` : ''}</div>
    ${learnBlock(r)}
    ${rewritten(r) ? `<h3>Your answer, improved</h3><p class="example">${esc(r.better)}</p>
    <p class="muted small">AI rewrite of what you said · Check the facts before practising.</p>` : ''}`;
}
// Body-language card for video answers. Not part of the answer score.
function bodyBlock(b) {
  if (!b) return '';
  return `<section class="body-card"><h3>Body language · ${b.score}/10</h3>
    <ul class="body-metrics">${b.metrics.map(m=>`<li class="${m.ok?'ok':'bad'}">${esc(m.label)}: <b>${esc(m.value)}</b></li>`).join('')}</ul>
    <ul>${b.tips.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul>
    <p class="muted small">Measured on this device from your camera${b.mode === 'face' ? ' with face tracking' : ''}. No video is saved or sent. Not included in the answer score.</p></section>`;
}
const bodyText = b => b ? '**Body language** — '+b.score+'/10 · '+b.metrics.map(m=>m.label+': '+m.value).join(' · ')+'\n'+b.tips.map(t=>'- '+t).join('\n') : '';
export function review(r) {
  if (r.question.kind) return practicalReview(r, learnBlock(r));
  return `${dimensionsList(r.scores)}${stats(r.delivery)}${bodyBlock(r.body)}
    <div class="points">${['covered','missed'].map(k=>`<div><h3>${k === 'covered' ? 'Covered' : 'Missed'}</h3>
      ${r[k].length ? '<ul>'+r[k].map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul>' : '<p>None</p>'}</div>`).join('')}</div>
    ${answerHelp(r)}
    ${r.answer ? `<details><summary>Your answer ${icon('down')}</summary><p class="verbatim">${esc(r.answer)}</p></details>` : ''}`;
}

const manner = session => (session.style && session.style !== 'Standard' ? session.style + ' interviewer' : '');
function breakdown(results) {
  return `<section><h2>Question breakdown</h2><p class="muted">Expand a question to review its feedback.</p>
    <table><thead><tr><th scope="col">Question</th><th scope="col">Time</th><th scope="col">Score</th></tr></thead>
    <tbody>${results.map((r,i)=>`<tr><th scope="row"><button data-toggle="${i}" aria-expanded="false" aria-controls="detail-${i}">
      ${icon('down')}<span>${i+1}. ${esc(r.question.q)}${r.attempts > 1 ? `<small class="attempts">Best of ${r.attempts} attempts</small>` : ''}${methodTag(r.method)}</span></button></th><td>${time(r.delivery.seconds)}</td>
      <td><b>${r.score}/10</b><small>${r.skipped ? 'Skipped' : esc(r.mode)}</small></td></tr>
      <tr class="detail" id="detail-${i}" hidden><td colspan="3">
        ${r.answer && !r.question.kind ? `<div class="print-answer"><h3>Your answer</h3><p class="verbatim">${esc(r.answer)}</p></div>` : ''}
        ${review(r)}
        ${r.question.kind === 'coding' ? `<div class="print-answer">
          ${r.answer ? `<h3>Your code</h3><pre>${esc(r.answer)}</pre>` : ''}
          <h3>Reference solution</h3><pre>${esc(solutionFor(r.question, r.language))}</pre></div>` : ''}
      </td></tr>`).join('')}</tbody></table></section>`;
}
const reportActions = weak => `<div class="actions no-print"><button class="secondary" data-action="download">${icon('download')}Download report</button>
    <button class="secondary" data-action="print">${icon('print')}Print / Save PDF</button>
    <button class="primary" data-action="${weak ? 'weak' : 'home'}">${weak ? 'Practise weak questions again' : 'New interview'} ${icon('arrow')}</button></div>`;
function practicalReport(session) {
  const {results} = session, s = practicalSummary(results), coding = results[0].question.kind === 'coding';
  return `<div class="report panel"><div><h2>Overall score</h2><div class="big-score">${s.score}<small> / 10</small></div>
      <p class="muted">${s.right} of ${results.length} ${coding ? 'solved with every test passing' : 'correct'} · ${results.filter(r=>r.skipped).length} skipped · ${time(s.seconds)} used of ${time(s.limit)}${manner(session) ? ' · ' + manner(session) : ''}</p></div>
    <section><h2>Results by topic</h2><ul class="topic-list">${s.topics.map(t=>`<li><span>${esc(t.name)}</span><progress max="10" value="${t.sum / t.total}" aria-label="${esc(t.name)} score"></progress><b>${t.right} / ${t.total}</b></li>`).join('')}</ul>
      <p>${s.weak.length ? 'Practise next: ' + esc(s.weak.join(', ')) + '.' : 'Full marks. Try a harder level or a tougher interviewer.'}</p></section>
    ${breakdown(results)}${reportActions(results.some(r=>r.score<weakThreshold))}</div>`;
}

export function report(session) {
  const {results} = session;
  if (results[0]?.question.kind) return practicalReport(session);
  const s = summarise(results);
  const weak = results.filter(r=>r.score<weakThreshold);
  return `<div class="report panel">
    <div class="report-top"><div><h2>Overall score</h2><div class="big-score">${s.score}<small> / 10</small></div>
      <p class="muted">${results.length} question${results.length === 1 ? '' : 's'} · ${results.filter(r=>r.skipped).length} skipped${manner(session) ? ' · ' + manner(session) : ''}</p>
      ${methodSummary(results) ? `<p class="muted">Answers: ${methodSummary(results)}</p>` : ''}
      ${dimensionsList(s.scores)}</div>${radar(s.scores)}</div>
    ${(o => o ? `<section><h2>Body language · ${o.score}/10</h2><p class="muted">Average of ${o.answers} video answer${o.answers === 1 ? '' : 's'}, measured on this device.</p>
      <ul>${o.tips.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul></section>` : '')(bodyOverview(results))}
    <section><h2>Delivery</h2>${stats(s)}
    ${s.wpm === null ? '<p class="muted small">Speaking pace (WPM) is measured for voice answers. Use the mic to see it.</p>' : ''}</section>
    <section class="insights"><div><h2>Top 3 things to fix</h2><ol>${s.fixes.map(f=>'<li>'+esc(f)+'</li>').join('')}</ol></div>
    <div><h2>Strongest answer</h2>${s.strongest ? `<p><b>${esc(s.strongest.question.q)}</b></p><p class="verbatim">${esc(s.strongest.answer)}</p>` : '<p>No answers submitted.</p>'}</div></section>
    ${breakdown(results)}
    ${reportActions(weak.length)}
    </div>`;
}

function deliveryText(d) {
  return `${d.words} words · ${d.fillers} fillers · ${d.wpm === null ? 'pace not measured' : d.wpm+' WPM ('+paceNote(d).toLowerCase().replace('wpm','WPM')+')'} · ${time(d.seconds)} of ${time(d.limit)}`;
}
const scoreText = scores => dimensions.map(k=>k+' '+scores[k]+'/10').join(' · ');
const quote = text => String(text).replace(/[<>]/g, ch=> ch === '<' ? '&lt;' : '&gt;').replace(/^/gm,'> ');

export function markdown(session) {
  if (session.results[0]?.question.kind) {
    const p = practicalSummary(session.results);
    return ['# ZapInterview report', [session.role,session.round,manner(session),dateLabel(session.date)].filter(Boolean).join(' · '), '## Overall score — '+p.score+'/10',
      '## Results by topic', p.topics.map(t=>`- ${t.name}: ${t.right} of ${t.total}`).join('\n'),
      ...session.results.flatMap((r,i)=>['## Question '+(i+1)+' — '+r.score+'/10 · '+(r.skipped ? 'Skipped' : r.mode), quote(r.question.q), ...practicalMarkdown(r)])].join('\n\n')+'\n';
  }
  const s = summarise(session.results);
  return ['# ZapInterview report', [session.role,session.round,dateLabel(session.date)].filter(Boolean).join(' · '),
    '## Overall score — '+s.score+'/10', scoreText(s.scores), deliveryText(s), ...(methodSummary(session.results) ? ['Answers: '+methodSummary(session.results)] : []),
    '## Top 3 things to fix', s.fixes.map((f,i)=> (i+1)+'. '+f).join('\n'),
    '## Strongest answer', s.strongest ? quote(s.strongest.question.q+'\n'+s.strongest.answer) : 'No answers submitted.',
    ...session.results.flatMap((r,i)=>['## Question '+(i+1)+' — '+r.score+'/10 · '+(r.skipped?'Skipped':r.mode)
      +(r.method ? ' · '+methodLabels[r.method] : '')
      +(r.attempts > 1 ? ' · Best of '+r.attempts+' attempts' : ''),
      quote(r.question.q),scoreText(r.scores),deliveryText(r.delivery),...(r.body ? [bodyText(r.body)] : []),'### Your answer',quote(r.answer||'Skipped'),
      '**Covered** — '+(r.covered.join(', ')||'None'),'**Missed** — '+(r.missed.join(', ')||'None'),
      verdict(r),'### Correct answer',quote(correctAnswer(r)),
      ...(another(r) ? ['### Another good answer',quote(another(r))] : []),
      ...(rewritten(r) ? ['### Your answer, improved',quote(r.better)] : [])])].join('\n\n')+'\n';
}

export function download(session) {
  downloadMarkdown(markdown(session),'ZapInterview-'+new Date(session.date).toISOString().slice(0,10));
}
