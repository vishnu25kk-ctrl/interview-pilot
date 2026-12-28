import {icon, escapeHTML as esc, dateLabel} from './ui.js';
import {trend} from './charts.js';
import {loadProgress} from './storage.js';
import {readResume} from './resume.js';
import {localProfile, levelFor, packFor, packs} from './roles.js';
import {detectProfile} from './ai.js';
import {selectQuestions} from '../data/questions.js';

const levels = ['Fresher','2–5 yrs','5+ yrs'];
const rounds = {Technical:'Technical / role-specific', HR:'Behavioural / HR', Mixed:'Mixed', 'Resume deep-dive':'Resume deep-dive'};

function segments(label,name,values,selected) {
  return `<fieldset><legend>${label}</legend><div class="segments">
    ${values.map(value => `<label><input type="radio" name="${name}" value="${value}" ${value === selected ? 'checked' : ''}>
    <span>${rounds[value] ?? value}</span></label>`).join('')}</div></fieldset>`;
}

export const MAX_QUESTIONS = 200;
export const clampCount = n => Math.min(MAX_QUESTIONS, Math.max(1, Math.round(Number(n)) || 8));

export function setup({level,count,round}) {
  return `<form id="setup" class="panel" autocomplete="off">
    <div class="intake">
      <div>
        <label id="dropzone" for="resume-file">
          <input class="sr-only" type="file" id="resume-file" accept=".pdf,.docx,.txt,.md" aria-describedby="upload-note">
          ${icon('upload')}
          <strong><span id="file-status">Drop your resume here or</span> <span class="link" id="browse">browse files</span></strong>
          <span class="small muted">PDF, DOCX, TXT or MD</span>
        </label>
        <div class="intake-links">
          <button type="button" class="link" id="paste" aria-expanded="false" aria-controls="resume-box">${icon('file')}Paste resume text</button>
          <button type="button" class="link" id="sample">Try a sample</button>
        </div>
        <div id="resume-box" hidden>
      <label for="resume">Resume text</label>
      <textarea id="resume" name="resume" rows="5" spellcheck="false" placeholder="Paste your skills, projects and experience here…"></textarea>
        </div>
      </div>
      <div class="job-box">
        <label for="job">Job description or target job title <span class="tag">Optional</span></label>
        <textarea id="job" name="job" rows="3" spellcheck="false" placeholder="e.g. Product Designer, or paste the job description"></textarea>
      </div>
    </div>
    <p id="upload-note" class="small muted">${icon('lock')}<span></span></p>
    <p id="file-error" role="alert"></p>
    <div id="preview" hidden>
      <div><label for="title">Target role</label>
        <input type="text" name="title" id="title" maxlength="80" placeholder="Type a role" spellcheck="false"></div>
      <div id="summary" aria-live="polite"></div>
    </div>
    <div id="analysis" role="status"><span></span><button id="local" type="button" class="link" hidden>Use local preview</button></div>
    <div class="selectors">
      <div><label for="role">Role pack</label>
        <select id="role" name="role">
          <option value="auto">Detected from resume</option>
          ${Object.entries(packs).map(([id,p])=>`<option value="${id}">${esc(p.label)}</option>`).join('')}
          <option value="other">Other (type a role)</option>
        </select>
      </div>
      ${segments('Experience level','experience',levels,levels[level-1])}
      <fieldset><legend><label for="count">Questions</label> <small class="muted">type any number, 1–${MAX_QUESTIONS}</small></legend>
        <div class="count-row"><input type="number" id="count" name="count" min="1" max="${MAX_QUESTIONS}" step="1" required inputmode="numeric" value="${count}">
        ${[5,8,12,50,100].map(n=>`<button type="button" class="chip" data-count="${n}">${n}</button>`).join('')}</div>
        <p id="count-note" class="muted small" hidden></p></fieldset>
    </div>
    ${segments('Round type','round',Object.keys(rounds),round)}
    <div class="form-footer">
      <div class="meta">${icon('clock')}<span id="duration"></span><span class="dot"></span>${icon('mic')}Voice or text</div>
      <button class="primary start">Start interview ${icon('arrow')}</button>
    </div>
  </form>${progress(false)}`;
}

