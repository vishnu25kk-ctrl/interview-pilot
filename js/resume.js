// Only PDF uploads require a network request. Pass bytes, never a resume URL.
async function pdfText(file) {
  const pdf = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4/build/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4/build/pdf.worker.min.mjs';
  const task = pdf.getDocument({data:await file.arrayBuffer(), isEvalSupported:false});
  try {
    const doc = await task.promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const {items} = await page.getTextContent();
      pages.push(items.map(item => (item.str ?? '') + (item.hasEOL ? '\n' : ' ')).join(''));
      page.cleanup();
    }
    return pages.join('\n');
  } finally {
    await task.destroy();
  }
}

// ZIP central directory entries contain sizes even when the local header
// defers them to a data descriptor. Inflate just the Word document body.
async function documentXML(buffer) {
  const view = new DataView(buffer);
  const u16 = at => view.getUint16(at,true);
  const u32 = at => view.getUint32(at,true);
  const decoder = new TextDecoder();
  let end = buffer.byteLength - 22;
  const min = Math.max(0, end - 65535);
  while (end >= min && u32(end) !== 0x06054b50) end--;
  if (end < min) throw Error();
  let at = u32(end+16);
  for (let i = 0; i < u16(end+10); i++) {
    if (u32(at) !== 0x02014b50) throw Error();
    const length = u16(at+28);
    const name = decoder.decode(new Uint8Array(buffer,at+46,length));
    if (name === 'word/document.xml') {
      const offset = u32(at+42), method = u16(at+10);
      if (u32(offset) !== 0x04034b50 || u16(at+8) & 1 || ![0,8].includes(method)) throw Error();
      const start = offset + 30 + u16(offset+26) + u16(offset+28);
      const bytes = new Uint8Array(buffer,start,u32(at+20));
      if (!method) return decoder.decode(bytes);
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(stream).text();
    }
    at += 46 + length + u16(at+30) + u16(at+32);
  }
  throw Error();
}

async function docxText(file) {
  const xml = await documentXML(await file.arrayBuffer());
  const doc = new DOMParser().parseFromString(xml,'application/xml');
  if (doc.querySelector('parsererror')) throw Error();
  const lines = [];
  for (const p of doc.getElementsByTagNameNS('*','p')) {
    let line = '';
    for (const node of p.getElementsByTagName('*')) {
      if (node.localName === 't') line += node.textContent;
      if (['br','tab','cr'].includes(node.localName)) line += ' ';
    }
    lines.push(line);
  }
  return lines.join('\n');
}

export async function readResume(file) {
  const type = file.name.split('.').pop().toLowerCase();
  if (!['txt','md','pdf','docx'].includes(type)) {
    throw Error('Choose a PDF, DOCX, TXT or MD file, or paste resume text.');
  }
  let text;
  try {
    text = type === 'pdf' ? await pdfText(file) : type === 'docx' ? await docxText(file) : await file.text();
  } catch {
    throw Error('Could not read this ' + type.toUpperCase() + '. ' +
      (type === 'pdf' ? 'Check your connection or use an unlocked PDF. ' : '') + 'Please paste your resume text instead.');
  }
  text = text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
  if (!text) throw Error('No readable text found. For scanned files, copy the text using OCR first. Please paste your resume text.');
  return text;
}
