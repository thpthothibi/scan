import { enhanceDocumentRGBA } from './scanQuality.js';
self.onmessage = ({data:{buffer,w,h,strength}}) => {
  const pixels = new Uint8ClampedArray(buffer);
  enhanceDocumentRGBA(pixels,w,h,strength);
  self.postMessage(pixels.buffer,[pixels.buffer]);
};
