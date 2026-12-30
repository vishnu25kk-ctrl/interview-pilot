// The Coding and Aptitude rounds: question screens, feedback and report.
import {snake, solutionFor, starter} from '../data/coding.js';
import {runTests, warmUp} from './runner.js';
import {escapeHTML as esc, icon, time} from './ui.js';
import {round1} from './scoring.js';

const languageNames = {javascript:'JavaScript', python:'Python', sql:'SQL'};
let preferred = 'javascript';
const value = v => v === undefined ? 'nothing' : JSON.stringify(v);
const call = (q, args, language) => q.params.map((p, i) => `${language === 'python' ? snake(p) : p} = ${value(args[i])}`).join(', ');

export function practicalPanel(q, tag, finish = '') {
  const head = `<div class="row question-meta"><span>${esc(q.category)}${q.topic ? ' · ' + esc(q.topic) : ''}${q.repeat ? ' · Practice again' : ''} ${tag}</span>
      <span class="timer" role="timer">${icon('clock')}<span id="remaining">${time(q.timeSec)}</span></span></div>
    <progress max="${q.timeSec}" value="${q.timeSec}" aria-label="Time remaining"></progress>`;
  const foot = extra => `<p class="small notice-line" id="mic-notice" role="status"></p>
    ${finish}
    <div class="actions practical-actions"><button class="secondary" data-action="skip">Skip</button>${extra}
      <button class="primary" data-action="submit">Submit ${q.kind === 'coding' ? 'code' : 'answer'} ${icon('arrow')}</button></div>`;
  if (q.kind === 'aptitude') return `<section class="panel interview-panel">${head}
    <fieldset class="choice-list"><legend class="prompt" id="prompt">${esc(q.q)}</legend>
      ${q.options.map((o, i) => `<label><input type="radio" name="choice" value="${i}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></label>`).join('')}</fieldset>${foot('')}</section>`;
  const isSql = q.language === 'sql';
  return `<section class="panel interview-panel coding-panel">${head}
    <div class="coding-grid"><div class="brief"><h2 id="prompt" class="prompt">${esc(q.q)}</h2><p>${esc(q.statement)}</p>
      ${isSql ? `<h3>Tables</h3><pre>${esc(q.tables)}</pre><p class="small muted">Your query runs on SQLite. The column names you choose do not matter, but their order does.</p>`
        : `<h3>Examples</h3>${q.tests.slice(0, q.visible).map(([args, want]) => `<pre>${esc(call(q, args))}\nreturns ${esc(value(want))}</pre>`).join('')}`}
      <p class="small muted">Submitting also runs hidden tests.</p></div>
    <div class="workspace"><div class="row"><label for="code">Your code</label>
      ${isSql ? '<span class="muted small">SQL</span>' : `<select id="code-language" aria-label="Programming language">
        ${['javascript', 'python'].map(l => `<option value="${l}" ${l === preferred ? 'selected' : ''}>${languageNames[l]}</option>`).join('')}</select>`}</div>
      <div class="editor"><pre class="gutter" id="gutter" aria-hidden="true"></pre>
        <textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-describedby="editor-help"></textarea></div>
      <p class="small muted" id="editor-help">Tab indents. Press Esc, then Tab, to leave the editor.</p>
      <div id="run-output" role="status"></div></div></div>${foot('<button class="secondary" data-action="run-code">Run tests</button>')}</section>`;
}

