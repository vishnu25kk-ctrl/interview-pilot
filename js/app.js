import {assess, tailor} from './ai.js';
import {attemptLabel, bestAttempt, countWords, delivery, offlineScore} from './scoring.js';
import {answerAudio, canListen, canSpeak, languages, listen, speak} from './speech.js';
import {loadSettings, saveSettings, loadProgress, saveSession, clearProgress, weakThreshold} from './storage.js';
import {setup, progress, bindSetup} from './setup.js';
import {review, report, download, setVideoLanguage} from './report.js';
import {escapeHTML as esc, icon, time} from './ui.js';
import {learnFor, learnTopic, suggestions, videoLanguages, videoLanguageFor} from './learn.js';
import {openCamera, liveStatus, preloadTracking} from './body.js';
import {interviewer, photoInterviewer} from './avatar.js';
import {loadFace, saveFace, clearFace} from './face.js';

const $ = selector => document.querySelector(selector);
const main = $('#main');
const settings = $('#settings');
const prefs = $('#prefs').elements;
prefs.language.innerHTML = Object.entries(languages).map(([code,name])=>`<option value="${code}">${esc(name)}</option>`).join('');
let options = loadSettings();
setVideoLanguage(options.language);
let defaults = {level:2, count:8, round:'Mixed'};
let session, turn, pending, view, confirmation, setupForm, playback;
const busy = () => ['interview','feedback','loading'].includes(view);
const announce = text => { $('#live').textContent = text; };

function header() {
  const ai = options.key && !session?.offline;
  $('nav').innerHTML = `<button class="brand" data-action="home">${icon('plane')}InterviewPilot</button>
    ${busy() ? '' : `<div class="tabs">
    <button data-action="home" ${!['history','learn'].includes(view)?'aria-current="page"':''}>Practice</button>
    <button data-action="history" ${view === 'history'?'aria-current="page"':''}>${icon('history')}History</button>
    <button data-action="learn" ${view === 'learn'?'aria-current="page"':''}>Learn</button></div>`}
    <span class="mode ${ai?'ai':''}"><span class="dot"></span>${ai?'AI':'Offline'} scoring</span>
    ${busy() ? '<button data-action="exit" class="settings-link">Exit interview</button>' :
      '<button class="settings-link" data-action="settings" aria-label="Settings">'+icon('gear')+'<span>Settings</span></button>'}`;
}

function page(name, title, subtitle, body, notice = '') {
  if (!['interview','feedback','loading'].includes(name)) closeCamera();
  setupForm?.dispose();
  setupForm = null;
  view = name;
  header();
  document.title = 'InterviewPilot · ' + title;
  main.className = name;
  main.innerHTML = `<div class="hero"><div class="wrap"><h1 tabindex="-1">${esc(title)}</h1>
    <p>${esc(subtitle)}</p></div></div>
    <div class="wrap content">
    <p class="notice" role="status" ${notice ? '' : 'hidden'}>${esc(notice)}</p>${body}</div>`;
  const footer = $('#footer');
  if (footer) footer.hidden = ['interview','feedback','loading'].includes(name);
  window.scrollTo(0,0);
  $('h1').focus({preventScroll:true});
  announce(notice);
}

