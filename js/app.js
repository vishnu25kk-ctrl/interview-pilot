import {selectQuestions} from '../data/questions.js';
import {assess, tailor} from './ai.js';
import {countWords, delivery, offlineScore} from './scoring.js';
import {canListen, canSpeak, listen, speak} from './speech.js';
import {loadSettings, saveSettings, loadProgress, saveSession, clearProgress, weakThreshold} from './storage.js';
import {setup, progress, roles, levels} from './setup.js';
import {review, report, download} from './report.js';
import {escapeHTML as esc, icon, time} from './ui.js';

const $ = selector => document.querySelector(selector);
const main = $('#main');
const settings = $('#settings');
const prefs = $('#prefs').elements;
let options = loadSettings();
let config = {role:'bi', level:2, count:8, round:'Technical'};
let session, turn, pending, view, confirmation, planned;
const busy = () => ['interview','feedback','loading'].includes(view);
const announce = text => { $('#live').textContent = text; };

function header() {
  const ai = options.key && !session?.offline;
  $('nav').innerHTML = `<button class="brand" data-action="home">${icon('plane')}InterviewPilot</button>
    ${busy() ? '' : `<div class="tabs">
    <button data-action="home" ${view !== 'history'?'aria-current="page"':''}>Practice</button>
    <button data-action="history" ${view === 'history'?'aria-current="page"':''}>${icon('history')}History</button></div>`}
    <span class="mode ${ai?'ai':''}"><span class="dot"></span>${ai?'AI':'Offline'} scoring</span>
    ${busy() ? '<button data-action="exit" class="settings-link">Exit interview</button>' :
      '<button class="settings-link" data-action="settings" aria-label="Settings">'+icon('gear')+'<span>Settings</span></button>'}`;
}

function page(name, title, subtitle, body, notice = '') {
  view = name;
  header();
  document.title = 'InterviewPilot · ' + title;
  main.className = name;
  main.innerHTML = `<div class="hero"><div class="wrap"><h1 tabindex="-1">${esc(title)}</h1>
    <p>${esc(subtitle)}</p></div></div>
    <div class="wrap content">
    <p class="notice" role="status" ${notice ? '' : 'hidden'}>${esc(notice)}</p>${body}</div>`;
  window.scrollTo(0,0);
  $('h1').focus({preventScroll:true});
  announce(notice);
}

function home() {
  session = null;
  page('practice', 'Set up your interview', 'Choose your role and customise your practice session.', setup(config));
  refreshSetup();
}
function historyPage() {
  session = null;
  page('history', 'Interview history', 'Track your scores and revisit questions that need practice.', progress());
}
function refreshSetup() {
  const form = new FormData($('#setup'));
  const role = form.get('role'), experience = form.get('experience');
  config = {role, title:roles[role][0], level:levels.indexOf(experience)+1, experience,
    count:Number(form.get('count')), round:form.get('round')};
  planned = selectQuestions(config);
  const minutes = Math.ceil(planned.reduce((total,q)=>total+q.timeSec,0)/60);
  $('#duration').textContent = 'About ' + minutes + ' min';
  $('#round-info').hidden = role !== 'hr' || config.round === 'HR';
  $('#round-info').textContent = 'Technical questions for this track cover Power BI, SQL and data engineering.';
  $('#tailor-info').innerHTML = options.key
    ? 'Starting sends this text to your AI provider for tailored questions. Remove personal details. The text is not saved.'
    : 'Tailoring needs an API key in <button type="button" class="link" data-action="settings">Settings</button>. Without a key you’ll practise with built-in questions.';
}