// Keep the resume and inferred profile scoped to this instance of the setup form.
export function bindSetup(form, options, start) {
  const find = selector=>form.querySelector(selector);
  const {role,experience,count,round,resume,job} = form.elements;
  const title = find('#title'), file = find('#resume-file'), zone = find('#dropzone');
  const status = find('#analysis span'), local = find('#local'), error = find('#file-error');
  let profile, config, questions, request, upload, editedTitle = false, editedLevel = false;
  let failure, analysing, sampleJob = false;
  const initialLevel = experience.value;
  const hasText = ()=>Boolean(resume.value.trim() || job.value.trim());

  function refresh() {
    const manual = packs[role.value];
    const chosen = title.value.trim();
    const pack = manual ? role.value : packFor(chosen);
    const level = levels.indexOf(experience.value)+1;
    config = {role:pack, title:chosen || 'General interview', level, experience:experience.value,
      count:clampCount(count.value),round:round.value};
    questions = selectQuestions(config, profile);
    form.querySelectorAll('[data-count]').forEach(chip=>chip.setAttribute('aria-pressed', String(Number(chip.dataset.count) === config.count)));
    const note = find('#count-note');
    note.hidden = questions.length >= config.count || Boolean(options.key);
    note.textContent = `Without an AI key there are ${questions.length} built-in questions for this role and round, so you will get ${questions.length}. Add a Gemini key in Settings to get all ${config.count}.`;
    const minutes = Math.ceil(questions.reduce((total,q)=>total+q.timeSec,0)/60);
    find('#duration').textContent = 'About ' + minutes + ' min';
    find('#preview').hidden = !hasText() && role.value !== 'other' && !editedTitle;
    title.required = !find('#preview').hidden && (role.value === 'other' || editedTitle);
    title.setCustomValidity(title.required && !chosen ? 'Please enter a target role.' : '');
  }

  function preview(next) {
    profile = next;
    if (!editedTitle) title.value = packs[role.value]?.label || (role.value === 'auto' ? profile.targetRole : '');
    if (!editedLevel) experience.value = levels[profile.level-1] || initialLevel;
    const years = profile.years;
    const tenure = years === null ? (profile.level ? levels[profile.level-1] : 'Not specified') :
      years + (years === 1 ? ' year' : ' years');
    const summary = find('#summary');
    summary.hidden = !resume.value.trim();
    summary.innerHTML = `<p><b>Experience</b> ${esc(tenure)}</p>
      <p><b>Top skills</b> ${esc(profile.skills.slice(0,5).join(' · ') || 'None detected')}</p>`;
    refresh();
  }

  function resetAnalysis() {
    request?.abort();
    request = analysing = failure = null;
    local.hidden = true;
    status.textContent = '';
    preview(localProfile(resume.value,job.value));
  }

  function analyse() {
    if (!options.key || !resume.value.trim() || analysing) return analysing;
    const {signal} = request = new AbortController();
    status.textContent = 'Checking your target role with AI… ';
    local.hidden = false;
    analysing = detectProfile(resume.value.trim(),job.value.trim(),{...options,signal}).then(data=>{
      if (signal.aborted) return;
      preview({...profile,...data,level:levelFor(profile.years,data.seniority) || profile.level});
      status.textContent = '';
    }).catch(err=>{
      if (signal.aborted) return;
      failure = err;
      status.textContent = err.message + ' Using local detection and offline practice.';
    }).finally(()=>{ if (!signal.aborted) local.hidden = true; });
    return analysing;
  }

  function pasteBox(open) {
    find('#resume-box').hidden = !open;
    find('#paste').setAttribute('aria-expanded',String(open));
    if (open) resume.focus();
  }

  function fileStatus(message = '') {
    find('#file-status').textContent = message || 'Drop your resume here or';
    find('#browse').textContent = message ? 'Choose another' : 'browse files';
  }

  function clearSampleJob() {
    if (sampleJob) job.value = '';
    sampleJob = false;
  }

  async function uploadResume(selected) {
    if (!selected) return;
    const current = upload = selected;
    request?.abort();
    fileStatus('Reading file…');
    error.textContent = '';
    find('.start').disabled = true;
    try {
      const text = await readResume(selected);
      if (upload !== current || !form.isConnected) return;
      clearSampleJob();
      resume.value = text;
      editedTitle = false;
      fileStatus('Resume loaded.');
      pasteBox(false);
      resetAnalysis();
      analyse();
    } catch (err) {
      if (upload !== current || !form.isConnected) return;
      resume.value = '';
      fileStatus();
      error.textContent = err.message;
      resetAnalysis();
      pasteBox(true);
    } finally {
      if (upload === current) {
        upload = null;
        find('.start').disabled = false;
      }
    }
  }

  function updateOptions(next) {
    find('#upload-note span').textContent = next.key
      ? 'Your resume stays in this browser except when sent to ' + (next.provider==='gemini' ? 'Gemini' : 'OpenAI') + ' for AI analysis and questions. Remove personal details before uploading. Resume text is never saved in history.'
      : 'Your resume stays in this browser unless you enable an AI provider in Settings. Resume text is never saved in history.';
    if (profile && next.key === options.key && next.provider === options.provider) return;
    options = next;
    resetAnalysis();
    analyse();
  }

  find('#paste').onclick = ()=>pasteBox(find('#resume-box').hidden);
  find('#sample').onclick = ()=>{
    upload = null;
    find('.start').disabled = false;
    error.textContent = '';
    editedTitle = editedLevel = false;
    role.value = 'auto';
    resume.value = 'Primary school teacher with 4 years of experience in lesson planning and classroom management.\nCreated a reading club for reluctant readers.\nLed a family literacy workshop.';
    job.value = 'Primary School Teacher';
    sampleJob = true;
    fileStatus('Sample loaded.');
    resetAnalysis();
    analyse();
  };
  file.onchange = ()=>{
    uploadResume(file.files[0]);
    file.value = '';
  };
  zone.ondragover = event=>{ event.preventDefault(); zone.classList.add('dragging'); };
  zone.ondragleave = ()=>zone.classList.remove('dragging');
  zone.ondrop = event=>{
    event.preventDefault();
    zone.classList.remove('dragging');
    uploadResume(event.dataTransfer.files[0]);
  };
  local.onclick = ()=>{
    request.abort();
    local.hidden = true;
    status.textContent = 'Using local detection.';
  };
  form.oninput = event=>{
    const input = event.target;
    if (input === resume || input === job) {
      if (input === job) sampleJob = false;
      if (input === resume) {
        clearSampleJob();
        upload = null;
        find('.start').disabled = false;
        error.textContent = '';
        fileStatus(resume.value.trim() ? 'Text added.' : '');
      }
      resetAnalysis();
    } else if (input === title) {
      editedTitle = true;
      if (packs[role.value]) role.value = 'other';
      refresh();
    }
  };
  form.addEventListener('click', event=>{
    const chip = event.target.closest('[data-count]');
    if (!chip) return;
    count.value = chip.dataset.count;
    refresh();
  });
  count.addEventListener('input', ()=>{ if (count.value && count.checkValidity()) refresh(); });
  form.onchange = event=>{
    const input = event.target;
    if (input === resume || input === job) {
      analyse();
      return;
    }
    if (input === role) {
      editedTitle = false;
      preview(profile);
      if (role.value === 'other') title.focus();
    }
    if (input.name === 'experience') editedLevel = true;
    if (input.type === 'radio') refresh();
    if (input === count) { count.value = clampCount(count.value); refresh(); }
  };
  form.onsubmit = async event=>{
    event.preventDefault();
    if (upload) return;
    const pending = analyse();
    await pending;
    if (!form.isConnected || pending !== analysing || upload || !form.reportValidity()) return;
    start(config,questions,resume.value.trim(),job.value.trim(),failure);
  };
  updateOptions(options);
  return {updateOptions,dispose:()=>request?.abort()};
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