function home() {
  session = null;
  const badges = `<div class="hero-badges">
    <span class="hero-badge">${icon('check')}Resume-based AI questions</span>
    <span class="hero-badge">${icon('globe')}Any job, any industry</span>
    <span class="hero-badge">${icon('mic')}Voice & video interview</span>
    <span class="hero-badge">${icon('sparkle')}AI-powered scoring</span>
  </div>`;
  page('practice', 'Practice any interview', 'Upload your resume, paste a job posting, or jump into quick practice.',
    setup({...defaults, video:canVideo && options.video, canVideo}));
  // Insert badges after the subtitle
  const heroWrap = $('h1')?.parentElement;
  if (heroWrap) heroWrap.insertAdjacentHTML('beforeend', badges);
  if (canVideo && options.video) preloadTracking();
  setupForm = bindSetup($('#setup'),options,start);
  // Bind mode tabs
  const tabs = document.querySelectorAll('.mode-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.setAttribute('aria-selected', 'false'));
      tab.setAttribute('aria-selected', 'true');
      document.querySelectorAll('.mode-content').forEach(c => c.classList.remove('active'));
      const target = document.getElementById('mode-' + tab.dataset.mode);
      if (target) target.classList.add('active');
      // Sync URL-mode inputs to main resume/job fields
      if (tab.dataset.mode === 'url') {
        const urlJobText = $('#url-job-text');
        const urlResumeText = $('#url-resume-text');
        if (urlJobText?.value && !$('#job').value) $('#job').value = urlJobText.value;
        if (urlResumeText?.value && !$('#resume').value) {
          $('#resume').value = urlResumeText.value;
          $('#resume-box').hidden = false;
        }
      }
    });
  });
  // Sync URL mode inputs to main fields on change
  document.getElementById('url-job-text')?.addEventListener('input', e => { $('#job').value = e.target.value; $('#job').dispatchEvent(new Event('input', {bubbles:true})); });
  document.getElementById('url-resume-text')?.addEventListener('input', e => { $('#resume').value = e.target.value; $('#resume-box').hidden = false; $('#resume').dispatchEvent(new Event('input', {bubbles:true})); });
}
function historyPage() {
  session = null;
  page('history', 'Interview history', 'Track your scores and revisit questions that need practice.', progress());
}
// Skills seen on the setup screen (job gaps, resume skills) feed the Learn suggestions.
let learnHints = {gaps:[], skills:[]};
function learnPage(skill = '', language) {
  if (busy() && view !== 'feedback') return;
  const weak = [...new Set(loadProgress().queue.map(item=>item.question && learnTopic(item.question)).filter(Boolean))];
  const chips = suggestions({...learnHints, weak});
  language ??= videoLanguageFor(options.language);
  page('learn', 'Learn for free', 'Free courses and full video lessons for the skills your interview needs.',
    `<section class="panel learn">
      <form id="learn-form" class="learn-form" autocomplete="off">
        <div><label for="learn-skill">Skill or topic to learn</label>
        <input id="learn-skill" name="skill" maxlength="80" placeholder="e.g. SQL, Tableau, patient care, negotiation" value="${esc(skill)}" required></div>
        <div><label for="learn-lang">Video language (pick or type any)</label>
        <input id="learn-lang" name="language" list="learn-langs" maxlength="30" value="${esc(language)}" placeholder="e.g. Tamil">
        <datalist id="learn-langs">${videoLanguages.map(l=>`<option value="${esc(l)}"></option>`).join('')}</datalist></div>
        <button class="primary">Find free courses</button>
      </form>
      ${chips.length ? `<div class="learn-chips"><span class="muted small">Suggested for you:</span>
        ${chips.map(c=>`<button type="button" class="chip" data-learn="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
      <div id="learn-results" aria-live="polite"></div>
    </section>`);
  const form = $('#learn-form');
  const show = () => {
    const plan = learnFor(form.skill.value, form.language.value);
    $('#learn-results').innerHTML = plan ? learnResults(plan) : '';
  };
  form.onsubmit = event => { event.preventDefault(); show(); };
  form.language.onchange = () => { if (form.skill.value.trim()) show(); };
  form.language.onfocus = () => form.language.select();
  if (skill) show();
}
function learnResults(plan) {
  const open = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const link = c => `<li>${open(c.url, esc(c.title))} <span class="muted small">· ${esc(c.provider)}</span></li>`;
  const video = v => `<li>${open(v.url, '▶ ' + esc(v.label))}</li>`;
  const count = plan.courses.length + plan.general.length + plan.more.length + plan.videos.length + plan.channels.length;
  return `<h2>Learn ${esc(plan.skill)}</h2>
    <p class="muted small">${count} free links · videos in ${esc(plan.language)}</p>
    ${plan.courses.length ? `<h3>Best free courses for ${esc(plan.skill)}, no ads</h3><ul class="learn-list">${plan.courses.map(link).join('')}</ul>` : ''}
    <h3>Full video courses on YouTube in ${esc(plan.language)}</h3>
    <ul class="learn-list">${plan.videos.map(video).join('')}</ul>
    <h3>${plan.courses.length ? 'More free places to learn, no ads' : 'Free courses, no ads'}</h3>
    <ul class="learn-list">${plan.general.map(link).join('')}</ul>
    <details class="learn-more"><summary>Free lessons from official and university YouTube channels (${plan.channels.length})</summary>
      <ul class="learn-list">${plan.channels.map(video).join('')}</ul></details>
    <details class="learn-more"><summary>Big course sites: free or free to audit (${plan.more.length})</summary>
      <ul class="learn-list">${plan.more.map(link).join('')}</ul>
      <p class="muted small">These sites may ask for a free account. Choose "audit" or "free" to avoid paying.</p></details>
    <p class="muted small">Courses marked "no ads" are free and ad-free. YouTube videos are free but YouTube may show ads; InterviewPilot does not control them. Links open in a new tab.</p>`;
}
function providerChange() {
  const gemini = prefs.provider.value === 'gemini';
  prefs.key.value = prefs.provider.value === options.provider ? options.key : '';
  $('#key-link').href = gemini ? 'https://aistudio.google.com/apikey' : 'https://platform.openai.com/api-keys';
  $('#key-link').textContent = gemini ? 'Get a Gemini key ↗' : 'Get an OpenAI key ↗';
}
function openSettings() {
  prefs.provider.value = options.provider;
  prefs.language.value = options.language;
  providerChange();
  for (const key of ['read','handsFree','followUp','video']) prefs[key].checked = Boolean(options[key]);
  $('#settings-error').textContent = '';
  showFace();
  settings.showModal();
}
settings.addEventListener('close', () => { prefs.key.value = ''; });
function showFace(message = '') {
  const face = loadFace();
  const preview = $('#face-preview');
  preview.hidden = !face;
  if (face) preview.src = face; else preview.removeAttribute('src');
  $('#face-clear').hidden = !face;
  $('#face-error').textContent = message;
  $('#face-file').value = '';
}
$('#face-file').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try { await saveFace(file); showFace('Photo saved. It will appear in your next video interview.'); }
  catch (error) { showFace(error.message || 'That image could not be read.'); }
});
$('#prefs').addEventListener('submit', event => {
  event.preventDefault();
  const updated = {provider:prefs.provider.value, key:prefs.key.value.trim(), read:prefs.read.checked,
    handsFree:prefs.handsFree.checked, followUp:prefs.followUp.checked, video:prefs.video.checked, language:prefs.language.value};
  try { saveSettings(updated); }
  catch { $('#settings-error').textContent = 'Browser storage is unavailable. Enable it to save settings.'; return; }
  options = updated;
  setVideoLanguage(options.language);
  settings.close();
  if (session) session.offline = false;
  header();
  setupForm?.updateOptions(options);
  announce('Settings saved. ' + (options.key?'AI':'Offline') + ' scoring.');
});

