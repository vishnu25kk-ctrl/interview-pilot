// The interviewer tile in video mode: the InterviewPilot AI mark. CSS animates it: rings pulse and
// voice bars move while a question is read aloud (.call.talking), and the mark glows gently while
// the candidate answers (.call.listening).
export function interviewer() {
  return `<div class="avatar brand-avatar" role="img" aria-label="InterviewPilot AI, your interviewer">
    <span class="brand-mark" aria-hidden="true"><i class="ring"></i><i class="ring r2"></i>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10 22 2l-5 20-6-6-3 3v-6zM8 13 22 2 11 16"/></svg></span>
    <strong class="brand-name">InterviewPilot <em>AI</em></strong>
    <span class="voice-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
  </div>`;
}

// The interviewer as a photo the user chose (see face.js). Only our own base64 JPEG/PNG/WebP data URLs
// are accepted, so nothing else can be injected into the page. Voice bars and a gentle head
// movement show when the interviewer is talking or listening.
export function photoInterviewer(src) {
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src ?? '')) return interviewer();
  return `<div class="avatar photo-avatar" role="img" aria-label="Your AI interviewer">
    <img src="${src}" alt="">
    <span class="voice-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
  </div>`;
}
