export const escapeHTML = text => String(text ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
export const time = sec => Math.floor(sec/60) + ':' + String(sec%60).padStart(2,'0');
export const dateLabel = date => new Date(date).toLocaleDateString(undefined,{year:'numeric', month:'short', day:'numeric'});

export function downloadMarkdown(text, name) {
  const url = URL.createObjectURL(new Blob([text], {type:'text/markdown;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name + '.md';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

const icons = {
  plane:'<path d="M2 10 22 2l-5 20-6-6-3 3v-6zM8 13 22 2 11 16"/>',
  history:'<path d="M3 11a9 9 0 1 1 2.4 7.1M3 5v6h6m3-4v5l3 2"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="m9.5 4 .8-2h3.4l.8 2 2 .9 2-.8 2.4 2.5-.8 2 .8 2 2 .7v3.2l-2 .8-.8 1.8.7 2-2.4 2.3-2-.9-1.9.8-.8 1.7h-3.4l-.8-1.8-2-.8-1.9.8-2.4-2.4.8-2-.8-1.9-2-.7v-3.3l2-.8.9-2-.8-2 2.4-2.4 2 .9z" transform="translate(1 .3) scale(.92)"/>',
  upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  file:'<path d="M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6"/>',
  down:'<path d="m6 9 6 6 6-6"/>', arrow:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-3 0h6"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
  sound:'<path d="M11 4 6 9H2v6h4l5 5zM15 9q3 3 0 6m3-9q6 6 0 12"/>',
  camera:'<rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 11 7-4v10l-7-4"/>',
  micOff:'<path d="M9 5a3 3 0 0 1 6 0v6m0 3.500a3 3 0 0 1-6-1.500V9M5 11a7 7 0 0 0 11 5.700M19 11a7 7 0 0 1-.6 2.800M12 18v4m-3 0h6M3 3l18 18"/>',
  repeat:'<path d="M4 12a8 8 0 1 0 2.500-5.800M4 3v5h5"/>',
  skip:'<path d="m5 5 9 7-9 7zM19 5v14"/>',
  keyboard:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.1M10 10h.1M14 10h.1M18 10h.1M8 14h8"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6"/>',
  print:'<path d="M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM18 11h.1"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8"/>',
  edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  sparkle:'<path d="M12 2v4m0 12v4m10-10h-4M6 12H2m15.1-5.1-2.8 2.8M9.7 14.3l-2.8 2.8m0-10.2 2.8 2.8m4.6 4.6 2.8 2.8"/>',
  brain:'<path d="M12 2a4 4 0 0 0-4 4v1a3 3 0 0 0-3 3v1a4 4 0 0 0 1 7.9A5 5 0 0 0 12 22a5 5 0 0 0 6-3.1A4 4 0 0 0 19 11v-1a3 3 0 0 0-3-3V6a4 4 0 0 0-4-4z"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  building:'<path d="M6 22V2h12v20M6 6h-4v16h4M18 6h4v16h-4M10 6h4M10 10h4M10 14h4M10 18h4"/>',
  zap:'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10"/>'
};
export function icon(name) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}