function confirmAction(title, body, label, action) {
  const dialog = $('#confirm');
  $('#confirm-title').textContent = title;
  $('#confirm-body').textContent = body;
  $('#confirm-yes').textContent = label;
  confirmation = action;
  dialog.returnValue = 'cancel';
  dialog.showModal();
}
$('#confirm').addEventListener('close', event => {
  if (event.target.returnValue === 'confirm') confirmation?.();
  confirmation = null;
});

function begin(questions, role, round) {
  closeCamera();
  session = {questions, role, round, results:[], index:0, offline:false, followUpUsed:false, notice:'', ...voicePreferences()};
}
function voicePreferences() {
  return {read:canSpeak && options.read, handsFree:canListen && options.handsFree, video:canVideo && options.video};
}
const canVideo = Boolean(navigator.mediaDevices?.getUserMedia);

// Video interview: one camera per session, re-attached to each new page's <video>.
// Kept outside the session, because home() clears the session before the page changes.
let camera = null, cameraPromise = null;
function closeCamera() {
  camera?.close();
  camera = null;
  cameraPromise = null;
}
function ensureCamera() {
  const owner = session;
  if (cameraPromise) return cameraPromise;
  const request = cameraPromise = openCamera({onLive:showLive, onMode:showMode}).then(opened => {
    if (session !== owner || !owner?.video || cameraPromise !== request) { opened.close(); return null; }
    return camera = opened;
  });
  request.catch(() => { if (cameraPromise === request) cameraPromise = null; });
  return request;
}
function showMode(mode) {
  const status = $('#cam-status');
  if (status) status.textContent = {face:'Face tracking on · video stays on this device',
    basic:'Basic mode · lighting and movement only', loading:'Loading face tracking…'}[mode];
}
function showLive(sample, mode) {
  const chips = $('#cam-live');
  if (!chips || mode === 'loading') return;
  const status = liveStatus(sample);
  for (const chip of chips.querySelectorAll('[data-k]')) {
    const ok = status[chip.dataset.k];
    chip.classList.toggle('ok', ok);
    chip.classList.toggle('warn', !ok && (mode === 'face' || chip.dataset.k === 'light'));
  }
}
async function startVideo(current) {
  try {
    const active = await ensureCamera();
    if (!active || turn !== current) return;
    active.attach($('#cam'));
    active.begin();
    showMode(active.mode);
    $('.call')?.classList.remove('no-cam');
  } catch {
    if (turn !== current) return;
    session.video = false;
    const box = $('#video');
    if (box) box.checked = false;
    $('.call')?.classList.add('no-cam');
    const status = $('#cam-status');
    if (status) status.textContent = 'Camera blocked or not found. Allow the camera in your browser, then turn Video interview on again.';
  }
}
function fallback(error) {
  session.offline = true;
  session.notice = error.message + ' Switched to offline scoring for this interview.';
}
function requestOptions() {
  pending = new AbortController();
  return {key:options.key, provider:options.provider, language:options.language, signal:pending.signal};
}

