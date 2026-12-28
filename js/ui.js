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
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6"/>',
  print:'<path d="M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM18 11h.1"/>'
};
export function icon(name) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}
