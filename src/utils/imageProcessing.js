import UTIF from 'utif';

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

let heicPromise = null;
function loadHeicDecoder() {
  if (typeof window !== 'undefined' && window.heic2any) {
    return Promise.resolve(window.heic2any);
  }
  if (!heicPromise) {
    heicPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
      s.async = true;
      s.onload = () => (window.heic2any ? resolve(window.heic2any) : reject(new Error('Không tải được bộ giải mã HEIC')));
      s.onerror = () => {
        heicPromise = null;
        reject(new Error('Không kết nối được CDN giải mã HEIC'));
      };
      document.head.appendChild(s);
    });
  }
  return heicPromise;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('Không đọc được tệp'));
    reader.readAsDataURL(blob);
  });
}

export async function decodeImageFileToDataUrls(file) {
  const name = (file.name || '').toLowerCase();
  const type = (file.type || '').toLowerCase();

  // 1. Multi-page or single-page TIFF decoding via UTIF
  if (type === 'image/tiff' || name.endsWith('.tif') || name.endsWith('.tiff')) {
    const buf = await file.arrayBuffer();
    const ifds = UTIF.decode(buf);
    if (!ifds || !ifds.length) throw new Error('Tệp TIFF không hợp lệ hoặc rỗng.');
    const urls = [];
    for (const ifd of ifds) {
      UTIF.decodeImage(buf, ifd);
      const rgba = UTIF.toRGBA8(ifd);
      const canvas = document.createElement('canvas');
      canvas.width = ifd.width;
      canvas.height = ifd.height;
      const ctx = canvas.getContext('2d');
      const imgData = new ImageData(new Uint8ClampedArray(rgba.buffer), ifd.width, ifd.height);
      ctx.putImageData(imgData, 0, 0);
      urls.push(canvas.toDataURL('image/jpeg', 0.92));
    }
    return urls;
  }

  // 2. HEIC / HEIF decoding
  if (type === 'image/heic' || type === 'image/heif' || name.endsWith('.heic') || name.endsWith('.heif')) {
    try {
      if (typeof createImageBitmap === 'function') {
        const bmp = await createImageBitmap(file);
        const canvas = document.createElement('canvas');
        canvas.width = bmp.width;
        canvas.height = bmp.height;
        canvas.getContext('2d').drawImage(bmp, 0, 0);
        bmp.close?.();
        return [canvas.toDataURL('image/jpeg', 0.92)];
      }
    } catch {}
    const heic2any = await loadHeicDecoder();
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    const blobs = Array.isArray(converted) ? converted : [converted];
    return Promise.all(blobs.map((b) => blobToDataUrl(b)));
  }

  // 3. Standard browser-supported images (JPG, PNG, WEBP, AVIF, BMP)
  const dataUrl = await blobToDataUrl(file);
  await loadImage(dataUrl);
  return [dataUrl];
}

export function solveHomography(srcPts, dstPts) {
  const A = [];
  const B = [];
  for (let i = 0; i < 4; i++) {
    const x = dstPts[i].x;
    const y = dstPts[i].y;
    const u = srcPts[i].x;
    const v = srcPts[i].y;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    B.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    B.push(v);
  }
  const n = 8;
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
    }
    [A[i], A[maxRow]] = [A[maxRow], A[i]];
    [B[i], B[maxRow]] = [B[maxRow], B[i]];
    const pivot = A[i][i];
    if (Math.abs(pivot) < 1e-9) return null;
    for (let j = i; j < n; j++) A[i][j] /= pivot;
    B[i] /= pivot;
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const factor = A[k][i];
      for (let j = i; j < n; j++) A[k][j] -= factor * A[i][j];
      B[k] -= factor * B[i];
    }
  }
  return [B[0], B[1], B[2], B[3], B[4], B[5], B[6], B[7], 1];
}

