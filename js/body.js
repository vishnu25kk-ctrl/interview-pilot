// Body-language feedback from the webcam. Everything runs in this browser: frames are read into
// memory, measured and dropped. Nothing is recorded or uploaded. Face tracking uses Google's
// MediaPipe Face Landmarker (loaded only when video mode is on); if it cannot load, a basic mode
// still measures lighting and movement.

export const VISION = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0';
export const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const round1 = n => Math.round(n * 10) / 10;
const pct = n => Math.round(n * 100) + '%';
const clamp01 = n => Math.max(0, Math.min(1, n));
const DEG = 180 / Math.PI;

// Head yaw (left/right), pitch (up/down) and roll in degrees from MediaPipe's 4x4
// column-major facial transformation matrix.
export function headPose(m) {
  if (!m || m.length < 11) return {yaw:0, pitch:0, roll:0};
  const r = (row, col) => m[col * 4 + row];
  return {
    yaw: Math.asin(Math.max(-1, Math.min(1, -r(2,0)))) * DEG,
    pitch: Math.atan2(r(2,1), r(2,2)) * DEG,
    roll: Math.atan2(r(1,0), r(0,0)) * DEG
  };
}

// Blendshapes -> how far the eyes look away (0..1) and how much the person smiles (0..1).
export function expression(categories = []) {
  const s = Object.fromEntries(categories.map(c => [c.categoryName, c.score]));
  const pair = name => ((s[name + 'Left'] ?? 0) + (s[name + 'Right'] ?? 0)) / 2;
  // "In" for one eye and "Out" for the other mean the same direction, so average across eyes.
  const sideways = Math.max(((s.eyeLookOutLeft ?? 0) + (s.eyeLookInRight ?? 0)) / 2,
    ((s.eyeLookInLeft ?? 0) + (s.eyeLookOutRight ?? 0)) / 2);
  const vertical = Math.max(pair('eyeLookUp'), pair('eyeLookDown'));
  return {gazeAway: Math.max(sideways, vertical * 0.8), smile: pair('mouthSmile')};
}

// One measured frame from the tracker. face=false when no face is visible.
export function frameSample({face = false, pose = {yaw:0, pitch:0}, look = {gazeAway:0, smile:0}, nose = null,
  brightness = 128, motion = 0} = {}) {
  const lookingAtCamera = face && Math.abs(pose.yaw) < 20 && Math.abs(pose.pitch) < 25 && look.gazeAway < 0.55;
  const centred = face && !!nose && nose.x > 0.25 && nose.x < 0.75 && nose.y > 0.2 && nose.y < 0.8;
  return {face, yaw: pose.yaw, pitch: pose.pitch, roll: pose.roll ?? 0, gazeAway: look.gazeAway, smile: look.smile,
    eye: lookingAtCamera, centred, brightness, motion};
}

// Live hints for the on-screen chips.
export function liveStatus(sample) {
  return {eye: !!sample?.eye, centre: !!sample?.centred, light: !!sample && sample.brightness >= 60 && sample.brightness <= 210};
}

// Turn the frames recorded during one answer into a score out of 10, measurements and tips.
export function summariseBody(samples = [], mode = 'face') {
  if (samples.length < 3) return null;
  const n = samples.length;
  const mean = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const brightness = mean(samples.map(s => s.brightness));
  const motion = mean(samples.map(s => s.motion));
  const lightScore = brightness < 60 ? clamp01(brightness / 60) : brightness > 210 ? clamp01((255 - brightness) / 45) : 1;
  const calmScore = clamp01(1 - (motion - 6) / 20);
  const metrics = [];
  const tips = [];
  let score;

  if (mode === 'face') {
    const faces = samples.filter(s => s.face);
    const presence = faces.length / n;
    const eye = samples.filter(s => s.eye).length / n;
    const centred = faces.length ? faces.filter(s => s.centred).length / faces.length : 0;
    const smile = faces.length ? faces.filter(s => s.smile > 0.3).length / faces.length : 0;
    const turns = faces.slice(1).map((s, i) => Math.abs(s.yaw - faces[i].yaw) + Math.abs(s.pitch - faces[i].pitch));
    const headMove = mean(turns);
    const steady = clamp01(1 - (headMove - 2.5) / 10);
    const warmth = clamp01(smile / 0.15);
    const level = faces.length ? faces.filter(s => Math.abs(s.roll ?? 0) < 12).length / faces.length : 0;
    score = 10 * (0.35 * eye + 0.2 * presence + 0.1 * centred + 0.15 * steady + 0.1 * warmth + 0.1 * lightScore);
    metrics.push(
      {label:'Eye contact', value:pct(eye), ok:eye >= 0.6},
      {label:'Face in view', value:pct(presence), ok:presence >= 0.9},
      {label:'Centred in frame', value:pct(centred), ok:centred >= 0.8},
      {label:'Head steadiness', value:headMove < 4.5 ? 'Steady' : headMove < 9 ? 'Some movement' : 'Restless', ok:headMove < 9},
      {label:'Head level', value:pct(level), ok:level >= 0.8},
      {label:'Smiling', value:pct(smile), ok:smile >= 0.1},
      {label:'Lighting', value:brightness < 60 ? 'Too dark' : brightness > 210 ? 'Too bright' : 'Good', ok:lightScore === 1});
    if (presence < 0.9) tips.push('Stay in view of the camera for the whole answer.');
    if (eye < 0.6) tips.push('Look at the camera lens more, especially when you make your main point. Looking at the screen reads as looking down or away.');
    if (presence >= 0.9 && centred < 0.8) tips.push('Sit so your face is in the middle of the frame, with a little space above your head.');
    if (headMove >= 9) tips.push('Keep your head steadier. Pause instead of moving while you think.');
    if (presence >= 0.9 && level < 0.8) tips.push('Keep your head level. A head tilted to one side for long can look unsure.');
    if (smile < 0.1) tips.push('Smile briefly when you greet and when you finish. It makes you look confident and friendly.');
  } else {
    score = 10 * (0.6 * calmScore + 0.4 * lightScore);
    metrics.push({label:'Movement', value:motion < 10 ? 'Calm' : motion < 20 ? 'Some movement' : 'Restless', ok:motion < 20});
    tips.push('Face tracking was not available for this answer, so only lighting and movement were measured.');
    if (motion >= 20) tips.push('Sit still and keep your hands below the camera while you speak.');
  }
  if (mode !== 'face') metrics.push({label:'Lighting', value:brightness < 60 ? 'Too dark' : brightness > 210 ? 'Too bright' : 'Good', ok:lightScore === 1});
  if (brightness < 60) tips.push('Your face is too dark. Face a window or a lamp, not a bright background.');
  if (brightness > 210) tips.push('The picture is too bright. Move away from direct light behind or above the camera.');
  if (!tips.length) tips.push('Good presence on camera. Keep the same eye contact and posture in the real interview.');
  return {score: round1(Math.max(0, Math.min(10, score))), mode, metrics, tips, frames: n};
}

