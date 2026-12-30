import {assess, endsAI, sharedReady, tailor, topUp, withShared} from './ai.js';
import {answerMethod, attemptLabel, bestAttempt, canFollowUpOffline, countWords, delivery, offlineFollowUp, offlineScore, paces} from './scoring.js';
import {answerAudio, canListen, canSpeak, accents, languages, listen, meter, speak} from './speech.js';
import {loadSettings, saveSettings, loadProgress, saveSession, clearProgress, pauses, weakThreshold} from './storage.js';
import {setup, progress, comparison, bindSetup} from './setup.js';
import {methodTag, review, report, download, setVideoLanguage} from './report.js';
import {escapeHTML as esc, icon, time} from './ui.js';
import {learnFor, learnTopic, suggestions, videoLanguages, videoLanguageFor} from './learn.js';
import {openCamera, liveStatus, preloadTracking} from './body.js';
import {interviewer, photoInterviewer} from './avatar.js';
import {loadFace, saveFace, clearFace} from './face.js';
import {adapt, canFinishEarly, finishAfterCurrent, isPractical, nextLevel, opening, paced, spares, styleOf} from './rounds.js';
import {mark, mountEditor, practicalPanel, runExamples} from './practical.js';
import {closeRunner} from './runner.js';

const $ = selector => document.querySelector(selector);
const main = $('#main');
const settings = $('#settings');
const prefs = $('#prefs').elements;
prefs.language.innerHTML = Object.entries(languages).map(([code,name])=>`<option value="${code}">${esc(name)}</option>`).join('');
prefs.pause.innerHTML = pauses.map(n=>`<option value="${n}">${n} seconds</option>`).join('');
prefs.pace.innerHTML = Object.entries(paces).map(([name,[low,high]])=>`<option value="${name}">${name} · ${low}–${high} words a minute</option>`).join('');
prefs.accent.innerHTML = Object.entries(accents).map(([code,name])=>`<option value="${code}">${name}</option>`).join('');
// saved = what the visitor chose; options = the same, plus the free shared AI when it is available.
let saved = loadSettings(), shared = false, options = saved;
setVideoLanguage(options.language);
let defaults = {level:2, count:8, round:'Mixed', feedback:'each', style:'Standard', adaptive:true};
let session, turn, pending, view, confirmation, setupForm, playback, draft;
const sessionViews = ['ready','interview','feedback','loading'];
const busy = () => sessionViews.includes(view);
const announce = text => { $('#live').textContent = text; };

function header() {
  const ai = options.key && !session?.offline;
  $('nav').innerHTML = `<button class="brand" data-action="home">${icon('zap')}ZapInterview</button>
    ${busy() ? '' : `<div class="tabs">
    <button data-action="home" ${!['history','learn'].includes(view)?'aria-current="page"':''}>Practice</button>
    <button data-action="history" ${view === 'history'?'aria-current="page"':''}>${icon('history')}History</button>
    <button data-action="learn" ${view === 'learn'?'aria-current="page"':''}>Learn</button></div>`}
    <span class="mode ${ai?'ai':''}"><span class="dot"></span>${ai?'AI':'Offline'} scoring</span>
    ${busy() ? '<button data-action="exit" class="settings-link">Exit interview</button>' :
      '<button class="settings-link" data-action="settings" aria-label="Settings">'+icon('gear')+'<span>Settings</span></button>'}`;
}

function page(name, title, subtitle, body, notice = '') {
  if (!sessionViews.includes(name)) closeCamera();
  if (name !== 'ready') closeMicCheck();
  if (setupForm) draft = setupForm.draft();
  setupForm?.dispose();
  setupForm = null;
  view = name;
  header();
  document.title = 'ZapInterview · ' + title;
  main.className = name;
  main.innerHTML = `<div class="hero"><div class="wrap"><h1 tabindex="-1">${esc(title)}</h1>
    <p>${esc(subtitle)}</p></div></div>
    <div class="wrap content">
    <p class="notice" role="status" ${notice ? '' : 'hidden'}>${esc(notice)}</p>${body}</div>`;
  const footer = $('#footer');
  if (footer) footer.hidden = sessionViews.includes(name);
  window.scrollTo(0,0);
  $('h1').focus({preventScroll:true});
  announce(notice);
}