async function start(config, questions, resume, job, failure, prepared) {
  defaults = {level:config.level, count:config.count, round:config.round};
  begin(questions,config.title,config.round);
  if (failure) fallback(failure);
  else if (options.key && !prepared) {
    page('loading','Preparing your interview',config.title,
      `<div class="panel empty"><p role="status" id="loading-status">Creating ${config.count} questions for your role and round…</p><button class="secondary" data-action="offline">Use built-in questions now</button></div>`);
    const request = requestOptions();
    try {
      const status = document.querySelector('#loading-status');
      const tailored = await tailor(config, resume, job, {...request,
        onProgress:(done,total)=>{ if (status && total > 20) status.textContent = `Creating questions… ${done} of ${total}`; }});
      if (request.signal.aborted) return;
      session.questions = tailored;
    } catch (err) {
      if (request.signal.aborted) return;
      fallback(err);
    }
    pending = null;
  }
  ask();
}

function retry(questions, role) {
  begin(questions, role, 'Review');
  ask();
}

function interviewerTile() {
  const face = loadFace();
  return `<figure class="tile interviewer-tile">${face ? photoInterviewer(face) + '<figcaption>InterviewPilot AI</figcaption>' : interviewer()}</figure>`;
}

function starHelper() {
  return `<div class="star-helper" aria-label="STAR method guide">
    <h3 class="star-title">${icon('sparkle')}Use the STAR method</h3>
    <div class="star-steps">
      <div class="star-step"><span class="star-letter">S</span><span><b>Situation</b> Set the scene — where, when, what project</span></div>
      <div class="star-step"><span class="star-letter">T</span><span><b>Task</b> What was your goal or responsibility?</span></div>
      <div class="star-step"><span class="star-letter">A</span><span><b>Action</b> What specific steps did you take?</span></div>
      <div class="star-step"><span class="star-letter">R</span><span><b>Result</b> What was the outcome? Use numbers if you can.</span></div>
    </div>
  </div>`;
}

function difficultyTag(question) {
  const d = question.difficulty ?? 2;
  const label = d <= 1 ? 'Easy' : d >= 3 ? 'Hard' : 'Medium';
  return `<span class="diff-tag diff-${label.toLowerCase()}">${label}</span>`;
}

