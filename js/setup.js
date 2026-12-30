import {icon, escapeHTML as esc, dateLabel, downloadMarkdown} from './ui.js';
import {trend} from './charts.js';
import {compare, measures, rolesIn} from './history.js';
import {loadProgress, practiceLine} from './storage.js';
import {readResume} from './resume.js';
import {localProfile, levelFor, packFor, packs} from './roles.js';
import {jobMatch} from './match.js';
import {detectProfile, noRetry, tailor, topUp} from './ai.js';
import {pitch, improvePitch, interviewerQuestions, studySheet, studyMarkdown} from './prep.js';
import {selectQuestions, uniqueCount} from '../data/questions.js';
import {aptitudeFocus} from '../data/aptitude.js';
import {codingFocus} from '../data/coding.js';
import {isPractical, paced, practicalQuestions, styles, styleOf} from './rounds.js';

const levels = ['Fresher','2–5 yrs','5+ yrs'];
const rounds = {Technical:'Technical / role-specific', HR:'Behavioural / HR', Mixed:'Mixed', 'Resume deep-dive':'Resume deep-dive', Coding:'Coding', Aptitude:'Aptitude'};
const usualCount = round => round === 'Coding' ? 3 : round === 'Aptitude' ? 20 : 8;
const feedbackModes = {each:'After each answer', end:'At the end, like a real interview'};

function segments(label,name,values,selected) {
  return `<fieldset><legend>${label}</legend><div class="segments" style="--n:${values.length}">
    ${values.map(value => `<label><input type="radio" name="${name}" value="${value}" ${value === selected ? 'checked' : ''}>
    <span>${rounds[value] ?? feedbackModes[value] ?? value}</span></label>`).join('')}</div></fieldset>`;
}

export const MAX_QUESTIONS = 1000;
export const clampCount = n => Math.min(MAX_QUESTIONS, Math.max(1, Math.round(Number(n)) || 8));

export const duration = minutes => minutes < 60 ? minutes + ' min'
  : Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + minutes % 60 + ' min' : '');