// Average of several answers' body-language results, for the report.
export function bodyOverview(results = []) {
  const scored = results.map(r => r.body).filter(Boolean);
  if (!scored.length) return null;
  const tips = [...new Set(scored.flatMap(b => b.tips))].slice(0, 3);
  return {score: round1(scored.reduce((a, b) => a + b.score, 0) / scored.length), answers: scored.length, tips};
}

// Mean brightness (0..255) and frame-to-frame change of a small greyscale frame.
export function lumaStats(pixels, previous) {
  const count = Math.floor(pixels.length / 4);
  const luma = new Uint8ClampedArray(count);
  let total = 0, change = 0;
  for (let i = 0; i < count; i++) {
    const y = 0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2];
    luma[i] = y;
    total += y;
    if (previous) change += Math.abs(y - previous[i]);
  }
  return {brightness: count ? total / count : 0, motion: previous && count ? change / count : 0, luma};
}

let landmarkerPromise = null;
// Start downloading face tracking (about 17 MB the first time, then cached) as soon as video mode
// is chosen, so it is ready by the first question.
export function preloadTracking() {
  if (!globalThis.document || !navigator.mediaDevices?.getUserMedia) return;
  loadLandmarker().catch(() => { /* The interview falls back to basic mode. */ });
}
function loadLandmarker() {
  landmarkerPromise ??= (async () => {
    const vision = await import(VISION + '/vision_bundle.mjs');
    const files = await vision.FilesetResolver.forVisionTasks(VISION + '/wasm');
    const options = delegate => ({baseOptions:{modelAssetPath:MODEL, delegate}, runningMode:'VIDEO', numFaces:1,
      outputFaceBlendshapes:true, outputFacialTransformationMatrixes:true});
    try { return await vision.FaceLandmarker.createFromOptions(files, options('GPU')); }
    catch { return await vision.FaceLandmarker.createFromOptions(files, options('CPU')); }
  })();
  landmarkerPromise.catch(() => { landmarkerPromise = null; });
  return landmarkerPromise;
}

// A camera that was just released can be reported as missing or busy for a moment, so try again
// briefly. A blocked permission is final.
export async function requestCamera(attempts = 4, wait = 500) {
  for (let left = attempts - 1; ; left--) {
    try {
      return await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640}, height:{ideal:480}, facingMode:'user'}, audio:false});
    } catch (error) {
      if (error.name === 'NotAllowedError' || left <= 0) throw error;
      await new Promise(resolve => setTimeout(resolve, wait));
    }
  }
}

// Webcam + tracker for one interview. attach() a fresh <video> after each page render.
export async function openCamera({onLive = () => {}, onMode = () => {}} = {}) {
  const stream = await requestCamera();
  let video = null, landmarker = null, mode = 'loading', timer = null, previous = null, recording = false, samples = [], lastTime = -1;
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 48;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  loadLandmarker().then(l => { landmarker = l; mode = 'face'; onMode(mode); })
    .catch(() => { mode = 'basic'; onMode(mode); });

  function measure() {
    if (!video || video.readyState < 2) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const stats = lumaStats(ctx.getImageData(0, 0, canvas.width, canvas.height).data, previous);
    previous = stats.luma;
    let input = {brightness:stats.brightness, motion:stats.motion};
    if (landmarker) {
      const now = performance.now();
      if (now <= lastTime) return;
      lastTime = now;
      try {
        const result = landmarker.detectForVideo(video, now);
        const points = result.faceLandmarks?.[0];
        if (points) input = {...input, face:true, nose:points[1],
          pose:headPose(result.facialTransformationMatrixes?.[0]?.data),
          look:expression(result.faceBlendshapes?.[0]?.categories)};
      } catch { /* Skip a frame the tracker could not read. */ }
    }
    const sample = {...frameSample(input), tracked:!!landmarker};
    if (recording) samples.push(sample);
    onLive(sample, mode);
  }

  return {
    get mode() { return mode; },
    attach(element) {
      video = element;
      if (!video) return;
      video.srcObject = stream;
      video.play?.().catch(() => {});
      timer ??= setInterval(measure, 200);
    },
    begin() { samples = []; recording = true; },
    finish() {
      recording = false;
      const tracked = samples.filter(s => s.tracked);
      return tracked.length >= 3 ? summariseBody(tracked, 'face') : summariseBody(samples, 'basic');
    },
    close() {
      clearInterval(timer); timer = null; recording = false;
      stream.getTracks().forEach(t => t.stop());
      if (video) video.srcObject = null;
    }
  };
}
