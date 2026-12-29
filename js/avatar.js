// The interviewer tile in video mode: the ZapInterview AI mark. CSS animates it: rings pulse and
// voice bars move while a question is read aloud (.call.talking), and the mark glows gently while
// the candidate answers (.call.listening).
export function interviewer() {
  return `<div class="avatar brand-avatar" role="img" aria-label="ZapInterview AI, your interviewer">
    <span class="brand-mark" aria-hidden="true"><i class="ring"></i><i class="ring r2"></i>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10"/></svg></span>
    <strong class="brand-name">ZapInterview <em>AI</em></strong>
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