// Switch the free shared AI on once its server answers. Never mid-interview, and never for a resume
// that was added before the page said it would be sent.
async function findShared(optedIn = false) {
  if (shared || !saved.free || saved.key) return;
  const prefsAtStart = saved;
  if (!await sharedReady() || saved !== prefsAtStart || shared || busy()) return;
  // Check the file being read as well as the text fields. Keep this choice across navigation.
  const hasInput = setupForm ? setupForm.hasInput() : draft?.resume || draft?.job || draft?.company || draft?.editedTitle;
  if (!optedIn && hasInput) {
    saved = {...saved, free:false};
    if (settings.open) prefs.free.checked = false;
    options = saved;
    setupForm?.updateOptions(options);
    return;
  }
  shared = true;
  options = withShared(saved,shared);
  header();
  setupForm?.updateOptions(options);
}
function home() {
  session = null;
  options = withShared(saved,shared);
  page('practice', 'Practise your next interview', 'Speak your answers out loud. Get clear feedback on what you said and how you said it.',
    setup({...defaults, video:canVideo && options.video, canVideo}));
  if (canVideo && options.video) preloadTracking();
  setupForm = bindSetup($('#setup'),options,start,draft);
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
    <p class="muted small">Courses marked "no ads" are free and ad-free. YouTube videos are free but YouTube may show ads; ZapInterview does not control them. Links open in a new tab.</p>`;
}
function providerChange() {
  const gemini = prefs.provider.value === 'gemini';
  prefs.key.value = prefs.provider.value === saved.provider ? saved.key : '';
  $('#key-link').href = gemini ? 'https://aistudio.google.com/apikey' : 'https://platform.openai.com/api-keys';
  $('#key-link').textContent = gemini ? 'Get a Gemini key ↗' : 'Get an OpenAI key ↗';
}
function openSettings() {
  prefs.provider.value = saved.provider;
  prefs.language.value = options.language;
  prefs.pause.value = options.pause;
  prefs.pace.value = options.pace;
  prefs.accent.value = options.accent;
  providerChange();
  for (const key of ['read','voice','handsFree','followUp','video','free']) prefs[key].checked = Boolean(saved[key]);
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
  const updated = {provider:prefs.provider.value, key:prefs.key.value.trim(), free:prefs.free.checked, read:prefs.read.checked,
    voice:prefs.voice.checked, pause:Number(prefs.pause.value), handsFree:prefs.handsFree.checked, followUp:prefs.followUp.checked, video:prefs.video.checked, language:prefs.language.value,
    pace:prefs.pace.value, accent:prefs.accent.value};
  const optedIn = updated.free && !updated.key && (!saved.free || Boolean(saved.key));
  let persistent = true;
  try { saveSettings(updated); }
  catch { persistent = false; }
  saved = updated;
  options = withShared(saved,shared);
  setVideoLanguage(options.language);
  settings.close();
  if (session) { session.offline = false; session.misses = 0; }
  header();
  setupForm?.updateOptions(options);
  const message = persistent ? 'Settings saved.' : 'Browser storage is unavailable. These settings apply only until you reload.';
  if (!persistent) {
    const notice = main.querySelector('.notice');
    notice.textContent = message;
    notice.hidden = false;
  }
  announce(message + ' ' + (options.key?'AI':'Offline') + ' scoring.');
  findShared(optedIn);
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

function begin(questions, role, round, feedback = 'each', {style = 'Standard', adaptive = false, level = 2, title} = {}) {
  closeCamera();
  session = {questions, role, job:title, round, results:[], index:0, feedback, style, adaptive, level, spare:[], practical:Boolean(questions[0]?.kind), offline:Boolean(questions[0]?.kind), followUps:0, notice:'', ...voicePreferences()};
}
function voicePreferences() {
  return {read:canSpeak && options.read, voice:canListen && options.voice, handsFree:canListen && options.handsFree, video:canVideo && options.video};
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
  } catch (error) {
    if (turn !== current || !session.video) return;
    session.video = false;
    const box = $('[data-action="camera"] span');
    if (box) box.textContent = 'Camera on';
    $('.call')?.classList.add('no-cam');
    const status = $('#cam-status');
    if (status) status.textContent = error.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in your browser, then choose Camera on.'
      : error.name === 'NotFoundError' ? 'No camera was found. Connect one, then choose Camera on.'
      : 'The camera could not start. Close other apps that use it, then choose Camera on.';
  }
}
function fallback(error) {
  if (error.limit) { shared = false; options = withShared(saved,shared); }
  session.offline = true;
  session.offlineReason = error.message + ' Switched to offline scoring for this interview.';
  session.notice = session.offlineReason;
}
function missed(error) {
  if (endsAI(session,error)) return fallback(error);
  const more = session.index + 1 < session.questions.length && !$('#finish-after')?.checked;
  session.notice = error.message + ' This answer was scored offline.' + (more ? ' AI scoring will be tried again on your next answer.' : '');
}
function requestOptions() {
  pending = new AbortController();
  return {key:options.key, provider:options.provider, language:options.language, style:session.style, signal:pending.signal};
}

async function start(config, questions, resume, job, failure, prepared) {
  defaults = {level:config.level, count:config.count, round:config.round, feedback:config.feedback, style:config.style, adaptive:config.adaptive};
  begin(questions,config.company ? config.title+' at '+config.company : config.title,config.round,config.feedback,config);
  const practical = isPractical(config.round);
  const builtIn = err => {
    if (endsAI(session,err)) fallback(err);
    else session.notice = err.message + ' Using built-in questions. AI scoring will still be tried.';
  };
  if (failure && !practical) builtIn(failure);
  if (options.key && !session.offline && !prepared && !practical) {
    page('loading','Preparing your interview',config.title,
      `<div class="panel empty"><p role="status" id="loading-status">Creating ${config.count} questions for your role and round…</p><button class="secondary" data-action="offline">Use built-in questions now</button></div>`);
    const request = requestOptions();
    try {
      const status = document.querySelector('#loading-status');
      const tailored = await tailor(config, resume, job, {...request,
        onProgress:(done,total)=>{ if (status && total > 20) status.textContent = `Creating questions… ${done} of ${total}`; }});
      if (request.signal.aborted) return;
      session.misses = 0;
      session.notice = '';
      session.questions = topUp(paced(tailored,config.style),questions,config.count);
    } catch (err) {
      if (request.signal.aborted) return;
      builtIn(err);
    }
    pending = null;
  }
  if (config.adaptive) session.spare = spares(config,session.questions);
  ready();
}

function retry(questions, role) {
  begin(questions, role, 'Review', defaults.feedback, {style:session?.style ?? defaults.style, title:session?.role === role ? session.job : undefined});
  ready();
}

// Check the microphone before the first question, so a permission prompt never uses answer time.
let micCheck;
function closeMicCheck() {
  if (!micCheck) return;
  micCheck.stopMeter?.();
  micCheck.stream?.getTracks().forEach(track=>track.stop());
  micCheck = null;
}
const micErrors = {
  NotAllowedError:'Microphone access is blocked. Select the icon beside the web address, allow the microphone, then choose Check again.',
  NotFoundError:'No microphone was found. Connect one, then choose Check again.',
  NotReadableError:'Another app is using the microphone. Close it, then choose Check again.'
};
async function checkMic() {
  closeMicCheck();
  const check = micCheck = {};
  const status = $('#mic-status'), box = $('#mic-check');
  const show = (state, text) => { if (micCheck === check && status) { box.dataset.state = state; status.textContent = text; } };
  $('#mic-again').hidden = true;
  if (!canListen || !navigator.mediaDevices?.getUserMedia) {
    session.voice = false;
    show('error','This browser cannot turn speech into text. Use Chrome, Edge or Safari to answer by voice, or type your answers here.');
    return;
  }
  show('waiting','Allow the microphone when your browser asks.');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    if (micCheck !== check) { stream.getTracks().forEach(track=>track.stop()); return; }
    check.stream = stream;
    show('ready','Microphone connected. Say a few words to test it.');
    check.stopMeter = meter(stream, level => {
      const bar = $('#mic-level');
      if (bar) bar.style.transform = `scaleX(${level})`;
      if (level > .12 && !check.heard) { check.heard = true; show('heard','Your microphone is working.'); }
    });
  } catch (error) {
    if (micCheck !== check) return;
    show('error',micErrors[error.name] ?? 'The microphone could not start. Choose Check again.');
    $('#mic-again').hidden = false;
  }
}
function ready() {
  const toggle = (id, on, enabled, title, text) => `<label class="switch-row"><span><b>${title}</b><small>${text}</small></span>
    <input type="checkbox" class="switch" id="${id}" ${on ? 'checked' : ''} ${enabled ? '' : 'disabled'}></label>`;
  const minutes = Math.ceil(session.questions.reduce((sum,q)=>sum+q.timeSec,0)/60);
  const summary = session.role+' · '+session.round+' · '+session.questions.length+' question'+(session.questions.length === 1 ? '' : 's')+' · up to '+minutes+' min'
    +(session.style === 'Standard' ? '' : ' · '+session.style+' interviewer');
  if (session.practical) {
    const coding = session.questions[0].kind === 'coding';
    page('ready','Ready to start?',summary,`<section class="panel ready-panel"><h2>${coding ? 'How the coding round works' : 'How the aptitude round works'}</h2>
      <ul class="how">${(coding ? ['Read the problem, write your solution and choose Run tests as often as you like.', 'Submit code runs extra hidden tests. Your score is the share of tests that pass.', 'Your code runs only on this device. Python and SQL download a free engine the first time.']
        : ['Each question has one right answer and its own timer.', 'Keep paper and a pen ready. There is no penalty for a wrong answer.', 'You will see the full working for every question.']).map(x=>'<li>'+x+'</li>').join('')}</ul>
      <div class="actions"><button class="primary" data-action="start-typing">Start round ${icon('arrow')}</button></div></section>`,session.notice);
    session.notice = '';
    return;
  }
  page('ready','Ready to start?',summary,
    `<section class="panel ready-panel">
      ${session.voice ? `<div id="mic-check" class="mic-check" data-state="waiting">
        <span class="mic-badge">${icon('mic')}</span>
        <div><h2>Microphone check</h2><p id="mic-status" role="status"></p>
        <div class="level" aria-hidden="true"><i id="mic-level"></i></div>
        <button type="button" class="secondary" id="mic-again" data-action="check-mic" hidden>Check again</button></div>
      </div>` : '<p>You can type your answers. The microphone is off.</p>'}
      <div class="switches">
        ${toggle('ready-read',session.read,canSpeak,'Interviewer speaks','Each question is read aloud.')}
        ${session.voice ? toggle('ready-hands',session.handsFree,canListen,'Hands-free','Your answer is submitted after '+options.pause+' seconds of silence.') : ''}
        ${toggle('ready-video',session.video,canVideo,'Camera','See yourself and get body-language feedback. Video stays on this device.')}
      </div>
      <div class="actions">${session.voice ? '<button class="link" data-action="start-typing">Type my answers instead</button>' : ''}
      <button class="primary" data-action="${session.voice ? 'start-voice' : 'start-typing'}">Start interview ${icon('arrow')}</button></div>
    </section>`, session.notice);
  session.notice = '';
  if (session.voice) checkMic();
}

function interviewerTile() {
  const face = loadFace();
  return `<figure class="tile interviewer-tile">${face ? photoInterviewer(face) + '<figcaption>ZapInterview AI</figcaption>' : interviewer()}</figure>`;
}

function starHelper() {
  return `<details class="star-helper"><summary>Tip: use the STAR method ${icon('down')}</summary>
    <dl><div><dt>Situation</dt><dd>Where and when it happened</dd></div>
    <div><dt>Task</dt><dd>Your goal or responsibility</dd></div>
    <div><dt>Action</dt><dd>The steps you took</dd></div>
    <div><dt>Result</dt><dd>The outcome, with a number if you can</dd></div></dl></details>`;
}

function difficultyTag(question) {
  const d = question.difficulty ?? 2;
  const label = d <= 1 ? 'Easy' : d >= 3 ? 'Hard' : 'Medium';
  const moved = question === session.questions[session.index] && session.moved;
  return `<span class="diff-tag diff-${label.toLowerCase()}">${label}</span>${moved ? `<span class="small moved">${moved === 'harder' ? 'Stepping up' : 'Stepping down'}</span>` : ''}`;
}

function finishOption(followUpPossible = false) {
  if (!canFinishEarly(session, followUpPossible)) return '';
  return `<label class="check-row finish-option">
    <input type="checkbox" id="finish-after" aria-describedby="finish-hint">
    <span>Finish after this question</span>
  </label>
  <p id="finish-hint" class="muted small">Submit or skip this question to see your report. Remaining questions won't affect your score.</p>`;
}