export function setup({level,count,round,feedback='each',style='Standard',adaptive=true,video=false,canVideo=true}) {
  return `<form id="setup" class="panel" autocomplete="off">
    <div class="mode-tabs" role="tablist" aria-label="Input mode">
      <button type="button" class="mode-tab" role="tab" aria-selected="true" aria-controls="mode-resume" data-mode="resume">${icon('file')}Resume</button>
      <button type="button" class="mode-tab" role="tab" aria-selected="false" aria-controls="mode-url" data-mode="url">${icon('building')}Job description</button>
      <button type="button" class="mode-tab" role="tab" aria-selected="false" aria-controls="mode-manual" data-mode="manual">${icon('zap')}Quick practice</button>
    </div>
    <div id="mode-resume" class="mode-content active">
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
        <textarea id="job" name="job" rows="3" spellcheck="false" placeholder="e.g. Product Designer, or paste a full job description from Indeed, LinkedIn, Naukri…"></textarea>
      </div>
    </div>
    </div>
    <div id="mode-url" class="mode-content">
      <div class="url-paste-help">
        <p>Copy the text of a job posting and paste it below. Your questions will focus on that role.</p>
      </div>
      <div style="margin-top:16px">
        <label for="url-job-text">Paste job posting content</label>
        <textarea id="url-job-text" rows="8" spellcheck="false" placeholder="Paste the full job description here…&#10;&#10;Copy from: Indeed, LinkedIn, Naukri, Glassdoor, company career pages, or any job site."></textarea>
      </div>
      <div style="margin-top:12px">
        <label for="url-resume-text">Your resume <span class="tag">Optional</span></label>
        <textarea id="url-resume-text" rows="4" spellcheck="false" placeholder="Paste your resume to get personalised questions matching your experience to the job requirements."></textarea>
      </div>
    </div>
    <div id="mode-manual" class="mode-content">
      <p class="muted" style="margin-bottom:14px">Jump straight into practice. Choose a role and customise your session below — no resume needed.</p>
    </div>
    <div class="company-row">
      <label for="company">${icon('building')}Target company <span class="tag">Optional</span></label>
      <input type="text" id="company" name="company" maxlength="80" placeholder="e.g. Google, TCS, Infosys, Amazon" spellcheck="false" list="company-list">
      <datalist id="company-list">${['Google','Amazon','Microsoft','Apple','Meta','TCS','Infosys','Wipro','HCL','Accenture','Deloitte','IBM','Cognizant','Capgemini','Oracle','SAP','Salesforce','Adobe','Netflix','Uber','Flipkart','Zoho','Freshworks','Swiggy','PhonePe'].map(c=>`<option value="${c}">`).join('')}</datalist>
    </div>
    <p id="upload-note" class="small muted">${icon('lock')}<span></span></p>
    <p id="file-error" role="alert"></p>
    <div id="preview" hidden>
      <div><label for="title">Target role</label>
        <input type="text" name="title" id="title" maxlength="80" placeholder="Type a role" spellcheck="false"></div>
      <div id="summary" aria-live="polite"></div>
      <section id="job-match" aria-live="polite" hidden></section>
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
        <div class="count-row">
          <div class="stepper">
            <button type="button" class="step" data-step="-1" aria-label="One question fewer">−</button>
            <span class="step-field"><input type="number" id="count" name="count" min="1" max="${MAX_QUESTIONS}" step="1" required inputmode="numeric" value="${count}" aria-describedby="count-unit"><small id="count-unit">questions</small></span>
            <button type="button" class="step" data-step="1" aria-label="One more question">+</button>
          </div>
          <div class="count-chips" role="group" aria-label="Quick picks">
          ${[5,8,12,50,100,500].map(n=>`<button type="button" class="chip" data-count="${n}">${n}</button>`).join('')}</div></div>
        <p id="count-note" class="muted small" hidden></p></fieldset>
    </div>
    <div class="choices"><div class="wide">${segments('Round type','round',Object.keys(rounds),round)}
      <div class="round-focus" data-for="Coding" hidden><p class="muted small">Write JavaScript, Python or SQL and run it against real tests. No microphone needed.</p>${segments('Coding topic','codingFocus',codingFocus,'Algorithms')}</div>
      <div class="round-focus" data-for="Aptitude" hidden><p class="muted small">Timed multiple-choice questions, like a campus placement test. No microphone needed.</p>${segments('Aptitude topic','aptitudeFocus',aptitudeFocus,'All')}</div></div>
    <div>${segments('Interviewer style','style',Object.keys(styles),style)}<p class="muted small" id="style-note"></p></div>
    <div>${segments('Feedback','feedback',Object.keys(feedbackModes),feedback)}
      <label class="check-row"><input type="checkbox" name="adaptive" id="adaptive" ${adaptive ? 'checked' : ''}> Make questions harder or easier as I answer</label></div></div>
    <div class="form-footer">
      <div class="meta">${icon('clock')}<span id="duration"></span><span class="dot"></span><span id="answer-by"></span>
        <label class="video-opt"><input type="checkbox" id="video-mode" ${video?'checked':''} ${canVideo?'':'disabled'}> Camera on, with body-language feedback</label></div>
      <div class="actions"><button type="button" id="prep" class="secondary" aria-expanded="false" aria-controls="kit" disabled>Prep kit</button>
      <button class="primary start">Start interview ${icon('arrow')}</button></div>
    </div>
  </form>
  <section class="panel" id="kit" aria-labelledby="kit-title" hidden></section>${progress(false)}`;
}

function renderSheet(container, title, questions) {
  const sheet = studySheet(questions);
  container.innerHTML = `<div class="row"><h3>Study sheet · ${sheet.length} questions</h3>
    <div class="actions no-print"><button class="secondary" id="save-sheet">${icon('download')}Download</button>
    <button class="secondary" data-action="print">${icon('print')}Print</button></div></div>
    ${sheet.map((item,i)=>`<article><h3>${i+1}. ${esc(item.q)}</h3>
      <p><b>Correct answer</b> ${esc(item.modelAnswer)}</p>
      ${item.alternate ? `<p><b>Another good answer</b> ${esc(item.alternate)}</p>` : ''}
      <p class="muted"><b>How to answer</b> ${esc(item.tip)}</p></article>`).join('')}`;
  container.querySelector('#save-sheet').onclick = ()=>downloadMarkdown(studyMarkdown(title,sheet),'ZapInterview-study-sheet');
}