export function mountEditor(turn) {
  const q = turn.question, box = document.querySelector('#code'), gutter = document.querySelector('#gutter'), pick = document.querySelector('#code-language');
  if (!box) return;
  const drafts = turn.drafts = {};
  turn.language = pick ? preferred : 'sql';
  let leaving = false;
  const lines = () => {
    gutter.textContent = box.value.split('\n').map((_, i) => i + 1).join('\n');
    gutter.scrollTop = box.scrollTop;
  };
  const load = () => {
    box.value = drafts[turn.language] ?? starter(q, turn.language);
    lines();
    if (turn.language !== 'javascript') {
      const language = turn.language, note = document.querySelector('#run-output');
      let loaded = false;
      // Say so only when the download takes a moment.
      const timer = setTimeout(() => { if (!loaded && note.isConnected && turn.language === language) note.textContent = `Getting ${languageNames[language]} ready…`; }, 400);
      warmUp(language).then(() => `${languageNames[language]} is ready.`, error => error.message).then(text => {
        loaded = true;
        clearTimeout(timer);
        if (note.isConnected && turn.language === language && /ready…$/.test(note.textContent)) note.textContent = text;
      });
    }
  };
  const insert = text => { box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end'); lines(); };
  box.oninput = lines;
  box.onscroll = () => { gutter.scrollTop = box.scrollTop; };
  box.onkeydown = event => {
    if (event.key === 'Escape') { leaving = true; return; }
    if (event.key === 'Tab' && !leaving && !event.shiftKey) { event.preventDefault(); insert(turn.language === 'python' ? '    ' : '  '); }
    else if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      const line = box.value.slice(0, box.selectionStart).split('\n').at(-1);
      insert('\n' + line.match(/^\s*/)[0] + (/[{(\[:]\s*$/.test(line) ? (turn.language === 'python' ? '    ' : '  ') : ''));
    }
    if (event.key !== 'Shift') leaving = false;
  };
  if (pick) pick.onchange = () => { drafts[turn.language] = box.value; preferred = turn.language = pick.value; document.querySelector('#run-output').replaceChildren(); load(); };
  load();
}

const rows = r => !r || !r.values.length ? '<p class="small">No rows</p>' : `<div class="mini-table"><table><thead><tr>${r.columns.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
  <tbody>${r.values.slice(0, 10).map(v => `<tr>${v.map(x => `<td>${x === null ? 'NULL' : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>${r.values.length > 10 ? `<p class="small">and ${r.values.length - 10} more rows</p>` : ''}</div>`;
export function outcomeHTML(q, run, language) {
  if (!run) return '';
  return `<p class="run-summary"><b class="${run.passed === run.total ? 'pass' : 'fail'}">${run.passed} of ${run.total} test${run.total === 1 ? '' : 's'} passed</b></p>
    ${run.error ? `<pre class="fail">${esc(run.error)}</pre>` : `<ol class="test-list">${run.results.map((r, i) => `<li><b class="${r.pass ? 'pass' : 'fail'}">${r.pass ? 'Passed' : 'Failed'}</b>
      ${q.language === 'sql' ? (r.pass ? ` · data set ${i + 1}` : ` · data set ${i + 1}${r.error ? `<pre>${esc(r.error)}</pre>` : `<div class="compare"><div><span class="small">Your result</span>${rows(r.got)}</div><div><span class="small">Expected</span>${rows(r.want)}</div></div>`}`)
        : `<pre>${esc(call(q, r.args, language))}\nexpected ${esc(value(r.want))}${r.pass ? '' : `\n${r.error ? esc(r.error) : 'got ' + esc(value(r.got))}`}</pre>`}</li>`).join('')}</ol>`}
    ${run.logs?.length ? `<p class="small muted">Printed output</p><pre>${esc(run.logs.join('\n'))}</pre>` : ''}`;
}
export async function runExamples(turn) {
  const output = document.querySelector('#run-output'), code = document.querySelector('#code').value;
  output.textContent = 'Running…';
  document.querySelector('#mic-notice').textContent = '';
  try {
    const run = await runTests(turn.question, code, turn.language, false);
    if (output.isConnected) output.innerHTML = outcomeHTML(turn.question, run, turn.language);
  } catch (error) { output.textContent = error.message; }
}

// Returns {notice} when there is nothing to submit yet, otherwise the parts of a result.
export async function mark(turn, skip, expired) {
  const q = turn.question, blank = {answer:'', skipped:true, score:0, mode:'Skipped'};
  if (skip) return blank;
  if (q.kind === 'aptitude') {
    const chosen = document.querySelector('[name=choice]:checked');
    if (!chosen) return expired ? blank : {notice:'Choose an answer, or choose Skip.'};
    const choice = Number(chosen.value);
    return {answer:q.options[choice], choice, skipped:false, score:choice === q.answer ? 10 : 0, mode:choice === q.answer ? 'Right' : 'Wrong'};
  }
  const code = document.querySelector('#code').value, language = turn.language;
  if (!code.trim() || code.trim() === starter(q, language).trim()) return expired ? blank : {notice:'Write your solution first, or choose Skip.'};
  let run;
  try { run = await runTests(q, code, language); }
  catch (error) {
    if (!expired) return {notice:error.message};
    run = {error:error.message + ' Your code could not be checked.', results:[], logs:[], passed:0, total:(q.tests ?? q.data).length};
  }
  return {answer:code, language, run, skipped:false, score:round1(10 * run.passed / run.total), mode:`${run.passed}/${run.total} tests`};
}

function verdict(r) {
  const q = r.question;
  if (r.skipped) return r.expired ? 'Time ran out before you answered. Here is how to solve it.' : 'You skipped this question. Here is how to solve it.';
  if (q.kind === 'aptitude') return r.score ? 'Correct.' : `Not quite. You chose ${r.answer}.`;
  return r.run.passed === r.run.total ? 'Your code passed every test. Compare it with the reference solution.'
    : r.run.passed ? 'Your code works for some cases. Look at the first failed test and trace it by hand.' : 'Your code did not pass a test yet. Start with the first example below.';
}
export function practicalReview(r, learn = '') {
  const q = r.question;
  if (q.kind === 'aptitude') return `<div class="correct-answer first"><p class="verdict">${esc(verdict(r))}</p>
    <ol class="answered-options">${q.options.map((o, i) => `<li class="${i === q.answer ? 'pass' : i === r.choice ? 'fail' : ''}"><b>${'ABCD'[i]}</b> ${esc(o)}${i === q.answer ? ' · Correct answer' : i === r.choice ? ' · Your answer' : ''}</li>`).join('')}</ol>
    <h3>How to solve it</h3><p class="example">${esc(q.modelAnswer)}</p></div>${learn}`;
  return `<div class="correct-answer first"><p class="verdict">${esc(verdict(r))}</p>${outcomeHTML(q, r.run, r.language)}
    <h3>Approach</h3><p class="example">${esc(q.modelAnswer)}</p>
    <details><summary>Reference solution ${icon('down')}</summary><pre class="code">${esc(solutionFor(q, r.language))}</pre></details>
    ${r.answer ? `<details><summary>Your code ${icon('down')}</summary><pre class="code">${esc(r.answer)}</pre></details>` : ''}</div>${learn}`;
}

export function practicalSummary(results) {
  const topics = new Map();
  for (const r of results) {
    const key = r.question.topic ?? r.question.category, t = topics.get(key) ?? {name:key, right:0, total:0, sum:0};
    t.total++; t.sum += r.score; if (r.score === 10) t.right++;
    topics.set(key, t);
  }
  const list = [...topics.values()].sort((a, b) => a.sum / a.total - b.sum / b.total);
  return {score:round1(results.reduce((n, r) => n + r.score, 0) / results.length), right:results.filter(r => r.score === 10).length,
    seconds:results.reduce((n, r) => n + r.delivery.seconds, 0), limit:results.reduce((n, r) => n + r.delivery.limit, 0), topics:list,
    weak:list.filter(t => t.right < t.total).slice(0, 3).map(t => t.name)};
}
export const practicalMarkdown = r => r.question.kind === 'aptitude'
  ? [r.question.options.map((o, i) => `${'ABCD'[i]}. ${o}`).join('\n\n'), '**Your answer:** ' + (r.answer || 'Skipped'), '**Correct answer:** ' + r.question.modelAnswer]
  : [r.question.statement, '### Your code', r.answer ? '```\n' + r.answer.replaceAll('```', "'''") + '\n```' : 'Skipped', '### Approach', r.question.modelAnswer,
    '### Reference solution', '```\n' + solutionFor(r.question, r.language) + '\n```'];
