// An illustrated interviewer for video mode. CSS animates it: blinking always, the mouth while
// a question is read aloud (.call.talking) and a small nod while the candidate speaks (.call.listening).
export function interviewer() {
  return `<svg class="avatar" viewBox="0 0 240 200" role="img" aria-label="Maya, the AI interviewer">
    <defs>
      <linearGradient id="av-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16324a"/><stop offset="1" stop-color="#0d2233"/></linearGradient>
      <linearGradient id="av-shirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f8a70"/><stop offset="1" stop-color="#166a56"/></linearGradient>
    </defs>
    <rect width="240" height="200" fill="url(#av-bg)"/>
    <rect x="18" y="26" width="60" height="44" rx="4" fill="#1d4260" opacity=".7"/>
    <rect x="170" y="20" width="44" height="70" rx="4" fill="#1d4260" opacity=".55"/>
    <g class="av-body">
      <path d="M52 200c4-38 32-58 68-58s64 20 68 58z" fill="url(#av-shirt)"/>
      <path d="M104 144l16 22 16-22" fill="#f4efe8"/>
      <rect x="110" y="122" width="20" height="24" rx="8" fill="#b9805c"/>
      <g class="av-head">
        <path d="M76 86c0-34 20-54 44-54s44 20 44 54c0 10-2 22-6 30H82c-4-8-6-20-6-30z" fill="#2b1c16"/>
        <ellipse cx="120" cy="92" rx="34" ry="40" fill="#c98f68"/>
        <path d="M86 78c6-22 22-32 38-30 16 2 26 12 30 30-12-10-30-14-46-10-8 2-16 6-22 10z" fill="#2b1c16"/>
        <ellipse cx="86" cy="96" rx="5" ry="8" fill="#b9805c"/>
        <ellipse cx="154" cy="96" rx="5" ry="8" fill="#b9805c"/>
        <path d="M100 82q8-5 15 0M125 82q8-5 15 0" stroke="#2b1c16" stroke-width="3" fill="none" stroke-linecap="round"/>
        <g class="av-eyes">
          <ellipse cx="107" cy="93" rx="5.5" ry="4.5" fill="#fff"/><circle cx="107" cy="93" r="3" fill="#2b1c16"/>
          <ellipse cx="133" cy="93" rx="5.5" ry="4.5" fill="#fff"/><circle cx="133" cy="93" r="3" fill="#2b1c16"/>
          <rect class="av-lid" x="100" y="86" width="40" height="13" fill="#c98f68"/>
        </g>
        <path d="M120 96q-3 10 0 12" stroke="#a8714f" stroke-width="2" fill="none" stroke-linecap="round"/>
        <g class="av-mouth">
          <path class="av-smile" d="M109 114q11 8 22 0" stroke="#7d3b32" stroke-width="3" fill="none" stroke-linecap="round"/>
          <ellipse class="av-open" cx="120" cy="116" rx="7" ry="4" fill="#6b2e27"/>
        </g>
      </g>
    </g>
  </svg>`;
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