function questionPanel(question) {
  const control = (action, name, text, attributes = '') => `<button class="control" data-action="${action}" ${attributes}>${icon(name)}<span>${text}</span></button>`;
  return `<section class="panel interview-panel">
    <div class="row question-meta"><span>${esc(question.category)}${question.repeat ? ' · Practice again' : ''} ${difficultyTag(question)}</span>
      <span class="timer" role="timer">${icon('clock')}<span id="remaining">${time(question.timeSec)}</span></span></div>
    <progress max="${question.timeSec}" value="${question.timeSec}" aria-label="Time remaining"></progress>
    <div class="call" ${session.video ? '' : 'hidden'}>
      ${interviewerTile()}
      <figure class="tile you-tile"><video id="cam" autoplay muted playsinline aria-label="Your camera"></video>
        <figcaption>You</figcaption>
        <div id="cam-live" class="cam-live" aria-hidden="true"><span data-k="eye">Eye contact</span><span data-k="centre">Centred</span><span data-k="light">Lighting</span></div>
      </figure>
      <p id="cam-status" class="muted small cam-status" role="status">Starting camera…</p>
    </div>
    ${turn.lead ? `<p class="lead muted">${esc(turn.lead)}</p>` : ''}
    <h2 id="prompt" class="prompt">${esc(question.q)}</h2>
    ${question.behavioural ? starHelper() : ''}
    <div class="answer" data-state="idle">
      <div class="answer-head"><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        <strong id="voice-state" role="status"></strong><span id="countdown" aria-hidden="true"></span><span id="method" class="method-slot"></span><span id="word-count">0 words</span></div>
      <p id="captions" class="captions" ${session.voice ? '' : 'hidden'}></p>
      <label for="answer" class="sr-only">Your answer</label>
      <textarea rows="5" id="answer" aria-describedby="prompt mic-notice" placeholder="Type your answer here…" ${session.voice ? 'hidden' : ''}></textarea>
      <p class="muted small" id="mic-notice" role="status">${canListen ? '' : 'Voice answers need Chrome, Edge or Safari. You can type your answer here.'}</p>
    </div>
    ${finishOption(mayFollowUp(question))}
    <div class="controls">
      ${control('mic','mic','Mute',canListen ? '' : 'disabled')}
      ${control('repeat','repeat','Repeat',canSpeak ? '' : 'disabled')}
      ${control('type','keyboard','Type',canListen ? '' : 'disabled')}
      ${control('camera','camera',session.video ? 'Camera off' : 'Camera on',canVideo ? '' : 'disabled')}
      ${control('skip','skip','Skip')}
      <button class="primary" data-action="submit">Submit answer ${icon('arrow')}</button></div>
  </section>`;
}

