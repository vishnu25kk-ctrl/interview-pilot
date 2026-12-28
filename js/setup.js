import {icon, escapeHTML as esc, dateLabel} from './ui.js';
import {trend} from './charts.js';
import {loadProgress} from './storage.js';

export const roles = {
  bi:['Power BI Developer', 'DAX, data modelling, reports'],
  sql:['SQL / Data Analyst', 'SQL, data analysis, insights'],
  de:['Data Engineer', 'ETL, pipelines, warehousing'],
  hr:['Behavioural / HR', 'Communication, teamwork']
};
export const levels = ['Fresher','2–5 yrs','5+ yrs'];

function segments(label,name,values,selected) {
  return `<fieldset><legend>${label}</legend><div class="segments">
    ${values.map(value => `<label><input type="radio" name="${name}" value="${value}" ${value === selected ? 'checked' : ''}>
    <span>${value}</span></label>`).join('')}</div></fieldset>`;
}

export function setup(config) {
  const {role,level,count,round} = config;
  return `<form id="setup" class="panel">
    <fieldset><legend>Target role</legend>
      <div class="roles">${Object.entries(roles).map(([id,[name,help]])=>`
      <label class="role"><input type="radio" name="role" value="${id}" ${role===id?'checked':''}>
        ${icon(id)}<b>${name}</b><span>${help}</span></label>`).join('')}</div>
    </fieldset>
    <div class="selectors">
      ${segments('Experience level','experience',levels,levels[level-1])}
      ${segments('Questions','count',[5,8,12],count)}
      ${segments('Round type','round',['Technical','HR','Mixed'],round)}
    </div>
    <p id="round-info" class="muted small" hidden></p>
    <details id="tailor">
      <summary>${icon('file')}Tailor to your resume <span class="tag">Optional</span>${icon('down')}</summary>
      <div class="tailor-content">
        <p class="muted small" id="tailor-info"></p>
        <div class="two"><div><label for="resume">Resume text</label>
        <textarea id="resume" name="resume" rows="5" maxlength="12000" placeholder="Paste relevant skills and project experience…"></textarea></div>
        <div><label for="job">Job description</label>
        <textarea id="job" name="job" rows="5" maxlength="12000" placeholder="Paste responsibilities and requirements…"></textarea></div></div>
        <button type="button" data-action="sample" class="link">Use a sample resume and job</button>
      </div>
    </details>
    <div class="form-footer">
      <div class="meta">${icon('clock')}<span id="duration"></span><span class="dot"></span>${icon('mic')}Voice or text</div>
      <button class="primary start">Start interview ${icon('arrow')}</button>
    </div>
  </form>${progress(false)}`;
}

export function progress(full = true) {
  const {history,queue} = loadProgress();
  const due = queue.filter(item=>item.due <= Date.now()).length;
  if (!history.length && !queue.length) return full ? `<div class="panel empty">${icon('history')}<h2>No interviews yet</h2>
    <p>Finish a session to see your scores and review questions here.</p>
    <button class="primary" data-action="home">Set up an interview ${icon('arrow')}</button></div>` : '';
  return `<section class="panel progress">
    <div class="progress-row"><div><h2>Your progress</h2><p class="muted">Last ${Math.min(12,history.length)} session${history.length===1?'':'s'} · Latest score ${history[0]?.score ?? '—'}/10</p></div>
    ${trend(history)}
    ${full ? '' : '<button data-action="history" class="link">View history '+icon('arrow')+'</button>'}</div>
    ${queue.length ? `<div class="review-row"><div><h3>${queue.length} question${queue.length===1?'':'s'} in review</h3>
    <p class="muted">${due ? due+' due today' : 'Next review on '+dateLabel(queue[0].due)} · Scores below 7 return for spaced practice.</p></div>
    <button class="secondary" data-action="due">${due ? 'Practise due questions' : 'Practise early'}</button></div>` : ''}
    ${full ? `<section><h2>Past sessions</h2>
    ${history.map(s=>`<details class="past"><summary><span>${esc(s.role)}<small>${dateLabel(s.date)} · ${esc(s.round)} · ${s.count} questions</small></span>
      <strong>${s.score}/10</strong>${icon('down')}</summary>
      <ol>${s.breakdown.map(row=>`<li>${esc(row.category)} — ${row.skipped ? 'Skipped' : row.score+'/10'}</li>`).join('')}</ol></details>`).join('')}
    <div class="row"><span class="small muted">Saved on this browser only. Answer text is excluded.</span>
    <button class="link" data-action="clear">Clear history</button></div></section>` : ''}
  </section>`;
}