// Keep the resume and inferred profile scoped to this instance of the setup form.
export function bindSetup(form, options, start, draft) {
  const find = selector=>form.querySelector(selector);
  const {role,experience,count,round,resume,job,company} = form.elements;
  const title = find('#title'), file = find('#resume-file'), zone = find('#dropzone');
  const status = find('#analysis span'), local = find('#local'), error = find('#file-error');
  const prep = find('#prep'), kit = form.nextElementSibling;
  let profile, config, questions, request, upload, editedTitle = false, editedLevel = false, editedCount = false, editedFocus = false;
  let failure, analysing, plan, sampleJob = false, mode = 'resume', stash;
  const initialLevel = experience.value;
  const hasText = ()=>Boolean(resume.value.trim() || job.value.trim());

  function closeKit() {
    kit.hidden = true;
    prep.setAttribute('aria-expanded','false');
  }

  function resetKit() {
    plan?.controller.abort();
    plan = null;
    kit.replaceChildren();
    closeKit();
  }

  function prepareKit() {
    const controller = new AbortController();
    const current = plan = {controller, questions, failure};
    const ai = options.key && !noRetry(failure) && !isPractical(config.round);
    kit.innerHTML = `<div class="row"><h2 id="kit-title" tabindex="-1">Prep kit · ${esc(config.title)}</h2>
      <button class="link no-print" id="close-kit">Close</button></div>
      <section><h3>Tell me about yourself</h3>
        <p id="pitch" class="verbatim">${esc(pitch({...profile,targetRole:config.title}))}</p>
        <p class="small muted" role="status" id="pitch-note">Replace the [brackets] with your details.</p></section>
      <section><h3>Questions to ask the interviewer</h3>
        <ol>${interviewerQuestions(config.role).map(q=>`<li>${esc(q)}</li>`).join('')}</ol></section>
      <section id="sheet" aria-live="polite"></section>`;
    kit.querySelector('#close-kit').onclick = ()=>{closeKit(); prep.focus();};
    const sheet = kit.querySelector('#sheet');
    const render = ()=>renderSheet(sheet,config.title,current.questions);
    if (!ai) { render(); return; }

    const opts = {...options, signal:controller.signal};
    const note = kit.querySelector('#pitch-note');
    note.textContent = 'Refining your pitch…';
    improvePitch(config.title,resume.value.trim(),opts).then(text=>{
      if (opts.signal.aborted) return;
      kit.querySelector('#pitch').textContent = text;
      note.textContent = 'AI pitch · Check the facts and fill in the [brackets].';
    }).catch(()=>{ note.textContent = 'Using the offline pitch. Fill in the [brackets].'; });

    // Keep the exact list the candidate studies, including a fallback after a failed request.
    sheet.innerHTML = '<p>Preparing your study sheet…</p><button class="link" id="local-sheet">Use built-in questions now</button>';
    sheet.querySelector('button').onclick = ()=>{
      controller.abort();
      current.ready = null;
      render();
    };
    current.ready = tailor(config,resume.value.trim(),job.value.trim(),opts).then(list=>{
      if (!opts.signal.aborted) current.questions = topUp(paced(list,config.style),questions,config.count);
      if (!opts.signal.aborted) current.failure = null;
    }).catch(err=>{
      if (opts.signal.aborted) return;
      current.failure = err;
      status.textContent = err.message + ' Using built-in questions.';
    }).finally(()=>{ if (!opts.signal.aborted) render(); });
  }

  prep.onclick = async ()=>{
    if (!kit.hidden) { closeKit(); return; }
    if (upload || !form.reportValidity()) return;
    const pending = analyse();
    await pending;
    if (!form.isConnected || pending !== analysing || prep.disabled || upload) return;
    if (!plan) prepareKit();
    prep.setAttribute('aria-expanded','true');
    kit.hidden = false;
    kit.querySelector('h2').focus();
    kit.scrollIntoView({block:'start'});
  };

  function refresh() {
    resetKit();
    const manual = packs[role.value];
    const chosen = title.value.trim();
    prep.disabled = !chosen || Boolean(upload);
    const pack = manual ? role.value : packFor(chosen);
    const level = levels.indexOf(experience.value)+1;
    const practical = isPractical(round.value);
    // Data roles are asked SQL more often than algorithms.
    if (!editedFocus) form.elements.codingFocus.value = pack === 'data' ? 'SQL' : 'Algorithms';
    config = {role:pack, title:chosen || 'General interview', level, experience:experience.value,
      count:clampCount(count.value),round:round.value,feedback:form.elements.feedback.value,gaps:profile.gaps, company:company.value.trim(),
      style:form.elements.style.value, adaptive:form.elements.adaptive.checked,
      focus:round.value === 'Coding' ? form.elements.codingFocus.value : form.elements.aptitudeFocus.value};
    questions = paced(practical ? practicalQuestions(config) : selectQuestions(config, profile), config.style);
    form.querySelectorAll('.round-focus').forEach(box=>{ box.hidden = box.dataset.for !== round.value; });
    find('#style-note').textContent = practical ? {Friendly:'25% more time.', Standard:'Standard time.', Tough:'25% less time.'}[config.style] : styleOf(config.style).about;
    find('#answer-by').innerHTML = practical ? icon('keyboard')+(round.value === 'Coding' ? 'Write and run code' : 'Choose an answer')
      : options.voice ? icon('mic')+'Answer by speaking' : icon('keyboard')+'Type your answers';
    find('.video-opt').hidden = practical;
    form.querySelectorAll('[data-count]').forEach(chip=>chip.setAttribute('aria-pressed', String(Number(chip.dataset.count) === config.count)));
    const note = find('#count-note');
    const different = uniqueCount(questions);
    note.hidden = different >= config.count || (Boolean(options.key) && !practical);
    note.textContent = practical ? `There are ${different} different questions for this choice. The rest come back as "Practice again" rounds.` : `You will get all ${config.count} questions. Without AI, ${different} are different and the rest come back as "Practice again" rounds in a new order. Add a free Gemini key in Settings to get ${config.count} different questions.`;
    const minutes = Math.ceil(questions.reduce((total,q)=>total+q.timeSec,0)/60);
    find('#duration').textContent = 'About ' + duration(minutes);
    find('#preview').hidden = !hasText() && role.value !== 'other' && !editedTitle;
    title.required = !find('#preview').hidden && (role.value === 'other' || editedTitle);
    title.setCustomValidity(title.required && !chosen ? 'Please enter a target role.' : '');
  }

  function preview(next) {
    profile = next;
    const block = find('#job-match');
    block.hidden = !resume.value.trim() || !job.value.trim();
    profile.gaps = [];
    if (!block.hidden) {
      const {percent,matched,missing} = jobMatch(resume.value,job.value);
      profile.gaps = missing;
      block.hidden = !matched.length && !missing.length;
      block.innerHTML = `<h3>Job match · ${percent}%</h3>
        <p><b>Matched skills</b> ${esc(matched.join(' · ') || 'None detected')}</p>
        <p><b>Missing skills</b> ${missing.length ? missing.map(m=>`<button type="button" class="chip learn-chip" data-learn="${esc(m)}" title="Free courses for ${esc(m)}">${esc(m)} · Learn</button>`).join(' ') : 'None detected'}</p>`;
    }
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
      status.textContent = err.message + ' Using local detection.';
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
    resetKit();
    prep.disabled = true;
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
        prep.disabled = !title.value.trim();
      }
    }
  }

  function updateOptions(next) {
    const video = find('#video-mode');
    video.checked = !video.disabled && next.video;
    find('#upload-note span').textContent = next.provider === 'shared'
      ? 'Free AI is on. Your resume, job text and answers are sent to Google Gemini for questions and scoring, and Google may use them to improve its products. Remove personal details first, or turn free AI off in Settings.'
      : next.key ? 'Your resume stays in this browser except when sent to ' + (next.provider==='gemini' ? 'Gemini' : 'OpenAI') + ' for AI analysis and questions. Remove personal details before uploading. Resume text is never saved in history.'
      : 'Your resume stays in this browser unless you enable an AI provider in Settings. Resume text is never saved in history.';
    if (profile && next.key === options.key && next.provider === options.provider) {
      const changedVoice = options.voice !== next.voice;
      options = next;
      if (changedVoice) refresh();
      return;
    }
    // A restored draft is analysed again only when the interview starts.
    const first = !profile;
    options = next;
    resetAnalysis();
    if (!first) analyse();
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
    const step = event.target.closest('[data-step]');
    if (step) {
      editedCount = true;
      count.value = clampCount(Math.max(1, (Number(count.value) || 0) + Number(step.dataset.step)));
      refresh();
      return;
    }
    const chip = event.target.closest('[data-count]');
    if (!chip) return;
    editedCount = true;
    count.value = chip.dataset.count;
    refresh();
  });
  count.addEventListener('input', ()=>{ editedCount = true; if (count.value && count.checkValidity()) refresh(); });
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
    if (input.name === 'codingFocus') editedFocus = true;
    if (input.name === 'round' && !editedCount) count.value = usualCount(input.value);
    if (input.type === 'radio' || input.name === 'adaptive') refresh();
    if (input === count) { count.value = clampCount(count.value); refresh(); }
  };
  form.onsubmit = async event=>{
    event.preventDefault();
    if (upload) return;
    const pending = analyse();
    await pending;
    if (!form.isConnected || pending !== analysing || upload || !form.reportValidity()) return;
    const current = plan;
    await current?.ready;
    if (!form.isConnected || current !== plan || upload) return;
    start(config,current?.questions ?? questions,resume.value.trim(),job.value.trim(),current ? current.failure : failure,Boolean(current));
  };
  const urlJob = find('#url-job-text'), urlResume = find('#url-resume-text');
  const put = (field, value) => { field.value = value; field.dispatchEvent(new Event('input',{bubbles:true})); };
  function showMode(next) {
    if (next === mode) return;
    // Quick practice needs no resume, so set it aside and bring it back with the other tabs.
    if (next === 'manual') {
      stash = {resume:resume.value, job:job.value, sampleJob};
      put(resume,'');
      put(job,'');
    } else if (stash) {
      const {resume:text, job:posting, sampleJob:wasSample} = stash;
      stash = null;
      put(resume,text);
      put(job,posting);
      sampleJob = wasSample;
    }
    mode = next;
    urlJob.value = job.value;
    urlResume.value = resume.value;
    form.querySelectorAll('.mode-tab').forEach(tab=>tab.setAttribute('aria-selected',String(tab.dataset.mode === mode)));
    form.querySelectorAll('.mode-content').forEach(content=>content.classList.toggle('active',content.id === 'mode-'+mode));
  }
  form.querySelectorAll('.mode-tab').forEach(tab=>{ tab.onclick = ()=>showMode(tab.dataset.mode); });
  urlJob.oninput = ()=>put(job,urlJob.value);
  urlResume.oninput = ()=>put(resume,urlResume.value);
  company.addEventListener('input',refresh);

  // Text typed here survives a visit to another page. It stays in memory and is never saved.
  const kept = ['resume','job','company','role','experience','round','feedback','count','style','codingFocus','aptitudeFocus'];
  if (draft) {
    for (const name of kept) form.elements[name].value = draft[name];
    form.elements.adaptive.checked = draft.adaptive;
    ({editedTitle, editedLevel, editedCount, editedFocus, sampleJob} = draft);
    if (editedTitle) title.value = draft.title;
    if (resume.value.trim()) fileStatus('Your resume is still here.');
  }
  updateOptions(options);
  if (draft) showMode(draft.mode);
  const takeDraft = ()=>({...Object.fromEntries(kept.map(name=>[name,form.elements[name].value])),
    title:title.value, adaptive:form.elements.adaptive.checked, editedTitle, editedLevel, editedCount, editedFocus, sampleJob, mode, ...stash});
  const hasInput = ()=>Boolean(upload || hasText() || stash?.resume || stash?.job || company.value.trim() || editedTitle);
  return {updateOptions,hasInput,draft:takeDraft,dispose:()=>{ request?.abort(); plan?.controller.abort(); }};
}