function providerChange() {
  const gemini = prefs.provider.value === 'gemini';
  prefs.key.value = prefs.provider.value === options.provider ? options.key : '';
  $('#key-link').href = gemini ? 'https://aistudio.google.com/apikey' : 'https://platform.openai.com/api-keys';
  $('#key-link').textContent = gemini ? 'Get a Gemini key ↗' : 'Get an OpenAI key ↗';
}
function openSettings() {
  prefs.provider.value = options.provider;
  providerChange();
  for (const key of ['read','handsFree','followUp']) prefs[key].checked = options[key];
  $('#settings-error').textContent = '';
  settings.showModal();
}
settings.addEventListener('close', () => { prefs.key.value = ''; });
$('#prefs').addEventListener('submit', event => {
  event.preventDefault();
  const updated = {provider:prefs.provider.value, key:prefs.key.value.trim(), read:prefs.read.checked,
    handsFree:prefs.handsFree.checked, followUp:prefs.followUp.checked};
  try { saveSettings(updated); }
  catch { $('#settings-error').textContent = 'Browser storage is unavailable. Enable it to save settings.'; return; }
  options = updated;
  settings.close();
  if (session) session.offline = false;
  header();
  if (view === 'practice') refreshSetup();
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

function begin(questions, role = config.title, round = config.round) {
  session = {questions, role, round, results:[], index:0, offline:false, followUpUsed:false, notice:'', ...voicePreferences()};
}
function voicePreferences() {
  return {read:canSpeak && options.read, handsFree:canListen && options.handsFree};
}
function fallback(error) {
  session.offline = true;
  session.notice = error.message + ' Switched to offline scoring for this interview.';
}
function requestOptions() {
  pending = new AbortController();
  return {key:options.key, provider:options.provider, signal:pending.signal};
}

async function start() {
  const resume = $('#resume').value.trim(), job = $('#job').value.trim();
  begin(planned);
  if (resume || job) {
    if (options.key) {
      page('loading','Preparing your interview',config.title,
        '<div class="panel empty"><p role="status">Creating questions from your resume and job description…</p><button class="secondary" data-action="offline">Use built-in questions now</button></div>');
      const request = requestOptions();
      try {
        const tailored = await tailor(config, resume, job, request);
        if (request.signal.aborted) return;
        session.questions = tailored;
      } catch (err) {
        if (request.signal.aborted) return;
        fallback(err);
      }
      pending = null;
    } else session.notice = 'No API key saved. Using built-in questions without sending your text.';
  }
  ask();
}

function retry(questions, role) {
  begin(questions, role, 'Review');
  ask();
}

function questionPanel(question) {
  return `<section class="panel interview-panel">
    <div class="row question-meta"><span>${esc(question.category)}</span>
      <span class="timer" role="timer">${icon('clock')}<span id="remaining">${time(question.timeSec)}</span></span></div>
    <progress max="${question.timeSec}" value="${question.timeSec}" aria-label="Time remaining"></progress>
    <div class="prompt">
      <div class="orb" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <h2 id="prompt">${esc(question.q)}</h2>
    </div>
    <div class="options inline-options">
      <label><input type="checkbox" id="read" ${session.read?'checked':''} ${canSpeak?'':'disabled'}>Read aloud</label>
      <label><input type="checkbox" id="hands" ${session.handsFree?'checked':''} ${canListen?'':'disabled'}>Hands-free · submit after 4s of silence</label>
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
  const question = session.questions[session.index];
  const current = turn = {question, spokenWords:0, speechSeconds:0, started:null, submitted:false};
  page('interview', (question.followUp ? 'Follow-up · ' : '') + 'Question '+ (session.index+1)+' of '+session.questions.length,
    session.role+' · '+session.round, questionPanel(question), session.notice);
  session.notice = '';
  if (session.read) readQuestion(current);
  else startTimer(current);
}

function readQuestion(current) {
  $('.orb').classList.add('active');
  current.stopReading = speak(current.question.q, notice => {
    if (turn !== current || current.submitted) return;
    $('.orb').classList.remove('active');
    if (notice) $('#mic-notice').textContent = notice;
    startTimer(current);
  });
}
function startTimer(current) {
  if (current.started !== null || current.submitted) return;
  const limit = current.question.timeSec;
  current.started = performance.now();
  current.interval = setInterval(() => {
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
  if (current.mic) { current.mic.stop(); return; }
  current.stopReading?.();
  startTimer(current);
  const answer = $('#answer'), button = $('[data-action="mic"]');
  const prefix = answer.value.trimEnd();
  answer.readOnly = true;
  $('#mic-notice').textContent = 'Listening… Stop the mic to edit.';
  $('.orb').classList.add('active');
  button.innerHTML = icon('stop')+'Stop mic';
  const onText = text => {
    if (turn !== current) return;
    answer.value = [prefix,text].filter(Boolean).join(' ');
    answer.scrollTop = answer.scrollHeight;
    updateWords();
  };
  function onEnd({seconds=0,text='',auto,notice}) {
    if (turn !== current) return;
    current.mic = null;
    current.speechSeconds += seconds;
    current.spokenWords += countWords(text);
    answer.readOnly = current.submitted;
    button.innerHTML = icon('mic')+'Start mic';
    $('.orb').classList.remove('active');
    $('#mic-notice').textContent = notice || 'Microphone stopped. You can edit your answer.';
    if (auto && !current.submitted) submit();
  }
  try { current.mic = listen({onText, onEnd, handsFree:()=>session.handsFree}); }
  catch { onEnd({notice:'Microphone unavailable. You can type your answer.'}); }
}

async function submit(skip = false, expired = false) {
  const current = turn;
  if (!current || current.submitted || current.finalising) return;
  const input = $('#answer');
  if (current.mic) {
    current.finalising = true;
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
  const record = {question, answer, delivery:metrics, skipped:!answer, expired};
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
  const result = {...record,...(feedback ?? offlineScore(question,answer))};
  session.results.push(result);
  if (result.skipped && !expired) advance();
  else showFeedback(result);
}

function showFeedback(result) {
  const last = session.index === session.questions.length-1;
  const notice = [result.expired?'Time’s up. Your current answer was submitted.':'',session.notice].filter(Boolean).join(' ');
  session.notice = '';
  if (result.followUp) session.followUpUsed = true;
  page('feedback', 'Answer feedback', 'Question '+(session.index+1)+' of '+session.questions.length+' · '+result.mode+' scoring',
    `<section class="panel feedback-panel">
      <div class="feedback-head"><h2>${esc(result.question.q)}</h2><strong>${result.score}<small> / 10</small></strong></div>
      ${review(result)}
      ${result.followUp ? `<div class="follow"><h3>Optional follow-up</h3><p>${esc(result.followUp.q)}</p><button data-action="follow" class="secondary">Answer follow-up</button></div>` : ''}
      <div class="actions"><button class="primary" data-action="next">${last?'View report':'Next question'} ${icon('arrow')}</button></div>
    </section>`,notice);
  announce([notice,'Score '+result.score+' out of ten.', 'Missed points. '+(result.missed.join(', ')||'None')].join(' '));
}

function advance(followUp = false) {
  if (followUp) session.questions.splice(session.index+1,0,session.results.at(-1).followUp);
  session.index++;
  if (session.index < session.questions.length) ask();
  else {
    session.date = Date.now();
    let notice = '';
    try { saveSession(session); }
    catch { notice = 'History could not be saved. Download your report to keep a copy.'; }
    page('report-page','Interview report', session.role+' · '+session.round, report(session),notice);
  }
}

function exitSession() {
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
  history: historyPage, settings:openSettings, close:()=>settings.close(),
  'remove-key':()=>{prefs.key.value='';prefs.key.focus();},
  sample:()=>{
    $('#resume').value = 'Analytics graduate. Built a sales dashboard with Power BI, cleaned monthly CSV files in Power Query and wrote SQL to compare product trends.';
    $('#job').value = 'Build self-service reports, validate metrics, explain trends to stakeholders and improve refresh performance.';
  },
  mic:toggleMic, skip:()=>submit(true), submit:()=>submit(),
  next:()=>advance(), follow:()=>advance(true),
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

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.dataset.action) actions[button.dataset.action]();
  if (button.dataset.toggle !== undefined) {
    const row = document.getElementById(button.getAttribute('aria-controls'));
    row.hidden = !row.hidden;
    button.setAttribute('aria-expanded',String(!row.hidden));
  }
});
main.addEventListener('submit',event=>{event.preventDefault();start();});
main.addEventListener('input',event=>{
  if (event.target.id === 'answer') {turn.stopReading?.(); startTimer(turn); updateWords();}
});
prefs.provider.addEventListener('change',providerChange);
main.addEventListener('change',event=>{
  const input = event.target;
  if (view === 'practice' && input.type === 'radio') {
    if (input.name === 'role') {
      if (input.value === 'hr') $('#setup').elements.round.value = 'HR';
      else if (config.role === 'hr') $('#setup').elements.round.value = 'Technical';
    }
    refreshSetup();
  } else if (input.id === 'read') {
    session.read = input.checked;
    if (!input.checked) turn.stopReading?.();
    else if (!turn.mic) readQuestion(turn);
  } else if (input.id === 'hands') {
    session.handsFree = input.checked;
    turn.mic?.armSilence();
  }
});
window.addEventListener('pagehide',()=>{if (busy()) exitSession();});
home();
