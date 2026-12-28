const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const canListen = Boolean(Recognition);
export const canSpeak = Boolean(globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance);

export const languages = {
  'en-IN':'English (India)', 'en-US':'English (US)', 'en-GB':'English (UK)',
  'hi-IN':'Hindi', 'ta-IN':'Tamil', 'te-IN':'Telugu', 'kn-IN':'Kannada',
  'ml-IN':'Malayalam', 'mr-IN':'Marathi', 'bn-IN':'Bengali'
};
export const defaultLanguage = 'en-IN';
export const nonEnglish = code=>code && !code.startsWith('en-') && languages[code];

// Each mic run is a separate playable clip. Never wait for permission or a
// recorder event to submit the transcript, and discard late events on exit.
export function answerAudio(onClip) {
  const urls = [];
  let active, disposed = false;
  const release = stream=>stream.getTracks().forEach(track=>track.stop());

  async function start() {
    if (disposed || active || !globalThis.MediaRecorder || !navigator.mediaDevices?.getUserMedia) return;
    const run = active = {};
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (active !== run) { release(stream); return; }
      run.stream = stream;
      const recorder = run.recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = event=>{ if (!disposed && event.data.size) chunks.push(event.data); };
      recorder.onstop = ()=>{
        if (active === run) stop();
        if (disposed || !chunks.length) return;
        const url = URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType || chunks[0].type}));
        urls.push(url);
        onClip(url);
      };
      recorder.onerror = ()=>{ if (active === run) stop(); };
      recorder.start();
    } catch { if (active === run) stop(); }
  }
  function stop() {
    const run = active;
    active = null;
    if (!run?.stream) return;
    try { if (run.recorder?.state === 'recording') run.recorder.stop(); }
    catch { /* The browser may already have stopped capture. */ }
    release(run.stream);
  }
  function dispose() {
    disposed = true;
    stop();
    urls.forEach(url=>URL.revokeObjectURL(url));
    urls.length = 0;
  }
  return {start,stop,dispose,urls};
}

export function speak(text, onDone, localOnly = false) {
  let ended = false;
  function finish(notice = '') {
    if (ended) return;
    ended = true;
    clearTimeout(watchdog);
    onDone(notice);
  }
  function stop(notice) {
    if (ended) return;
    finish(notice);
    speechSynthesis.cancel();
  }
  // Some browsers suppress synthesis without dispatching an error.
  const watchdog = setTimeout(() => stop('Read aloud is unavailable. The timer has started.'), 4500);
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    if (localOnly) {
      const voice = speechSynthesis.getVoices().find(v=>v.localService && /^en\b/i.test(v.lang));
      if (!voice) {
        finish('No local English voice is available. Read this personalised question on screen.');
        return () => {};
      }
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    utterance.onstart = () => clearTimeout(watchdog);
    utterance.onend = () => finish();
    utterance.onerror = () => finish('Read aloud stopped. You can still answer.');
    speechSynthesis.speak(utterance);
  } catch { finish('Read aloud is unavailable.'); }
  return () => stop();
}

const errors = {
  'not-allowed':'Microphone permission was blocked.',
  'service-not-allowed':'Speech recognition permission was blocked.',
  'audio-capture':'No microphone was detected.',
  network:'The browser could not reach its speech service.',
  'no-speech':'No speech was detected.'
};

// Each recognition run owns its transcript and timers. A late result after stop()
// is allowed to replace its interim words until the browser sends "end".
export function listen({onText, onEnd, language = defaultLanguage, handsFree = () => false, now = () => performance.now(),
  recognition = new Recognition()}) {
  let text = '', first, last, started, quiet, flush, auto = false, done = false, stopping = false;
  let resolve, disconnected = false;
  const ended = new Promise(r => { resolve = r; });
  function finish(notice = '') {
    if (done) return;
    done = true;
    clearTimeout(quiet);
    clearTimeout(flush);
    const seconds = text ? Math.max(.1, ((last ?? now()) - (first ?? started)) / 1000) : 0;
    const result = {text, seconds, auto, notice};
    resolve(result);
    onEnd(result);
  }
  function stop() {
    if (disconnected) finish();
    if (!done && !stopping) {
      stopping = true;
      clearTimeout(quiet);
      flush = setTimeout(() => finish(), 1200);
      try { recognition.stop(); } catch { finish(); }
    }
    return ended;
  }
  function armSilence() {
    clearTimeout(quiet);
    quiet = null;
    if (disconnected && !handsFree()) finish();
    if (!text || stopping || done || !handsFree()) return;
    quiet = setTimeout(() => {
      if (!handsFree()) return;
      auto = true;
      stop();
    }, 4000);
  }
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.onstart = () => { started = now(); };
  recognition.onspeechstart = () => { first ??= now(); clearTimeout(quiet); quiet = null; };
  recognition.onspeechend = () => { if (!stopping) last = now(); armSilence(); };
  recognition.onresult = event => {
    if (done) return;
    text = Array.from(event.results, result => result[0].transcript.trim()).filter(Boolean).join(' ');
    if (!stopping || last === undefined) last = now();
    onText(text);
    armSilence();
  };
  recognition.onerror = event => {
    const message = errors[event.error] ?? 'The microphone stopped.';
    finish(stopping ? '' : message + ' You can type your answer instead.');
  };
  recognition.onend = () => {
    disconnected = true;
    // Some browsers end a continuous run during the silence countdown.
    if (stopping || !text || !handsFree()) finish();
    else if (!quiet) armSilence();
  };
  started = now();
  try { recognition.start(); }
  catch { queueMicrotask(() => finish('The microphone could not start. You can type your answer.')); }
  return {stop, armSilence};
}