function questionPanel(question) {
  return `<section class="panel interview-panel">
    <div class="row question-meta"><span>${esc(question.category)}${question.repeat ? ' · Practice again' : ''} ${difficultyTag(question)}</span>
      <span class="timer" role="timer">${icon('clock')}<span id="remaining">${time(question.timeSec)}</span></span></div>
    <progress max="${question.timeSec}" value="${question.timeSec}" aria-label="Time remaining"></progress>
    ${session.video ? `<div class="call">
      ${interviewerTile()}
      <figure class="tile you-tile"><video id="cam" autoplay muted playsinline aria-label="Your camera"></video>
        <figcaption>You</figcaption>
        <div id="cam-live" class="cam-live" aria-hidden="true"><span data-k="eye">Eye contact</span><span data-k="centre">Centred</span><span data-k="light">Lighting</span></div>
      </figure>
      <p id="cam-status" class="muted small cam-status" role="status">Starting camera…</p>
    </div>` : ''}
    <div class="prompt">
      ${session.video ? '' : '<div class="orb" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>'}
      <h2 id="prompt">${esc(question.q)}</h2>
    </div>
    ${question.behavioural ? starHelper() : ''}
    <div class="options inline-options">
      <label><input type="checkbox" id="read" ${session.read?'checked':''} ${canSpeak?'':'disabled'}>Read aloud</label>
      <label><input type="checkbox" id="hands" ${session.handsFree?'checked':''} ${canListen?'':'disabled'}>Hands-free · submit after 4s of silence</label>
      <label><input type="checkbox" id="video" ${session.video?'checked':''} ${canVideo?'':'disabled'}>Video interview · body-language feedback</label>
    </div>
    <div class="row answer-title"><label for="answer">Your answer</label><span id="word-count">0 words</span></div>
    <textarea rows="5" id="answer" aria-describedby="prompt mic-notice" placeholder="Start the mic or type your answer here…"></textarea>
    <p class="muted small" id="mic-notice" role="status">${canListen ? 'Your browser may process voice online. Stop the mic to edit the transcript.' : 'Speech recognition is unavailable in this browser. You can type your answer.'}</p>
    <div class="actions"><button class="secondary" data-action="mic" ${canListen?'':'disabled'}>${icon('mic')}Start mic</button>
    <button data-action="skip">Skip</button>
    <button class="primary" data-action="submit">Submit ${icon('arrow')}</button></div>
  </section>`;
}

function ask() {
  playback?.dispose();
  playback = answerAudio(showPlayback);
  const question = session.questions[session.index];
  const current = turn = {question, spokenWords:0, speechSeconds:0, started:null, submitted:false};
  page('interview', (question.followUp ? 'Follow-up · ' : '') + 'Question '+ (session.index+1)+' of '+session.questions.length,
    session.role+' · '+session.round, questionPanel(question), session.notice);
  session.notice = '';
  if (session.video) startVideo(current);
  if (session.read) readQuestion(current);
  else startTimer(current);
}

function readQuestion(current) {
  $('.orb')?.classList.add('active');
  $('.call')?.classList.add('talking');
  current.stopReading = speak(current.question.q, notice => {
    $('.call')?.classList.remove('talking');
    if (turn !== current || current.submitted) return;
    $('.orb')?.classList.remove('active');
    if (notice) $('#mic-notice').textContent = notice;
    startTimer(current);
  }, current.question.personal || current.question.generated);
}
function startTimer(current) {
  if (current.started !== null || current.submitted) return;
  const limit = current.question.timeSec;
  current.started = performance.now();
  current.interval = setInterval(() => {
    if (turn !== current) { clearInterval(current.interval); return; }
    const remaining = Math.max(0,limit - Math.floor((performance.now()-current.started)/1000));
    $('#remaining').textContent = time(remaining);
    $('progress').value = remaining;
    $('.timer').classList.toggle('urgent',remaining <= 10);
    if (remaining === 10 && !current.warned) {
      announce('Ten seconds remaining.');
      current.warned = true;
    }
    if (!remaining) submit(false, true);
  },250);
}
function updateWords() {
  const n = countWords($('#answer').value);
  $('#word-count').textContent = n+' word'+(n===1?'':'s');
}

function toggleMic() {
  const current = turn;
  if (!canListen || current.submitted) return;
  if (current.mic) { playback.stop(); current.mic.stop(); return; }
  current.stopReading?.();
  startTimer(current);
  const answer = $('#answer'), button = $('[data-action="mic"]');
  const prefix = answer.value.trimEnd();
  answer.readOnly = true;
  $('#mic-notice').textContent = 'Listening… Stop the mic to edit.';
  $('.orb')?.classList.add('active');
  $('.call')?.classList.add('listening');
  button.innerHTML = icon('stop')+'Stop mic';
  const onText = text => {
    if (turn !== current) return;
    answer.value = [prefix,text].filter(Boolean).join(' ');
    answer.scrollTop = answer.scrollHeight;
    updateWords();
  };
  function onEnd({seconds=0,text='',auto,notice}) {
    if (turn !== current) return;
    playback.stop();
    current.mic = null;
    current.speechSeconds += seconds;
    current.spokenWords += countWords(text);
    answer.readOnly = current.submitted;
    button.innerHTML = icon('mic')+'Start mic';
    $('.orb')?.classList.remove('active');
    $('.call')?.classList.remove('listening');
    $('#mic-notice').textContent = notice || 'Microphone stopped. You can edit your answer.';
    if (auto && !current.submitted) submit();
  }
  try {
    playback.start();
    current.mic = listen({onText, onEnd, language:options.language, handsFree:()=>session.handsFree});
  }
  catch { onEnd({notice:'Microphone unavailable. You can type your answer.'}); }
}