function askPractical(question) {
  playback = null;
  const current = turn = {question, started:null, submitted:false};
  page('interview','Question '+(session.index+1)+' of '+session.questions.length,session.role+' · '+session.round,practicalPanel(question,difficultyTag(question),finishOption()),session.notice);
  main.classList.toggle('coding',question.kind === 'coding');
  session.notice = '';
  mountEditor(current);
  startTimer(current);
}
async function submitPractical(current, skip, expired, finish, checkbox) {
  current.finalising = true;
  const seconds = Math.min(current.question.timeSec,(performance.now()-current.started)/1000);
  const buttons = [...main.querySelectorAll('button')];
  buttons.forEach(b=>{b.disabled=true;});
  $('#mic-notice').textContent = current.question.kind === 'coding' && !skip ? 'Running every test…' : '';
  const marked = await mark(current,skip,expired);
  if (turn !== current) return;
  current.finalising = false;
  if (marked.notice) {
    if (checkbox) checkbox.disabled = false;
    buttons.forEach(b=>{b.disabled=false;});
    $('#mic-notice').textContent = marked.notice;
    return;
  }
  current.submitted = true;
  clearInterval(current.interval);
  turn = null;
  const result = {question:current.question, expired, method:null, covered:[], missed:[], scores:{}, delivery:{seconds:Math.round(seconds),limit:current.question.timeSec}, ...marked};
  session.results[session.index] = bestAttempt(session.results[session.index],result);
  if (finish) return finishSession();
  if (session.feedback === 'end' || (skip && !expired)) advance();
  else showFeedback(result);
}