export function detectCornersFromCanvas(canvas) {
  const fallback = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
  try {
    const w = canvas.width;
    const h = canvas.height;
    if (w < 32 || h < 32) return { corners: fallback, detected: false };

    const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const total = w * h;
    const lum = new Float32Array(total);
    const sat = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      const idx = i * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      sat[i] = Math.max(r, g, b) - Math.min(r, g, b);
    }

    const blur = new Float32Array(total);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        blur[i] =
          (lum[i - w - 1] +
            2 * lum[i - w] +
            lum[i - w + 1] +
            2 * lum[i - 1] +
            4 * lum[i] +
            2 * lum[i + 1] +
            lum[i + w - 1] +
            2 * lum[i + w] +
            lum[i + w + 1]) /
          16;
      }
    }

    let fgR = 0, fgG = 0, fgB = 0, fgL = 0, fgCount = 0;
    const x0 = Math.floor(w * 0.32), x1 = Math.ceil(w * 0.68);
    const y0 = Math.floor(h * 0.32), y1 = Math.ceil(h * 0.68);
    const samples = [];
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) samples.push(blur[y * w + x]);
    }
    samples.sort((a, b) => a - b);
    const refLum = samples[Math.floor(samples.length * 0.72)] || 210;

    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const i = y * w + x;
        if (blur[i] >= refLum - 18) {
          const idx = i * 4;
          fgR += data[idx];
          fgG += data[idx + 1];
          fgB += data[idx + 2];
          fgL += blur[i];
          fgCount++;
        }
      }
    }
    fgR /= Math.max(1, fgCount);
    fgG /= Math.max(1, fgCount);
    fgB /= Math.max(1, fgCount);
    fgL /= Math.max(1, fgCount);

    let bgR = 0, bgG = 0, bgB = 0, bgL = 0, bgCount = 0;
    const mx = Math.max(2, Math.round(w * 0.05));
    const my = Math.max(2, Math.round(h * 0.05));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (x < mx || x >= w - mx || y < my || y >= h - my) {
          const i = y * w + x;
          const idx = i * 4;
          bgR += data[idx];
          bgG += data[idx + 1];
          bgB += data[idx + 2];
          bgL += blur[i];
          bgCount++;
        }
      }
    }
    bgR /= Math.max(1, bgCount);
    bgG /= Math.max(1, bgCount);
    bgB /= Math.max(1, bgCount);
    bgL /= Math.max(1, bgCount);

    const colorDiff = Math.hypot(fgR - bgR, fgG - bgG, fgB - bgB);
    if (bgL > 218 && colorDiff < 24) return { corners: fallback, detected: false };

    const mask = new Uint8Array(total);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const idx = i * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const dFg = Math.hypot(r - fgR, g - fgG, b - fgB);
        const dBg = Math.hypot(r - bgR, g - bgG, b - bgB);
        const paperLike = blur[i] > (bgL + fgL) * 0.46 && sat[i] < 65;
        if ((dFg < dBg * 0.94 && blur[i] > fgL - 68) || (paperLike && dFg < 65)) {
          mask[i] = 1;
        }
      }
    }

    const closed = new Uint8Array(total);
    for (let y = 2; y < h - 2; y++) {
      for (let x = 2; x < w - 2; x++) {
        const i = y * w + x;
        if (mask[i]) {
          closed[i] = 1;
        } else {
          let n = 0;
          if (mask[i - 2]) n++;
          if (mask[i + 2]) n++;
          if (mask[i - 2 * w]) n++;
          if (mask[i + 2 * w]) n++;
          if (n >= 3) closed[i] = 1;
        }
      }
    }

    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0, tail = 0;
    for (let y = Math.floor(h * 0.4); y < Math.ceil(h * 0.6); y += 2) {
      for (let x = Math.floor(w * 0.4); x < Math.ceil(w * 0.6); x += 2) {
        const i = y * w + x;
        if (closed[i] && !visited[i]) {
          visited[i] = 1;
          queue[tail++] = i;
        }
      }
    }

    while (head < tail) {
      const i = queue[head++];
      const x = i % w;
      const y = (i - x) / w;
      if (x > 1 && closed[i - 1] && !visited[i - 1]) { visited[i - 1] = 1; queue[tail++] = i - 1; }
      if (x < w - 2 && closed[i + 1] && !visited[i + 1]) { visited[i + 1] = 1; queue[tail++] = i + 1; }
      if (y > 1 && closed[i - w] && !visited[i - w]) { visited[i - w] = 1; queue[tail++] = i - w; }
      if (y < h - 2 && closed[i + w] && !visited[i + w]) { visited[i + w] = 1; queue[tail++] = i + w; }
    }

    const areaRatio = tail / total;
    if (areaRatio < 0.14 || areaRatio > 0.97) return { corners: fallback, detected: false };

    const border = [];
    for (let k = 0; k < tail; k++) {
      const i = queue[k];
      if (!visited[i - 1] || !visited[i + 1] || !visited[i - w] || !visited[i + w]) {
        const x = i % w;
        const y = (i - x) / w;
        border.push({ x, y, s1: x + y, s2: x - y });
      }
    }
    if (border.length < 16) return { corners: fallback, detected: false };

    const kCount = Math.max(3, Math.min(12, Math.floor(border.length * 0.015)));
    const pickCorner = (pts, cmp) => {
      const top = [...pts].sort(cmp).slice(0, kCount);
      const xs = top.map((p) => p.x).sort((a, b) => a - b);
      const ys = top.map((p) => p.y).sort((a, b) => a - b);
      const mid = Math.floor(top.length / 2);
      return { x: xs[mid] / (w - 1), y: ys[mid] / (h - 1) };
    };

    const tl = pickCorner(border, (a, b) => a.s1 - b.s1);
    const tr = pickCorner(border, (a, b) => b.s2 - a.s2);
    const br = pickCorner(border, (a, b) => b.s1 - a.s1);
    const bl = pickCorner(border, (a, b) => a.s2 - b.s2);

    const cx = (tl.x + tr.x + br.x + bl.x) / 4;
    const cy = (tl.y + tr.y + br.y + bl.y) / 4;
    const inset = (pt) => ({
      x: Math.min(1, Math.max(0, pt.x + (cx - pt.x) * 0.008)),
      y: Math.min(1, Math.max(0, pt.y + (cy - pt.y) * 0.008)),
    });
    const quad = [inset(tl), inset(tr), inset(br), inset(bl)];

    let polyArea = 0;
    for (let i = 0; i < 4; i++) {
      const a = quad[i];
      const b = quad[(i + 1) % 4];
      polyArea += a.x * b.y - b.x * a.y;
    }
    polyArea = Math.abs(polyArea) * 0.5;

    const e1 = Math.hypot(quad[1].x - quad[0].x, quad[1].y - quad[0].y);
    const e2 = Math.hypot(quad[2].x - quad[3].x, quad[2].y - quad[3].y);
    const e3 = Math.hypot(quad[3].x - quad[0].x, quad[3].y - quad[0].y);
    const e4 = Math.hypot(quad[2].x - quad[1].x, quad[2].y - quad[1].y);

    if (polyArea < 0.16 || polyArea > 0.98 || Math.min(e1, e2, e3, e4) < 0.22) {
      return { corners: fallback, detected: false };
    }
    return { corners: quad, detected: true };
  } catch {
    return { corners: fallback, detected: false };
  }
}

