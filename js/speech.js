const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const canListen = Boolean(Recognition);
export const canSpeak = Boolean(globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance);
// Chrome loads its voice list lazily: ask early so the natural voices are ready for question one.
if (canSpeak) try { speechSynthesis.getVoices(); } catch { /* Voices load later. */ }

export const languages = {
  'en-IN':'English (India)', 'en-US':'English (US)', 'en-GB':'English (UK)',
  'hi-IN':'Hindi', 'ta-IN':'Tamil', 'te-IN':'Telugu', 'kn-IN':'Kannada',
  'ml-IN':'Malayalam', 'mr-IN':'Marathi', 'bn-IN':'Bengali'
};
export const defaultLanguage = 'en-IN';
export const nonEnglish = code=>code && !code.startsWith('en-') && languages[code];

// Each mic run is a separate playable clip. Never wait for permission or a
// recorder event to submit the transcript, and discard late events on exit.
export function answerAudio(onClip, onStream = () => {}) {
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
      onStream(stream);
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

// Neural and online voices (Edge "Natural", Chrome "Google", Safari "Premium"/"Enhanced") sound far
// more human than the default robotic voice. Prefer Indian, then US, then any English accent.
export const accents = {auto:'Best available', 'en-IN':'Indian English', 'en-US':'American English', 'en-GB':'British English'};
const hasAccent = (voice, accent) => (voice.lang ?? '').replace('_','-').toLowerCase() === accent.toLowerCase();
export function pickVoice(voices = [], accent = 'auto') {
  const english = voices.filter(v => /^en(?![a-z])/i.test(v.lang ?? ''));
  const rank = v => (hasAccent(v, accent) ? 100 : 0) + (/natural|neural/i.test(v.name) ? 40 : /premium|enhanced|online/i.test(v.name) ? 30 : /google/i.test(v.name) ? 20 : 0)
    + (/en[-_]IN/i.test(v.lang) ? 3 : /en[-_]US/i.test(v.lang) ? 2 : /en[-_]GB/i.test(v.lang) ? 1 : 0);
  return english.sort((a, b) => rank(b) - rank(a))[0] ?? null;
}

// Personal questions stay on the device, so only a local voice may read them.
export function pickLocal(voices, accent = 'auto') {
  const local = voices.filter(v => v.localService && /^en(?![a-z])/i.test(v.lang));
  return local.find(v => hasAccent(v, accent)) ?? local[0];
}

export function speak(text, onDone, localOnly = false, {rate = 0.97, pitch = 1, accent = 'auto'} = {}) {
  let ended = false, limit;
  function finish(notice = '') {
    if (ended) return;
    ended = true;
    clearTimeout(watchdog);
    clearTimeout(limit);
    onDone(notice);
  }
  function stop(notice) {
    if (ended) return;
    finish(notice);
    speechSynthesis.cancel();
  }
  // Some browsers suppress synthesis without dispatching an error.
  const watchdog = setTimeout(() => stop('Read aloud is unavailable. You can start answering.'), 4500);
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    if (localOnly) {
      const voice = pickLocal(speechSynthesis.getVoices(), accent);
      if (!voice) {
        finish('No local English voice is available. Read this personalised question on screen.');
        return () => {};
      }
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      // Prefer the most human-sounding English voice the device has.
      const voice = pickVoice(speechSynthesis.getVoices(), accent);
      if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
    }
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.onstart = () => {
      clearTimeout(watchdog);
      // Browsers sometimes never report the end of a long sentence. Allow ample reading time, then move on.
      if (!ended) limit = setTimeout(() => stop(), 4000 + text.length * 120);
    };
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
  'language-not-supported':'This browser cannot recognise the chosen language.',
  network:'The browser could not reach its speech service.'
};

const fatal = ['not-allowed','service-not-allowed','audio-capture','network','language-not-supported'];

// One answer may span several recognition runs: browsers end a run after a pause or about a
// minute, so it restarts until the candidate stops. In hands-free mode the answer ends after
// `silence` ms without speech. onQuiet(ms) reports that countdown, and onQuiet(0) cancels it.
// A late result after stop() may replace its interim words until the browser sends "end".
export function listen({onText, onEnd, onQuiet = () => {}, onUnclear = () => {}, language = defaultLanguage, handsFree = () => false,
  silence = 4000, now = () => performance.now(), recognition = new Recognition()}) {
  let base = '', text = '', first, last, started, runStart, quiet, flush, restart;
  let auto = false, done = false, stopping = false, shortRuns = 0, unclear = 0, resolve;
  const ended = new Promise(r => { resolve = r; });
  function calm() {
    if (!quiet) return;
    clearTimeout(quiet);
    quiet = null;
    onQuiet(0);
  }
  function finish(notice = '') {
    if (done) return;
    done = true;
    calm();
    clearTimeout(flush);
    clearTimeout(restart);
    const seconds = text ? Math.max(.1, ((last ?? now()) - (first ?? started)) / 1000) : 0;
    const result = {text, seconds, auto, notice};
    resolve(result);
    onEnd(result);
  }
  function stop() {
    if (!done && !stopping) {
      stopping = true;
      calm();
      clearTimeout(restart);
      flush = setTimeout(() => finish(), 1200);
      try { recognition.stop(); } catch { finish(); }
    }
    return ended;
  }
  function armSilence() {
    calm();
    if (!text || stopping || done || !handsFree()) return;
    quiet = setTimeout(() => {
      quiet = null;
      if (!handsFree()) return;
      auto = true;
      stop();
    }, silence);
    onQuiet(silence);
  }
  function run() {
    if (done || stopping) return;
    runStart = now();
    try { recognition.start(); }
    catch { queueMicrotask(() => finish('The microphone could not start. You can type your answer.')); }
  }
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.onspeechstart = () => { first ??= now(); calm(); };
  recognition.onspeechend = () => { if (!stopping) last = now(); armSilence(); };
  recognition.onresult = event => {
    if (done) return;
    shortRuns = 0;
    first ??= now();
    const heard = Array.from(event.results, result => result[0].transcript.trim());
    text = [base, ...heard].filter(Boolean).join(' ');
    if (!stopping || last === undefined) last = now();
    // Some browsers report speech without any words when the audio is too faint or noisy.
    if (text) unclear = 0;
    else if (++unclear === 3) onUnclear();
    onText(text);
    armSilence();
  };
  recognition.onerror = event => {
    if (stopping) finish();
    else if (fatal.includes(event.error)) finish((errors[event.error] ?? 'The microphone stopped.') + ' You can type your answer instead.');
    // "no-speech" and "aborted" are followed by "end", which starts the next run.
  };
  recognition.onend = () => {
    if (done) return;
    if (stopping) { finish(); return; }
    base = text;
    shortRuns = now() - runStart < 1000 ? shortRuns + 1 : 0;
    if (shortRuns > 5) { finish('The microphone keeps stopping. Close other apps or tabs that use it. You can type your answer instead.'); return; }
    if (!quiet) armSilence();
    clearTimeout(restart);
    restart = setTimeout(run, shortRuns ? 300 : 0);
  };
  started = now();
  run();
  return {stop, armSilence};
}

// Microphone level (0..1) for the on-screen meter. Nothing is recorded here.
export function meter(stream, onLevel) {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Context) return () => {};
  let context, timer;
  try {
    context = new Context();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    context.resume?.().catch(() => {});
    const data = new Uint8Array(analyser.fftSize);
    timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      const rms = Math.sqrt(data.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / data.length);
      onLevel(Math.min(1, rms * 5));
    }, 80);
  } catch { /* The meter is optional. */ }
  return () => { clearInterval(timer); onLevel(0); context?.close().catch(() => {}); };
}