function ask() {
  playback?.dispose();
  if (session.questions[session.index].kind) return askPractical(session.questions[session.index]);
  playback = answerAudio(showPlayback, stream => {
    const current = turn;
    current?.stopMeter?.();
    if (current) current.stopMeter = meter(stream, level => $('.answer')?.style.setProperty('--level',level.toFixed(2)));
  });
  const question = session.questions[session.index];
  const current = turn = {question, lead:question.followUp ? '' : opening(session.style,session.index), spokenWords:0, speechSeconds:0, spoken:false, typed:false, started:null, submitted:false};
  page('interview', (question.followUp ? 'Follow-up · ' : '') + 'Question '+ (session.index+1)+' of '+session.questions.length,
    session.role+' · '+session.round, questionPanel(question), session.notice);
  session.notice = '';
  if (session.video) startVideo(current);
  if (session.read) readQuestion(current);
  else beginAnswer(current);
}

const states = {asking:'Interviewer is speaking', listening:'Listening. Speak when you are ready.', muted:'Microphone is muted',
  typing:'Your answer', reviewing:'Reviewing your answer…'};
function setState(state) {
  const box = $('.answer');
  if (!box) return;
  box.dataset.state = state;
  $('#voice-state').textContent = states[state];
  $('.call')?.classList.toggle('talking',state === 'asking');
  $('.call')?.classList.toggle('listening',state === 'listening');
  const on = state === 'listening';
  const mic = $('[data-action="mic"]');
  mic.innerHTML = icon(on || state === 'asking' ? 'mic' : 'micOff')+'<span>'+(on ? 'Mute' : state === 'asking' ? 'Answer now' : 'Unmute')+'</span>';
  mic.hidden = state === 'typing';
  $('[data-action="type"]').innerHTML = icon(session.voice ? 'keyboard' : 'mic')+'<span>'+(session.voice ? 'Type' : 'Use voice')+'</span>';
  $('#captions').hidden = state === 'typing';
  $('#answer').hidden = state !== 'typing';
}
// The last three seconds of silence are counted down, so a hands-free submission is never a surprise.
function countdown(current, silence) {
  clearInterval(current.countdown);
  const label = $('#countdown');
  if (label) label.textContent = '';
  if (!silence || turn !== current) return;
  const end = performance.now() + silence;
  current.countdown = setInterval(() => {
    const left = Math.ceil((end - performance.now()) / 1000);
    if (turn !== current || left <= 0) { clearInterval(current.countdown); return; }
    if (left <= 3) $('#countdown').textContent = `Submitting in ${left}. Keep talking to continue.`;
  },200);
}
function beginAnswer(current) {
  startTimer(current);
  if (session.voice) openMic();
  else { setState('typing'); $('#answer').focus({preventScroll:true}); }
}