export async function detectDocumentCorners(src) {
  const fallback = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
  try {
    const img = await loadImage(src);
    const scale = Math.min(1, 240 / Math.max(img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(32, Math.round((img.naturalWidth || img.width) * scale));
    canvas.height = Math.max(32, Math.round((img.naturalHeight || img.height) * scale));
    canvas.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, canvas.width, canvas.height);
    return detectCornersFromCanvas(canvas);
  } catch {
    return { corners: fallback, detected: false };
  }
}

export async function renderProcessedPage(page, maxDim = 1800, overlayOptions = {}) {
  const img = await loadImage(page.originalUrl);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const corners = page.corners || [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];

  const isFullFrame =
    Math.abs(corners[0].x) < 0.005 &&
    Math.abs(corners[0].y) < 0.005 &&
    Math.abs(corners[1].x - 1) < 0.005 &&
    Math.abs(corners[1].y) < 0.005 &&
    Math.abs(corners[2].x - 1) < 0.005 &&
    Math.abs(corners[2].y - 1) < 0.005 &&
    Math.abs(corners[3].x) < 0.005 &&
    Math.abs(corners[3].y - 1) < 0.005;

  const dist = (a, b) => Math.hypot((a.x - b.x) * srcW, (a.y - b.y) * srcH);
  let outW = Math.round(Math.max(dist(corners[0], corners[1]), dist(corners[3], corners[2])));
  let outH = Math.round(Math.max(dist(corners[0], corners[3]), dist(corners[1], corners[2])));

  if (page.pageSize === 'a4') {
    if (outW > outH * 1.08) {
      outW = Math.min(maxDim, Math.max(1240, outW));
      outH = Math.round(outW / 1.41421356);
    } else {
      outH = Math.min(maxDim, Math.max(1240, outH));
      outW = Math.round(outH / 1.41421356);
    }
  } else if (page.pageSize === 'auto') {
    const ratio = outH / Math.max(1, outW);
    if (ratio > 1.25 && ratio < 1.6) {
      outH = Math.round(outW * 1.4142);
    }
  }

  const capScale = Math.min(1, maxDim / Math.max(outW, outH, 1));
  outW = Math.max(64, Math.round(outW * capScale));
  outH = Math.max(64, Math.round(outH * capScale));

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = outW;
  baseCanvas.height = outH;
  const baseCtx = baseCanvas.getContext('2d', { willReadFrequently: true });

  if (isFullFrame) {
    baseCtx.drawImage(img, 0, 0, outW, outH);
  } else {
    const workCanvas = document.createElement('canvas');
    const workScale = Math.min(1, 1800 / Math.max(srcW, srcH, 1));
    workCanvas.width = Math.max(32, Math.round(srcW * workScale));
    workCanvas.height = Math.max(32, Math.round(srcH * workScale));
    const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
    workCtx.drawImage(img, 0, 0, workCanvas.width, workCanvas.height);

    const srcData = workCtx.getImageData(0, 0, workCanvas.width, workCanvas.height).data;
    const dstImg = baseCtx.createImageData(outW, outH);
    const dstData = dstImg.data;

    const srcQuad = corners.map((c) => ({
      x: c.x * (workCanvas.width - 1),
      y: c.y * (workCanvas.height - 1),
    }));
    const dstQuad = [
      { x: 0, y: 0 },
      { x: outW - 1, y: 0 },
      { x: outW - 1, y: outH - 1 },
      { x: 0, y: outH - 1 },
    ];
    const H = solveHomography(srcQuad, dstQuad);
    const sw = workCanvas.width;
    const sh = workCanvas.height;

    for (let y = 0; y < outH; y++) {
      const ty = y / Math.max(1, outH - 1);
      const ity = 1 - ty;
      for (let x = 0; x < outW; x++) {
        let sx, sy;
        if (H) {
          const denom = H[6] * x + H[7] * y + H[8];
          sx = (H[0] * x + H[1] * y + H[2]) / denom;
          sy = (H[3] * x + H[4] * y + H[5]) / denom;
        } else {
          const tx = x / Math.max(1, outW - 1);
          const itx = 1 - tx;
          sx = itx * ity * srcQuad[0].x + tx * ity * srcQuad[1].x + tx * ty * srcQuad[2].x + itx * ty * srcQuad[3].x;
          sy = itx * ity * srcQuad[0].y + tx * ity * srcQuad[1].y + tx * ty * srcQuad[2].y + itx * ty * srcQuad[3].y;
        }
        const x0 = Math.min(sw - 1, Math.max(0, Math.floor(sx)));
        const y0 = Math.min(sh - 1, Math.max(0, Math.floor(sy)));
        const x1 = Math.min(sw - 1, x0 + 1);
        const y1 = Math.min(sh - 1, y0 + 1);
        const fx = Math.min(1, Math.max(0, sx - x0));
        const fy = Math.min(1, Math.max(0, sy - y0));

        const i00 = (y0 * sw + x0) * 4;
        const i10 = (y0 * sw + x1) * 4;
        const i01 = (y1 * sw + x0) * 4;
        const i11 = (y1 * sw + x1) * 4;
        const di = (y * outW + x) * 4;

        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;

        dstData[di] = srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11;
        dstData[di + 1] = srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11;
        dstData[di + 2] = srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11;
        dstData[di + 3] = 255;
      }
    }
    baseCtx.putImageData(dstImg, 0, 0);
  }

  const rot = (((page.rotation || 0) % 360) + 360) % 360;
  let canvas = baseCanvas;
  if (rot !== 0) {
    canvas = document.createElement('canvas');
    if (rot === 90 || rot === 270) {
      canvas.width = outH;
      canvas.height = outW;
    } else {
      canvas.width = outW;
      canvas.height = outH;
    }
    const rCtx = canvas.getContext('2d', { willReadFrequently: true });
    rCtx.translate(canvas.width / 2, canvas.height / 2);
    rCtx.rotate((rot * Math.PI) / 180);
    rCtx.drawImage(baseCanvas, -outW / 2, -outH / 2);
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  const filter = page.filter || 'magic';
  const intensity = page.filterIntensity === 'light' ? 0.6 : page.filterIntensity === 'strong' ? 1.4 : 1;
  const brightness = page.adjustments?.brightness || 0;
  const contrast = page.adjustments?.contrast || 0;
  const detail = page.adjustments?.detail || 0;
  const flattenBook = !!page.flattenBook;

  if (filter !== 'original' || brightness !== 0 || contrast !== 0 || detail > 0 || flattenBook) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const brightOffset = brightness * 2.2;
    const contrastFactor = Math.pow((100 + contrast * 1.5) / 100, 2);

    // Pre-compute adaptive histogram percentiles for distinct 'auto' filter
    let autoBlack = 18;
    let autoWhite = 238;
    let autoSatBoost = 1.1;
    if (filter === 'auto') {
      const hist = new Uint32Array(256);
      let sampleCount = 0;
      let satSum = 0;
      const step = Math.max(4, Math.floor((w * h) / 12000) * 4);
      for (let idx = 0; idx < data.length; idx += step) {
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const l = Math.min(255, Math.max(0, Math.round(0.299 * r + 0.587 * g + 0.114 * b)));
        hist[l]++;
        satSum += Math.max(r, g, b) - Math.min(r, g, b);
        sampleCount++;
      }
      if (sampleCount > 0) {
        let acc = 0;
        const lowTarget = sampleCount * 0.04;
        const highTarget = sampleCount * 0.88;
        for (let l = 0; l < 256; l++) {
          acc += hist[l];
          if (acc >= lowTarget) {
            autoBlack = Math.min(75, l);
            break;
          }
        }
        acc = 0;
        for (let l = 0; l < 256; l++) {
          acc += hist[l];
          if (acc >= highTarget) {
            autoWhite = Math.max(autoBlack + 70, l);
            break;
          }
        }
        const avgSat = satSum / sampleCount;
        autoSatBoost = avgSat > 32 ? 1 + 0.18 * intensity : 1 + 0.08 * intensity;
      }
    }

    let illumGrid = null;
    const isShadowFree = filter === 'shadow_free';
    const gw = isShadowFree ? 32 : 24;
    const gh = isShadowFree ? 42 : 32;
    if (flattenBook || isShadowFree) {
      illumGrid = new Float32Array(gw * gh);
      const cw = w / gw;
      const ch = h / gh;
      for (let gy = 0; gy < gh; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          const xStart = Math.floor(gx * cw);
          const xEnd = Math.min(w, Math.ceil((gx + 1) * cw));
          const yStart = Math.floor(gy * ch);
          const yEnd = Math.min(h, Math.ceil((gy + 1) * ch));
          const sx = Math.max(1, Math.floor((xEnd - xStart) / 6));
          const sy = Math.max(1, Math.floor((yEnd - yStart) / 6));
          if (isShadowFree) {
            const vals = [];
            for (let yy = yStart; yy < yEnd; yy += sy) {
              for (let xx = xStart; xx < xEnd; xx += sx) {
                const p = (yy * w + xx) * 4;
                vals.push(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
              }
            }
            if (vals.length > 0) {
              vals.sort((a, b) => a - b);
              const p90 = vals[Math.min(vals.length - 1, Math.floor(vals.length * 0.9))];
              illumGrid[gy * gw + gx] = Math.max(85, p90);
            } else {
              illumGrid[gy * gw + gx] = 235;
            }
          } else {
            let maxL = 120;
            let sumL = 0;
            let cnt = 0;
            for (let yy = yStart; yy < yEnd; yy += sy) {
              for (let xx = xStart; xx < xEnd; xx += sx) {
                const p = (yy * w + xx) * 4;
                const l = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
                if (l > maxL) maxL = l;
              }
            }
            const thresh = maxL * 0.85;
            for (let yy = yStart; yy < yEnd; yy += sy) {
              for (let xx = xStart; xx < xEnd; xx += sx) {
                const p = (yy * w + xx) * 4;
                const l = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
                if (l >= thresh) {
                  sumL += l;
                  cnt++;
                }
              }
            }
            illumGrid[gy * gw + gx] = cnt > 0 ? Math.max(115, sumL / cnt) : 235;
          }
        }
      }
      const smoothed = new Float32Array(gw * gh);
      for (let gy = 0; gy < gh; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          let s = 0, c = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = gx + dx, ny = gy + dy;
              if (nx >= 0 && nx < gw && ny >= 0 && ny < gh) {
                s += illumGrid[ny * gw + nx];
                c++;
              }
            }
          }
          smoothed[gy * gw + gx] = s / c;
        }
      }
      illumGrid = smoothed;
    }

    // Bradley-Roth integral image adaptive thresholding for 'bw' and 'bw_pro'
    let integral = null;
    if (filter === 'bw' || filter === 'bw_pro') {
      const iw = w + 1;
      integral = new Float64Array(iw * (h + 1));
      for (let y = 0; y < h; y++) {
        let rowSum = 0;
        const rowOff = (y + 1) * iw;
        const prevOff = y * iw;
        for (let x = 0; x < w; x++) {
          const p = (y * w + x) * 4;
          rowSum += 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
          integral[rowOff + x + 1] = integral[prevOff + x + 1] + rowSum;
        }
      }
    }
    const adaptiveWin = Math.max(15, Math.round(Math.min(w, h) / (filter === 'bw_pro' ? 28 : 22)));
    const adaptiveHalf = Math.floor(adaptiveWin / 2);
    const adaptiveT =
      filter === 'bw_pro'
        ? 0.08 + (intensity - 0.6) * 0.06
        : 0.11 + (intensity - 0.6) * 0.08;

    const autoRange = Math.max(40, autoWhite - autoBlack);

    for (let y = 0; y < h; y++) {
      const gyF = (y / Math.max(1, h - 1)) * (gh - 1);
      const gy0 = Math.floor(gyF);
      const gy1 = Math.min(gh - 1, gy0 + 1);
      const fy = gyF - gy0;

      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        let r = data[idx];
        let g = data[idx + 1];
        let b = data[idx + 2];

        if (illumGrid) {
          const gxF = (x / Math.max(1, w - 1)) * (gw - 1);
          const gx0 = Math.floor(gxF);
          const gx1 = Math.min(gw - 1, gx0 + 1);
          const fx = gxF - gx0;
          const bgEst =
            illumGrid[gy0 * gw + gx0] * (1 - fx) * (1 - fy) +
            illumGrid[gy0 * gw + gx1] * fx * (1 - fy) +
            illumGrid[gy1 * gw + gx0] * (1 - fx) * fy +
            illumGrid[gy1 * gw + gx1] * fx * fy;
          const targetWhite = isShadowFree ? 248 : 246;
          const gainCap = isShadowFree ? 2.1 : 1.65;
          const gainMin = isShadowFree ? 85 : 115;
          const gain = Math.min(gainCap, targetWhite / Math.max(gainMin, bgEst));
          r = Math.min(255, r * gain);
          g = Math.min(255, g * gain);
          b = Math.min(255, b * gain);
        }

        if (filter === 'auto') {
          // Adaptive histogram stretching + natural color preservation
          const stretch = (v) => {
            const mapped = ((v - autoBlack * 0.65 * intensity) / autoRange) * 250;
            return v + (mapped - v) * Math.min(1, 0.78 * intensity);
          };
          r = stretch(r);
          g = stretch(g);
          b = stretch(b);
          const avg = (r + g + b) / 3;
          r = avg + (r - avg) * autoSatBoost;
          g = avg + (g - avg) * autoSatBoost;
          b = avg + (b - avg) * autoSatBoost;
        } else if (filter === 'shadow_free') {
          // Illumination division already neutralized shadows while keeping red stamps & blue ink vivid
          const boost = 1 + 0.18 * intensity;
          r = (r - 128) * boost + 128;
          g = (g - 128) * boost + 128;
          b = (b - 128) * boost + 128;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 228) {
            const t = Math.min(1, ((lum - 228) / 27) * intensity);
            r = r + (255 - r) * t;
            g = g + (255 - g) * t;
            b = b + (255 - b) * t;
          }
        } else if (filter === 'magic') {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 178 - 18 * intensity) {
            const whiten = Math.min(1, ((lum - (178 - 18 * intensity)) / 42) * intensity);
            r = r + (255 - r) * whiten;
            g = g + (255 - g) * whiten;
            b = b + (255 - b) * whiten;
          } else {
            const boost = 1 + 0.34 * intensity;
            r = (r - 128) * boost + 128;
            g = (g - 128) * boost + 128;
            b = (b - 128) * boost + 128;
          }
        } else if (filter === 'bw' || filter === 'bw_pro') {
          const iw = w + 1;
          const x1 = Math.max(0, x - adaptiveHalf);
          const y1 = Math.max(0, y - adaptiveHalf);
          const x2 = Math.min(w - 1, x + adaptiveHalf);
          const y2 = Math.min(h - 1, y + adaptiveHalf);
          const area = Math.max(1, (x2 - x1 + 1) * (y2 - y1 + 1));
          const sum =
            integral[(y2 + 1) * iw + (x2 + 1)] -
            integral[y1 * iw + (x2 + 1)] -
            integral[(y2 + 1) * iw + x1] +
            integral[y1 * iw + x1];
          const localMean = sum / area;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (filter === 'bw_pro') {
            const isInk = lum < localMean * (1 - adaptiveT) && lum < 215;
            r = g = b = isInk ? 0 : 255;
          } else {
            const v = lum < localMean * (1 - adaptiveT) ? Math.max(0, (lum / Math.max(1, localMean)) * 65) : 255;
            r = g = b = v;
          }
        } else if (filter === 'eco_print') {
          // Push paper background to pure white and lift dark ink to crisp dark gray to save toner/ink
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 185 - 12 * intensity) {
            r = g = b = 255;
          } else {
            const norm = Math.max(0, Math.min(1, lum / 185));
            const gray = 55 + norm * 85;
            r = g = b = Math.min(255, gray + (1 - norm) * 20 * (intensity - 0.6));
          }
        } else if (filter === 'gray') {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const boost = 1 + 0.18 * intensity;
          r = g = b = (lum - 128) * boost + 128;
        } else if (filter === 'lighten') {
          const gamma = 1 / (1 + 0.35 * intensity);
          r = 255 * Math.pow(Math.max(0, r) / 255, gamma);
          g = 255 * Math.pow(Math.max(0, g) / 255, gamma);
          b = 255 * Math.pow(Math.max(0, b) / 255, gamma);
        } else if (filter === 'vivid') {
          const avg = (r + g + b) / 3;
          const satGain = 1 + 0.42 * intensity;
          r = avg + (r - avg) * satGain;
          g = avg + (g - avg) * satGain;
          b = avg + (b - avg) * satGain;
          const cGain = 1 + 0.16 * intensity;
          r = (r - 128) * cGain + 128;
          g = (g - 128) * cGain + 128;
          b = (b - 128) * cGain + 128;
        } else if (filter === 'whiteboard') {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 158 - 14 * intensity) {
            const whiten = Math.min(1, ((lum - (158 - 14 * intensity)) / 42) * intensity);
            r = r + (255 - r) * whiten;
            g = g + (255 - g) * whiten;
            b = b + (255 - b) * whiten;
          } else {
            const avg = (r + g + b) / 3;
            const satGain = 1 + 0.6 * intensity;
            r = (avg + (r - avg) * satGain) * 0.85;
            g = (avg + (g - avg) * satGain) * 0.85;
            b = (avg + (b - avg) * satGain) * 0.85;
          }
        } else if (filter === 'photo') {
          const gain = 1 + 0.1 * intensity;
          r = (r - 128) * gain + 128 + 4 * intensity;
          g = (g - 128) * gain + 128 + 4 * intensity;
          b = (b - 128) * gain + 128 + 4 * intensity;
        } else if (filter === 'ink') {
          if (0.299 * r + 0.587 * g + 0.114 * b < 155) {
            const darken = Math.max(0.45, 1 - 0.35 * intensity);
            r *= darken;
            g *= darken;
            b *= darken;
          } else {
            const whiten = Math.min(1, 0.45 * intensity);
            r = r + (255 - r) * whiten;
            g = g + (255 - g) * whiten;
            b = b + (255 - b) * whiten;
          }
        }

        if (brightness !== 0 || contrast !== 0) {
          r = (r - 128) * contrastFactor + 128 + brightOffset;
          g = (g - 128) * contrastFactor + 128 + brightOffset;
          b = (b - 128) * contrastFactor + 128 + brightOffset;
        }

        data[idx] = Math.min(255, Math.max(0, r));
        data[idx + 1] = Math.min(255, Math.max(0, g));
        data[idx + 2] = Math.min(255, Math.max(0, b));
      }
    }

    if (detail > 0) {
      const amount = (detail / 100) * 0.65;
      const copy = new Uint8ClampedArray(data);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) {
            const center = copy[i + c];
            const neigh = (copy[i - 4 + c] + copy[i + 4 + c] + copy[i - w * 4 + c] + copy[i + w * 4 + c]) * 0.25;
            data[i + c] = Math.min(255, Math.max(0, center + (center - neigh) * amount));
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // Watermark
  if (page.watermark && page.watermark.text && page.watermark.text.trim()) {
    const wm = page.watermark;
    ctx.save();
    ctx.globalAlpha = typeof wm.opacity === 'number' ? wm.opacity : 0.22;
    ctx.fillStyle = wm.color || '#dc2626';
    const fontSize = Math.max(18, Math.round(w * (wm.tiled ? 0.042 : 0.068)));
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (wm.tiled) {
      const stepX = Math.max(180, Math.round(w * 0.45));
      const stepY = Math.max(140, Math.round(h * 0.24));
      for (let yy = stepY * 0.4; yy < h + stepY; yy += stepY) {
        for (let xx = stepX * 0.3; xx < w + stepX; xx += stepX) {
          ctx.save();
          ctx.translate(xx, yy);
          ctx.rotate(-Math.PI / 6);
          ctx.fillText(wm.text.trim(), 0, 0);
          ctx.restore();
        }
      }
    } else {
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 5);
      ctx.fillText(wm.text.trim(), 0, 0);
    }
    ctx.restore();
  }

  // Electronic signature
  if (page.signature && page.signature.dataUrl) {
    try {
      const sigImg = await loadImage(page.signature.dataUrl);
      const scale = page.signature.scale || 0.26;
      const sw = Math.round(w * scale);
      const sh = Math.round((sigImg.height / Math.max(1, sigImg.width)) * sw);
      const sx = Math.round((page.signature.x ?? 0.72) * w - sw / 2);
      const sy = Math.round((page.signature.y ?? 0.84) * h - sh / 2);
      ctx.drawImage(sigImg, sx, sy, sw, sh);
    } catch {}
  }

  // Annotation / redaction layer
  if (page.annotationUrl) {
    try {
      const annImg = await loadImage(page.annotationUrl);
      ctx.drawImage(annImg, 0, 0, w, h);
    } catch {}
  }

  // Header / Footer / Page Number overlay
  if (overlayOptions && (overlayOptions.headerText || overlayOptions.footerText || overlayOptions.pageNumberLabel)) {
    ctx.save();
    const fontSize = Math.max(13, Math.round(w * 0.02));
    ctx.font = `600 ${fontSize}px sans-serif`;
    ctx.fillStyle = '#475569';
    const padY = Math.round(h * 0.022);
    const padX = Math.round(w * 0.04);

    if (overlayOptions.headerText && overlayOptions.headerText.trim()) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(overlayOptions.headerText.trim(), w / 2, padY);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = Math.max(1, Math.round(w * 0.0012));
      ctx.beginPath();
      ctx.moveTo(padX, padY + fontSize + 6);
      ctx.lineTo(w - padX, padY + fontSize + 6);
      ctx.stroke();
    }

    if (overlayOptions.footerText && overlayOptions.footerText.trim()) {
      ctx.textAlign = overlayOptions.pageNumberLabel ? 'left' : 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(overlayOptions.footerText.trim(), overlayOptions.pageNumberLabel ? padX : w / 2, h - padY);
    }

    if (overlayOptions.pageNumberLabel) {
      const hasFooter = overlayOptions.footerText && overlayOptions.footerText.trim();
      ctx.textAlign = hasFooter ? 'right' : 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(overlayOptions.pageNumberLabel, hasFooter ? w - padX : w / 2, h - padY);
    }
    ctx.restore();
  }

  return canvas;
}