const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1);
export function comparison(history, view = {}) {
  const {role = '', measure = 'Overall'} = view;
  const {sessions, rows, points} = compare(history, view);
  const shown = points.slice(0,12);
  return `<div class="compare-chart"><p class="muted small">${esc(measure)} score · ${shown.length > 1 ? `last ${shown.length} sessions, oldest to newest` : shown.length ? 'one session so far. Finish another to see your trend' : 'not recorded for these sessions'}</p>
      ${shown.length ? trend(shown) : ''}</div>
    <table class="score-table"><thead><tr><th scope="col">Score</th><th scope="col">First</th><th scope="col">Latest</th><th scope="col">Change</th></tr></thead>
      <tbody>${rows.map(r=>`<tr ${r.name === measure ? 'class="chosen"' : ''}><th scope="row">${r.name}</th><td>${r.first}</td><td>${r.latest}</td>
        <td class="${r.change > 0 ? 'up' : r.change < 0 ? 'down' : ''}">${r.change === null ? '–' : signed(r.change)}</td></tr>`).join('')}</tbody></table>
    ${rows.length === 1 ? '<p class="muted small">Older sessions, and Coding and Aptitude rounds, have an overall score only.</p>' : ''}
    <h3>${role ? esc(role)+' · ' : ''}${sessions.length} session${sessions.length === 1 ? '' : 's'}</h3>
    ${sessions.map(s=>`<details class="past"><summary><span>${esc(s.role)}<small>${dateLabel(s.date)} · ${esc(s.round)} · ${s.count} question${s.count === 1 ? '' : 's'}</small></span>
      <strong>${s.score}/10</strong>${icon('down')}</summary>
      <ol>${s.breakdown.map(row=>`<li>${esc(row.category)} — ${row.skipped ? 'Skipped' : row.score+'/10'}</li>`).join('')}</ol></details>`).join('')}`;
}
const choices = (list, selected) => list.map(([value,label])=>`<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(label)}</option>`).join('');

