// An optional interviewer photo chosen by the user. It is shrunk to a small JPEG and kept only in
// this browser's storage; it is never uploaded.
const key = 'interviewPilot.face.v1';

export function loadFace(storage) {
  try {
    const value = (storage ?? globalThis.localStorage)?.getItem(key);
    return typeof value === 'string' && value.startsWith('data:image/') ? value : '';
  } catch { return ''; }
}
export function clearFace(storage) {
  try { (storage ?? globalThis.localStorage)?.removeItem(key); } catch { /* Nothing stored. */ }
}

// Crop the middle of the picture to a square, around the upper part where a face usually is.
export function faceCrop(width, height) {
  const side = Math.min(width, height);
  const x = (width - side) / 2;
  const y = height > width ? Math.min(height - side, height * 0.08) : 0;
  return {x, y, side};
}

export async function saveFace(file, storage) {
  if (!file || !/^image\//.test(file.type)) throw new Error('Choose an image file (JPG, PNG or WebP).');
  if (file.size > 15e6) throw new Error('That image is over 15 MB. Choose a smaller one.');
  const bitmap = await createImageBitmap(file);
  const {x, y, side} = faceCrop(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 360;
  canvas.getContext('2d').drawImage(bitmap, x, y, side, side, 0, 0, 360, 360);
  bitmap.close?.();
  const url = canvas.toDataURL('image/jpeg', 0.86);
  try { (storage ?? globalThis.localStorage).setItem(key, url); }
  catch { throw new Error('Browser storage is full or blocked, so the photo could not be saved.'); }
  return url;
}