async function submit(skip = false, expired = false) {
  const current = turn;
  if (!current || current.submitted || current.finalising) return;
  const input = $('#answer');
  if (current.mic) {
    current.finalising = true;
    playback.stop();
    await current.mic.stop();
    if (turn !== current) return;
    current.finalising = false;
  }
  if (!skip && !expired && !input.value.trim()) {
    $('#mic-notice').textContent = 'Enter an answer, use the microphone or choose Skip.';
    input.focus();
    return;
  }
  current.submitted = true;
  const {question, started} = current;
  const seconds = started === null ? 0 : Math.min(question.timeSec, (performance.now()-started)/1000);
  clearInterval(current.interval);
  current.stopReading?.();
  input.readOnly = true;
  main.querySelectorAll('button, input').forEach(el=>{el.disabled=true;});
  const answer = skip ? '' : input.value.trim();
  const metrics = delivery(answer,seconds,question.timeSec,skip ? 0 : current.speechSeconds,skip ? 0 : current.spokenWords);
  const body = answer && session.video ? camera?.finish() : null;
  const record = {question, answer, delivery:metrics, skipped:!answer, expired, ...(body ? {body} : {})};
  let feedback;
  if (answer && options.key && !session.offline) {
    $('#mic-notice').innerHTML = 'Reviewing your answer… <button class="link" data-action="offline">Use offline scoring now</button>';
    const request = requestOptions();
    try {
      feedback = await assess(question,answer,options.followUp && !session.followUpUsed,request);
    } catch (err) {
      if (turn !== current) return;
      if (!request.signal.aborted) fallback(err);
    }
    if (turn !== current) return;
    pending = null;
  }
  turn = null;
  const result = {...record,...(feedback ?? offlineScore(question,answer,options.language))};
  session.results[session.index] = bestAttempt(session.results[session.index],result);
  if (result.skipped && !expired) advance();
  else showFeedback(result);
}

function showPlayback() {
  const player = $('#playback');
  if (!player || !playback.urls.length) return;
  player.innerHTML = `<h3 id="listen-label">Listen to your answer</h3>
    ${playback.urls.map(url=>`<audio controls aria-labelledby="listen-label" src="${esc(url)}"></audio>`).join('')}`;
}