export function progress(full = true) {
  const saved = loadProgress();
  const {history,queue} = saved;
  const line = `<p class="small muted streak">${esc(practiceLine(saved))}</p>`;
  const due = queue.filter(item=>item.due <= Date.now()).length;
  if (!history.length && !queue.length) return full ? `<div class="panel empty">${icon('history')}<h2>No interviews yet</h2>
    <p>Finish a session to see your scores and review questions here.</p>
    <button class="primary" data-action="home">Set up an interview ${icon('arrow')}</button>${line}</div>` : '';
  return `<section class="panel progress">
    ${line}
    <div class="progress-row"><div><h2>Your progress</h2><p class="muted">Last ${Math.min(12,history.length)} session${history.length===1?'':'s'} · Latest score ${history[0]?.score ?? '—'}/10</p></div>
    ${trend(history)}
    ${full ? '' : '<button data-action="history" class="link">View history '+icon('arrow')+'</button>'}</div>
    ${queue.length ? `<div class="review-row"><div><h3>${queue.length} question${queue.length===1?'':'s'} in review</h3>
    <p class="muted">${due ? due+' due today' : 'Next review on '+dateLabel(queue[0].due)} · Scores below 7 return for spaced practice.</p></div>
    <button class="secondary" data-action="due">${due ? 'Practise due questions' : 'Practise early'}</button></div>` : ''}
    ${full ? `<section><h2>Past sessions</h2>
    <div class="history-filters"><div><label for="history-role">Role</label>
      <select id="history-role">${choices([['','All roles'],...rolesIn(history).map(r=>[r,r])],'')}</select></div>
      <div><label for="history-measure">Compare</label>
      <select id="history-measure">${choices(measures.map(m=>[m,m === 'Overall' ? 'Overall score' : m]),'Overall')}</select></div></div>
    <div id="comparison" aria-live="polite">${comparison(history)}</div>
    <div class="row"><span class="small muted">Saved on this browser only. Answer text is excluded.</span>
    <button class="link" data-action="clear">Clear history</button></div></section>` : ''}
  </section>`;
}