/**
 * Real OCR pre-processing pipeline:
 * - mode: 'fast' (1500px) vs 'deep' (2200px + contrast sharpening)
 * - deskew: Estimates text line skew angle (-6°..+6°) via horizontal projection variance & straightens canvas
 * - normalizeLight: Local 24x32 illumination grid leveling to remove shadows before OCR
 * - denoise: 3x3 median/smoothing filter to suppress paper grain noise
 */
export async function preprocessImageForOcr(sourceUrl, options = {}) {
  const {
    mode = 'fast',
    deskew = true,
    normalizeLight = true,
    denoise = false,
  } = options;

  const img = await loadImage(sourceUrl);
  const maxDim = mode === 'deep' ? 2200 : 1500;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1));
  const w = Math.max(64, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(64, Math.round((img.naturalHeight || img.height) * scale));

  let canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  let ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  // 1. Estimate & apply deskew angle if enabled
  if (deskew) {
    const sw = Math.min(360, w);
    const sh = Math.max(32, Math.round((h / w) * sw));
    const small = document.createElement('canvas');
    small.width = sw;
    small.height = sh;
    const sCtx = small.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(canvas, 0, 0, sw, sh);
    const sData = sCtx.getImageData(0, 0, sw, sh).data;
    const ink = new Uint8Array(sw * sh);
    let sumLum = 0;
    for (let i = 0; i < sw * sh; i++) {
      sumLum += 0.299 * sData[i * 4] + 0.587 * sData[i * 4 + 1] + 0.114 * sData[i * 4 + 2];
    }
    const meanLum = sumLum / (sw * sh);
    const thresh = Math.min(185, meanLum * 0.86);
    for (let y = 2; y < sh - 2; y++) {
      for (let x = 2; x < sw - 2; x++) {
        const idx = (y * sw + x) * 4;
        const lum = 0.299 * sData[idx] + 0.587 * sData[idx + 1] + 0.114 * sData[idx + 2];
        if (lum < thresh) ink[y * sw + x] = 1;
      }
    }

    const scoreAngle = (deg) => {
      const rad = (deg * Math.PI) / 180;
      const sin = Math.sin(rad);
      const cos = Math.cos(rad);
      const cx = sw * 0.5;
      const cy = sh * 0.5;
      const rowCounts = new Float32Array(sh);
      for (let y = 4; y < sh - 4; y++) {
        const dy = y - cy;
        for (let x = 4; x < sw - 4; x += 2) {
          if (!ink[y * sw + x]) continue;
          const ry = Math.round(-(x - cx) * sin + dy * cos + cy);
          if (ry >= 0 && ry < sh) rowCounts[ry]++;
        }
      }
      let variance = 0;
      for (let r = 1; r < sh; r++) {
        const diff = rowCounts[r] - rowCounts[r - 1];
        variance += diff * diff;
      }
      return variance;
    };

    let bestDeg = 0;
    let bestScore = scoreAngle(0);
    for (let deg = -6; deg <= 6; deg += 1) {
      if (deg === 0) continue;
      const sc = scoreAngle(deg);
      if (sc > bestScore * 1.015) {
        bestScore = sc;
        bestDeg = deg;
      }
    }
    for (let deg = bestDeg - 0.75; deg <= bestDeg + 0.75; deg += 0.25) {
      const sc = scoreAngle(deg);
      if (sc > bestScore) {
        bestScore = sc;
        bestDeg = deg;
      }
    }

    if (Math.abs(bestDeg) >= 0.35) {
      const rotated = document.createElement('canvas');
      rotated.width = w;
      rotated.height = h;
      const rCtx = rotated.getContext('2d', { willReadFrequently: true });
      rCtx.fillStyle = '#ffffff';
      rCtx.fillRect(0, 0, w, h);
      rCtx.translate(w / 2, h / 2);
      rCtx.rotate((-bestDeg * Math.PI) / 180);
      rCtx.drawImage(canvas, -w / 2, -h / 2);
      canvas = rotated;
      ctx = rCtx;
    }
  }

  // 2. Pixel-level illumination normalization, denoise, and deep-mode sharpening
  if (normalizeLight || denoise || mode === 'deep') {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    }

    // 3x3 median/weighted denoise pass
    if (denoise) {
      const clean = new Float32Array(gray);
      const nb = new Float32Array(9);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          nb[0] = clean[i - w - 1]; nb[1] = clean[i - w]; nb[2] = clean[i - w + 1];
          nb[3] = clean[i - 1];     nb[4] = clean[i];     nb[5] = clean[i + 1];
          nb[6] = clean[i + w - 1]; nb[7] = clean[i + w]; nb[8] = clean[i + w + 1];
          nb.sort();
          gray[i] = nb[4] * 0.65 + clean[i] * 0.35;
        }
      }
    }

    // Local background illumination normalization
    if (normalizeLight) {
      const gw = 20;
      const gh = 28;
      const grid = new Float32Array(gw * gh);
      const cw = w / gw;
      const ch = h / gh;
      for (let gy = 0; gy < gh; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          const xs = Math.floor(gx * cw), xe = Math.min(w, Math.ceil((gx + 1) * cw));
          const ys = Math.floor(gy * ch), ye = Math.min(h, Math.ceil((gy + 1) * ch));
          let maxV = 130;
          for (let yy = ys; yy < ye; yy += 3) {
            for (let xx = xs; xx < xe; xx += 3) {
              const v = gray[yy * w + xx];
              if (v > maxV) maxV = v;
            }
          }
          grid[gy * gw + gx] = maxV;
        }
      }
      for (let y = 0; y < h; y++) {
        const gyF = (y / Math.max(1, h - 1)) * (gh - 1);
        const gy0 = Math.floor(gyF), gy1 = Math.min(gh - 1, gy0 + 1);
        const fy = gyF - gy0;
        for (let x = 0; x < w; x++) {
          const gxF = (x / Math.max(1, w - 1)) * (gw - 1);
          const gx0 = Math.floor(gxF), gx1 = Math.min(gw - 1, gx0 + 1);
          const fx = gxF - gx0;
          const bg =
            grid[gy0 * gw + gx0] * (1 - fx) * (1 - fy) +
            grid[gy0 * gw + gx1] * fx * (1 - fy) +
            grid[gy1 * gw + gx0] * (1 - fx) * fy +
            grid[gy1 * gw + gx1] * fx * fy;
          const norm = Math.min(255, (gray[y * w + x] / Math.max(110, bg)) * 252);
          gray[y * w + x] = norm > 218 ? 255 : norm < 85 ? norm * 0.75 : norm;
        }
      }
    }

    // Extra sharpening in deep mode
    if (mode === 'deep') {
      const copy = new Float32Array(gray);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          const lap = (copy[i - 1] + copy[i + 1] + copy[i - w] + copy[i + w]) * 0.25;
          gray[i] = Math.min(255, Math.max(0, copy[i] + (copy[i] - lap) * 0.55));
        }
      }
    }

    for (let i = 0; i < w * h; i++) {
      const v = Math.min(255, Math.max(0, Math.round(gray[i])));
      const p = i * 4;
      data[p] = v;
      data[p + 1] = v;
      data[p + 2] = v;
      data[p + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas.toDataURL('image/jpeg', 0.94);
}

/**
 * Splits a double-page book spread photo into 2 separate pages (left & right).
 */
export async function splitBookSpreadDataUrl(sourceUrl, splitRatio = 0.5, rightToLeft = false) {
  const img = await loadImage(sourceUrl);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const ratio = Math.min(0.75, Math.max(0.25, splitRatio));
  const midX = Math.round(w * ratio);
  const spineTrim = Math.max(0, Math.round(w * 0.008));

  const leftW = Math.max(64, midX - spineTrim);
  const leftCv = document.createElement('canvas');
  leftCv.width = leftW;
  leftCv.height = h;
  leftCv.getContext('2d').drawImage(img, 0, 0, leftW, h, 0, 0, leftW, h);

  const rightX = Math.min(w - 64, midX + spineTrim);
  const rightW = Math.max(64, w - rightX);
  const rightCv = document.createElement('canvas');
  rightCv.width = rightW;
  rightCv.height = h;
  rightCv.getContext('2d').drawImage(img, rightX, 0, rightW, h, 0, 0, rightW, h);

  const leftUrl = leftCv.toDataURL('image/jpeg', 0.92);
  const rightUrl = rightCv.toDataURL('image/jpeg', 0.92);
  return rightToLeft ? [rightUrl, leftUrl] : [leftUrl, rightUrl];
}

/**
 * Composes front & back ID card / CCCD images onto a crisp A4 portrait canvas (1240×1754)
 * preserving each image's aspect ratio with optional diagonal security watermark.
 */
export async function composeIdCardA4(frontUrl, backUrl, watermarkText = '') {
  const cv = document.createElement('canvas');
  cv.width = 1240;
  cv.height = 1754;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cv.width, cv.height);

  const boxW = 780;
  const boxH = 492;
  const left = (cv.width - boxW) / 2;

  const drawFittedCard = async (url, topY) => {
    try {
      const img = await loadImage(url);
      const iw = img.naturalWidth || img.width || 1;
      const ih = img.naturalHeight || img.height || 1;
      const scale = Math.min(boxW / iw, boxH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = left + (boxW - dw) / 2;
      const dy = topY + (boxH - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(dx, dy, dw, dh);
    } catch {}
  };

  if (frontUrl) await drawFittedCard(frontUrl, 260);
  if (backUrl) await drawFittedCard(backUrl, 920);

  if (watermarkText && watermarkText.trim()) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.translate(cv.width / 2, cv.height / 2);
    ctx.rotate(-Math.PI / 6);
    ctx.fillText(watermarkText.trim(), 0, -140);
    ctx.fillText(watermarkText.trim(), 0, 220);
    ctx.restore();
  }

  return cv.toDataURL('image/jpeg', 0.92);
}

/**
 * Stitches multiple document pages vertically into one continuous long JPEG image (CamScanner Long Image).
 */
export async function buildLongImageBlob(pages, options = {}) {
  const { targetWidth = 1240, gap = 14, jpegQuality = 0.88 } = options;
  if (!pages || !pages.length) throw new Error('Không có trang nào để ghép ảnh dài.');

  const rendered = [];
  let totalH = gap;
  for (const pg of pages) {
    const cv = await renderProcessedPage(pg, targetWidth);
    const scaledH = Math.round((cv.height / Math.max(1, cv.width)) * targetWidth);
    rendered.push({ cv, scaledH });
    totalH += scaledH + gap;
  }

  // Clamp canvas height within browser safe limits (16,000px)
  const scaleFactor = totalH > 16000 ? 16000 / totalH : 1;
  const outW = Math.max(320, Math.round(targetWidth * scaleFactor));
  const outH = Math.max(320, Math.round(totalH * scaleFactor));
  const scaledGap = Math.max(2, Math.round(gap * scaleFactor));

  const outCv = document.createElement('canvas');
  outCv.width = outW;
  outCv.height = outH;
  const ctx = outCv.getContext('2d');
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, outW, outH);

  let y = scaledGap;
  for (const item of rendered) {
    const drawH = Math.max(16, Math.round(item.scaledH * scaleFactor));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, y, outW, drawH);
    ctx.drawImage(item.cv, 0, y, outW, drawH);
    y += drawH + scaledGap;
  }

  return new Promise((resolve, reject) => {
    outCv.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Không xuất được ảnh dài'))),
      'image/jpeg',
      jpegQuality
    );
  });
}