function showFeedback(result) {
  const last = session.index === session.questions.length-1;
  const attempt = attemptLabel(session.results[session.index],result);
  const notice = [result.expired?'Time's up. Your current answer was submitted.':'',session.notice].filter(Boolean).join(' ');
  session.notice = '';
  session.followUp = result.followUp;
  if (result.followUp) session.followUpUsed = true;
  page('feedback', 'Answer feedback', 'Question '+(session.index+1)+' of '+session.questions.length+' · '+result.mode+' scoring',
    `<section class="panel feedback-panel">
      <div class="feedback-head"><h2>${esc(result.question.q)}</h2><strong>${result.score}<small> / 10</small></strong></div>
      ${attempt ? `<p class="attempts">${esc(attempt)}</p>` : ''}
      <div id="playback"></div>
      ${review(result)}
      ${result.followUp ? `<div class="follow"><h3>Optional follow-up</h3><p>${esc(result.followUp.q)}</p><button data-action="follow" class="secondary">Answer follow-up</button></div>` : ''}
      <div class="actions"><button class="secondary" data-action="again">Try again</button>
      ${last ? '' : `<button class="secondary" data-action="finish">Finish &amp; see report</button>`}
      <button class="primary" data-action="next">${last?'View report':'Next question'} ${icon('arrow')}</button></div>
    </section>`,notice);
  showPlayback();
  announce([notice,attempt || 'Score '+result.score+' out of ten.', result.note || 'Missed points. '+(result.missed.join(', ')||'None')].join(' '));
}

function advance(followUp = false) {
  if (followUp) session.questions.splice(session.index+1,0,session.followUp);
  session.index++;
  if (session.index < session.questions.length) ask();
  else {
    playback.dispose();
    session.date = Date.now();
    let notice = '';
    try { saveSession(session); }
    catch { notice = 'History could not be saved. Download your report to keep a copy.'; }
    page('report-page','Interview report', session.role+' · '+session.round, report(session),notice);
  }
}

function exitSession() {
  playback?.dispose();
  if (turn) {
    const old = turn;
    turn = null;
    clearInterval(old.interval);
    old.stopReading?.();
    old.mic?.stop();
  }
  pending?.abort();
  pending = null;
  home();
}

const actions = {
  home: () => busy() ? actions.exit() : home(),
  history: historyPage, learn:()=>learnPage(), settings:openSettings, close:()=>settings.close(),
  'remove-key':()=>{prefs.key.value='';prefs.key.focus();},
  'clear-face':()=>{clearFace();showFace('Photo removed. The InterviewPilot AI tile is back.');$('#face-file').focus();},
  mic:toggleMic, skip:()=>submit(true), submit:()=>submit(),
  again:ask, next:()=>advance(), follow:()=>advance(true),
  // Long sessions (for example 500 questions) can stop after any answer and still get a full report.
  finish:()=>{ session.questions.length = session.index + 1; advance(); },
  offline:()=>{
    pending?.abort();
    session.offline = true;
    if (view === 'loading') { pending = null; ask(); }
  },
  exit:()=>confirmAction('Exit interview?', 'Your current session and answers will be discarded.', 'Exit interview',exitSession),
  download:()=>download(session), print:()=>window.print(),
  weak:()=>retry(session.results.filter(r=>r.score<weakThreshold).map(r=>r.question),session.role),
  due:()=>{
    const queue = loadProgress().queue;
    const due = queue.filter(item=>item.due <= Date.now());
    const review = (due.length?due:queue).slice(0,12);
    if (review.length) retry(review.map(item=>item.question),'Spaced practice');
    else home();
  },
  clear:()=>confirmAction('Clear practice history?', 'This removes all saved scores and review questions from this browser. Your settings will stay.', 'Clear history',()=>{
    try {clearProgress(); historyPage();}
    catch {announce('Could not clear history. Check browser storage permissions.');}
  })
};

// Remember job gaps and resume skills before the setup screen is replaced by another page.
// Capture phase, so this runs before the setup form's own click and submit handlers.
function rememberHints() {
  if (!document.querySelector('#setup #summary')) return;
  const gaps = [...document.querySelectorAll('#job-match [data-learn]')].map(b=>b.dataset.learn);
  const skills = (document.querySelector('#summary').textContent.match(/Top skills\s*([^\n]*)/)?.[1] ?? '')
    .split('·').map(s=>s.trim()).filter(s => s && !/^none/i.test(s));
  if (gaps.length || skills.length) learnHints = {gaps, skills};
}
document.addEventListener('click', rememberHints, true);
document.addEventListener('submit', rememberHints, true);

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.dataset.action) actions[button.dataset.action]();
  if (button.dataset.learn !== undefined && !busy()) {
    learnPage(button.dataset.learn, $('#learn-lang')?.value);
  }
  if (button.dataset.toggle !== undefined) {
    const row = document.getElementById(button.getAttribute('aria-controls'));
    row.hidden = !row.hidden;
    button.setAttribute('aria-expanded',String(!row.hidden));
  }
});
main.addEventListener('input',event=>{
  if (event.target.id === 'answer') {turn.stopReading?.(); startTimer(turn); updateWords();}
});
prefs.provider.addEventListener('change',providerChange);
main.addEventListener('change',event=>{
  const input = event.target;
  if (input.id === 'read') {
    session.read = input.checked;
    if (!input.checked) turn.stopReading?.();
    else if (!turn.mic) readQuestion(turn);
  } else if (input.id === 'hands') {
    session.handsFree = input.checked;
    turn.mic?.armSilence();
  } else if (input.id === 'video') {
    session.video = input.checked;
    if (!input.checked) closeCamera();
    if (turn && turn.started === null && !turn.mic) {
      // Retire this turn first, so its reading callback cannot start a timer for a page that is gone.
      const old = turn;
      turn = null;
      clearInterval(old.interval);
      old.stopReading?.();
      ask();
    }
    else if (input.checked) {
      announce('Video interview starts with the next question.');
      $('#mic-notice').textContent = 'Video interview starts with the next question.';
    }
  } else if (input.id === 'video-mode') {
    options = {...options, video:input.checked};
    if (input.checked) preloadTracking();
    try { saveSettings(options); } catch { /* The choice still applies to this visit. */ }
  }
});
window.addEventListener('pagehide',()=>{setupForm?.dispose(); if (busy()) exitSession();});
home();