function readQuestion(current) {
  setState('asking');
  // The opening remark is said once. Repeat reads the question only.
  const text = [current.lead,current.question.q].filter(Boolean).join(' ');
  current.lead = '';
  // A missing local voice can complete synchronously, before speak returns its stop function.
  current.stopReading = speak(text, notice => queueMicrotask(() => {
    current.stopReading = null;
    if (turn !== current || current.submitted) return;
    if (notice) $('#mic-notice').textContent = notice;
    if (!current.mic) beginAnswer(current);
  }), current.question.personal || current.question.generated, {...styleOf(session.style), accent:options.accent});
}
function repeatQuestion() {
  const current = turn;
  if (!current || current.submitted || current.finalising || current.stopReading) return;
  // Pause the microphone, so the interviewer's voice is not added to the answer.
  muteMic().then(()=>{ if (turn === current && !current.submitted && !current.stopReading) readQuestion(current); });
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
  $('#method').innerHTML = methodTag(answerMethod(turn));
}

function muteMic() {
  playback.stop();
  turn.stopMeter?.();
  return turn.mic?.stop() ?? Promise.resolve();
}
function toggleMic() {
  const current = turn;
  if (!canListen || !current || current.submitted || current.finalising) return;
  if (current.mic) muteMic();
  else if (current.stopReading) current.stopReading();
  else openMic();
}
async function toggleTyping() {
  const current = turn;
  if (!current || current.submitted || current.finalising) return;
  if (!session.voice) {
    session.voice = true;
    if (current.stopReading) current.stopReading();
    else openMic();
    return;
  }
  session.voice = false;
  if (current.stopReading) { current.stopReading(); return; }
  await muteMic();
  if (turn !== current || current.submitted) return;
  setState('typing');
  $('#answer').focus();
}

function openMic() {
  const current = turn;
  if (!canListen || !current || current.mic || current.submitted) return;
  startTimer(current);
  const answer = $('#answer'), captions = $('#captions');
  const prefix = answer.value.trim();
  $('#mic-notice').textContent = '';
  setState('listening');
  const show = () => { captions.textContent = answer.value; captions.scrollTop = captions.scrollHeight; };
  show();
  const onText = text => {
    if (turn !== current) return;
    if (text.trim()) {
      current.spoken = true;
      $('#mic-notice').textContent = '';
    }
    answer.value = [prefix,text].filter(Boolean).join(' ');
    show();
    updateWords();
  };
  function onEnd({seconds=0,text='',auto,notice}) {
    if (turn !== current) return;
    playback.stop();
    current.stopMeter?.();
    countdown(current,0);
    current.mic = null;
    current.speechSeconds += seconds;
    current.spokenWords += countWords(text);
    if (current.submitted || current.finalising) return;
    if (notice) {
      session.voice = false;
      setState('typing');
      $('#mic-notice').textContent = notice;
    } else setState('muted');
    if (auto) submit();
  }
  try {
    playback.start();
    current.mic = listen({onText, onEnd, onQuiet:ms=>countdown(current,ms),
      onUnclear:()=>{ if (turn === current) $('#mic-notice').textContent = 'I can hear you, but I cannot make out the words. Move closer to the microphone, or choose Type.'; }, silence:options.pause*1000,
      language:options.language, handsFree:()=>session.handsFree});
  }
  catch { onEnd({notice:'The microphone is unavailable. You can type your answer.'}); }
}

// Limiting follow-ups (one for every three questions by default) keeps the interview close to its planned length.
const mayFollowUp = question => options.followUp && !question.followUp
  && ((options.key && !session.offline) || canFollowUpOffline(question, options.language))
  && session.followUps < Math.ceil(session.questions.filter(q=>!q.followUp).length / styleOf(session.style).every);

async function submit(skip = false, expired = false) {
  const current = turn;
  if (!current || current.submitted || current.finalising) return;
  const checkbox = $('#finish-after');
  const finish = checkbox?.checked;
  if (checkbox) checkbox.disabled = true;
  if (current.question.kind) return submitPractical(current,skip,expired,finish,checkbox);
  const input = $('#answer');
  if (current.mic) {
    current.finalising = true;
    playback.stop();
    await current.mic.stop();
    if (turn !== current) return;
    current.finalising = false;
  }
  if (!skip && !expired && !input.value.trim()) {
    if (checkbox) checkbox.disabled = false;
    if (session.voice) setState('muted');
    $('#mic-notice').textContent = session.voice ? 'No speech was heard yet. Unmute and answer, or choose Skip.' : 'Type an answer or choose Skip.';
    if (!session.voice) input.focus();
    return;
  }
  current.submitted = true;
  const {question, started} = current;
  const seconds = started === null ? 0 : Math.min(question.timeSec, (performance.now()-started)/1000);
  clearInterval(current.interval);
  countdown(current,0);
  current.stopMeter?.();
  current.stopReading?.();
  setState('reviewing');
  input.readOnly = true;
  main.querySelectorAll('button, input').forEach(el=>{el.disabled=true;});
  const answer = skip ? '' : input.value.trim();
  const metrics = delivery(answer,seconds,question.timeSec,skip ? 0 : current.speechSeconds,skip ? 0 : current.spokenWords,options.pace);
  const body = answer && session.video ? camera?.finish() : null;
  const record = {question, answer, delivery:metrics, skipped:!answer, expired, method:answer ? answerMethod(current) : null, ...(body ? {body} : {})};
  let feedback;
  if (answer && options.key && !session.offline) {
    $('#mic-notice').innerHTML = 'Reviewing your answer… <button class="link" data-action="offline">Use offline scoring now</button>';
    const request = requestOptions();
    try {
      feedback = await assess(question,answer,!finish && mayFollowUp(question),request);
      session.misses = 0;
    } catch (err) {
      if (turn !== current) return;
      if (!request.signal.aborted) missed(err);
    }
    if (turn !== current) return;
    pending = null;
  }
  turn = null;
  const result = {...record,...(feedback ?? offlineScore(question,answer,options.language))};
  if (!finish && !feedback && mayFollowUp(question)) result.followUp = offlineFollowUp(question,result,options.language,session.style,styleOf(session.style).probeBelow);
  if (finish) delete result.followUp;
  if (result.followUp) { session.followUp = result.followUp; session.followUps++; }
  session.results[session.index] = bestAttempt(session.results[session.index],result);
  if (finish) return finishSession();
  if (session.feedback === 'end') advance(Boolean(result.followUp));
  else if (result.skipped && !expired) advance();
  else showFeedback(result);
}

function showPlayback() {
  const player = $('#playback');
  if (!player || !playback?.urls.length) return;
  player.innerHTML = `<h3 id="listen-label">Listen to your answer</h3>
    ${playback.urls.map(url=>`<audio controls aria-labelledby="listen-label" src="${esc(url)}"></audio>`).join('')}`;
}

function showFeedback(result) {
  const last = session.index === session.questions.length-1;
  const attempt = attemptLabel(session.results[session.index],result);
  const notice = [result.expired?'Time\'s up. Your current answer was submitted.':'',session.notice].filter(Boolean).join(' ');
  session.notice = '';
  page('feedback', 'Answer feedback', 'Question '+(session.index+1)+' of '+session.questions.length+' · '+(session.practical ? (result.skipped ? 'Skipped' : result.mode) : result.mode+' scoring'),
    `<section class="panel feedback-panel">
      <div class="feedback-head"><div><h2>${esc(result.question.q)}</h2>${result.method ? `<p class="answered">Answer given: ${methodTag(result.method)}</p>` : ''}</div><strong>${result.score}<small> / 10</small></strong></div>
      ${attempt ? `<p class="attempts">${esc(attempt)}</p>` : ''}
      <div id="playback"></div>
      ${review(result)}
      ${result.followUp ? `<div class="follow"><h3>Optional follow-up</h3><p>${esc(result.followUp.q)}</p><button data-action="follow" class="secondary">Answer follow-up</button></div>` : ''}
      <div class="actions"><button class="secondary" data-action="again">Try again</button>
      ${last ? '' : `<button class="secondary" data-action="finish">Finish &amp; see report</button>`}
      <button class="primary" data-action="next">${last?'View report':'Next question'} ${icon('arrow')}</button></div>
    </section>`,notice);
  showPlayback();
  announce([notice,attempt || 'Score '+result.score+' out of ten.', session.practical ? '' : result.note || 'Missed points. '+(result.missed.join(', ')||'None')].join(' '));
}

function finishSession() {
  finishAfterCurrent(session);
  advance();
}

function advance(followUp = false) {
  if (followUp) session.questions.splice(session.index+1,0,session.followUp);
  session.moved = '';
  if (!followUp && session.adaptive) session.level = nextLevel(session.level,session.results);
  session.index++;
  if (!followUp && session.adaptive) session.moved = adapt(session,session.index);
  if (session.index < session.questions.length) ask();
  else {
    playback?.dispose();
    closeRunner();
    session.date = Date.now();
    let notice = session.offlineReason || session.notice;
    try { saveSession(session); }
    catch { notice = [notice,'History could not be saved. Download your report to keep a copy.'].filter(Boolean).join(' '); }
    page('report-page','Interview report', session.role+' · '+session.round, report(session),notice);
  }
}

function exitSession() {
  playback?.dispose();
  closeRunner();
  if (turn) {
    const old = turn;
    turn = null;
    clearInterval(old.interval);
    clearInterval(old.countdown);
    old.stopMeter?.();
    old.stopReading?.();
    old.mic?.stop();
  }
  pending?.abort();
  pending = null;
  home();
}

function toggleCamera() {
  if (!turn || turn.submitted) return;
  session.video = !session.video;
  if (!session.video) closeCamera();
  const button = $('[data-action="camera"] span');
  button.textContent = session.video ? 'Camera off' : 'Camera on';
  $('.call').hidden = !session.video;
  if (session.video) {
    $('#cam-status').textContent = 'Starting camera…';
    startVideo(turn);
  } else announce('Camera is off.');
}

const actions = {
  home: () => busy() ? actions.exit() : home(),
  history: historyPage, learn:()=>learnPage(), settings:openSettings, close:()=>settings.close(),
  'remove-key':()=>{prefs.key.value='';prefs.key.focus();},
  'clear-face':()=>{clearFace();showFace('Photo removed. The ZapInterview AI tile is back.');$('#face-file').focus();},
  'check-mic':checkMic,
  'start-voice':()=>ask(),
  'start-typing':()=>{ session.voice = false; ask(); },
  mic:toggleMic, type:toggleTyping, repeat:repeatQuestion, camera:toggleCamera, skip:()=>submit(true), submit:()=>submit(),
  'run-code':async ()=>{
    const current = turn, button = $('[data-action="run-code"]');
    if (!current || current.finalising) return;
    button.disabled = true;
    await runExamples(current);
    if (!current.finalising) button.disabled = false;
  },
  again:ask, next:()=>advance(), follow:()=>advance(true),
  // Long sessions (for example 500 questions) can stop after any answer and still get a full report.
  finish:finishSession,
  offline:()=>{
    pending?.abort();
    session.offline = true;
    if (view === 'loading') { pending = null; ready(); }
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
  if (event.target.id !== 'answer' || !turn) return;
  // Clearing the box removes the earlier words, so only what is entered next decides the label.
  turn.typed = Boolean(event.target.value.trim());
  if (!turn.typed) turn.spoken = false;
  startTimer(turn);
  updateWords();
});
prefs.provider.addEventListener('change',providerChange);
main.addEventListener('change',event=>{
  const input = event.target;
  if (input.id === 'history-role' || input.id === 'history-measure')
    $('#comparison').innerHTML = comparison(loadProgress().history, {role:$('#history-role').value, measure:$('#history-measure').value});
  else if (input.id === 'ready-read') session.read = input.checked;
  else if (input.id === 'ready-hands') session.handsFree = input.checked;
  else if (input.id === 'ready-video') {
    session.video = input.checked;
    if (input.checked) preloadTracking();
  } else if (input.id === 'video-mode') {
    saved = {...saved, video:input.checked};
    options = {...options, video:input.checked};
    if (input.checked) preloadTracking();
    try { saveSettings(saved); } catch { /* The choice still applies to this visit. */ }
  }
});
// Refreshing or closing the tab would lose the answers, so let the browser ask first.
window.addEventListener('beforeunload',event=>{ if (view === 'interview' || view === 'feedback') event.preventDefault(); });
window.addEventListener('pagehide',()=>{setupForm?.dispose(); closeMicCheck(); if (busy()) exitSession();});
home();
findShared();
