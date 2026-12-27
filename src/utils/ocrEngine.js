import { loadImage, preprocessImageForOcr, renderProcessedPage } from './imageProcessing.js';

let tesseractPromise = null;

export function loadTesseract() {
  if (typeof window !== 'undefined' && window.Tesseract) {
    return Promise.resolve(window.Tesseract);
  }
  if (!tesseractPromise) {
    tesseractPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.async = true;
      const timer = setTimeout(() => {
        tesseractPromise = null;
        reject(new Error('Hết thời gian tải bộ máy OCR'));
      }, 15000);
      script.onload = () => {
        clearTimeout(timer);
        if (window.Tesseract) resolve(window.Tesseract);
        else reject(new Error('Không khởi tạo được bộ máy OCR'));
      };
      script.onerror = () => {
        clearTimeout(timer);
        tesseractPromise = null;
        reject(new Error('Không thể kết nối CDN OCR'));
      };
      document.head.appendChild(script);
    });
  }
  return tesseractPromise;
}

const PSM_MAP = {
  auto: '3',   // Fully automatic page segmentation
  block: '6',  // Assume a single uniform block of text
  sparse: '11', // Sparse text: find as much text as possible in no particular order
};

/**
 * Runs OCR on a page with real preprocessing (`deskew`, `normalizeLight`, `denoise`),
 * real Tesseract Page Segmentation Mode (`layoutMode`), and extracts normalized
 * line bounding boxes (`ocrLines`) for accurate Searchable PDF & Word table/column export.
 */
export async function recognizePageOcr(page, options = {}) {
  const {
    mode = 'fast',        // 'fast' | 'deep'
    lang = 'vie+eng',     // 'vie' | 'eng' | 'vie+eng'
    layoutMode = 'auto',  // 'auto' | 'block' | 'sparse'
    readingOrder = 'auto', // 'auto' | 'row' | 'column'
    deskew = true,
    normalizeLight = true,
    denoise = false,
    onProgress,
    onStatus,
    isCancelled,
  } = options;

  onStatus?.(mode === 'deep' ? 'Đang tiền xử lý ảnh độ nét cao cho OCR...' : 'Đang chuẩn bị ảnh nhận dạng...');
  onProgress?.(6);

  const rendered = await renderProcessedPage(page, mode === 'deep' ? 3000 : 1800);
  const sourceUrl = rendered.toDataURL('image/jpeg',0.96);
  const preparedUrl = await preprocessImageForOcr(sourceUrl, {
    mode,
    deskew,
    normalizeLight,
    denoise,
  });

  if (isCancelled?.()) return null;

  const prepImg = await loadImage(preparedUrl);
  const imgW = Math.max(1, prepImg.naturalWidth || prepImg.width);
  const imgH = Math.max(1, prepImg.naturalHeight || prepImg.height);

  onStatus?.(mode === 'deep' ? `Đang tải & đọc kỹ (${lang})...` : `Đang nhận dạng văn bản (${lang})...`);
  onProgress?.(12);

  const Tesseract = await loadTesseract();
  if (isCancelled?.()) return null;

  const worker = await Tesseract.createWorker(lang, 1, {
    logger: (m) => {
      if (isCancelled?.()) return;
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(Math.min(98, Math.max(18, Math.round(18 + m.progress * 80))));
      }
    },
  });

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM_MAP[layoutMode] || '3',
      preserve_interword_spaces: readingOrder === 'row' ? '1' : '0',
    });

    if (isCancelled?.()) {
      await worker.terminate();
      return null;
    }

    onStatus?.('Đang phân tích ký tự & bố cục dòng...');
    const result = await worker.recognize(preparedUrl);
    await worker.terminate();

    if (isCancelled?.()) return null;

    const data = result?.data || {};
    let ocrLines = [];

    if (Array.isArray(data.lines) && data.lines.length > 0) {
      ocrLines = data.lines
        .map((line) => {
          let lineText = (line.text || '').replace(/\r?\n/g, '').trim();
          // Reconstruct pipe-delimited table cells when words have wide horizontal gaps in 'row' mode
          if (readingOrder === 'row' && Array.isArray(line.words) && line.words.length >= 2) {
            const words = line.words.filter((w) => (w.text || '').trim());
            if (words.length >= 2) {
              let built = words[0].text.trim();
              for (let i = 1; i < words.length; i++) {
                const prev = words[i - 1].bbox;
                const curr = words[i].bbox;
                const avgH = Math.max(10, ((prev.y1 - prev.y0) + (curr.y1 - curr.y0)) / 2);
                const gap = curr.x0 - prev.x1;
                built += (gap > avgH * 1.45 ? ' | ' : ' ') + words[i].text.trim();
              }
              lineText = built;
            }
          }
          const b = line.bbox || { x0: 0, y0: 0, x1: imgW, y1: imgH };
          return {
            text: lineText,
            bbox: {
              x0: Math.min(1, Math.max(0, b.x0 / imgW)),
              y0: Math.min(1, Math.max(0, b.y0 / imgH)),
              x1: Math.min(1, Math.max(0, b.x1 / imgW)),
              y1: Math.min(1, Math.max(0, b.y1 / imgH)),
            },
          };
        })
        .filter((l) => l.text);

      // Sort two-column reading order left-column first, then right-column when requested
      if (readingOrder === 'column' && ocrLines.length >= 4) {
        const narrow = ocrLines.filter((l) => l.bbox.x1 - l.bbox.x0 < 0.56);
        if (narrow.length >= ocrLines.length * 0.6) {
          const left = [];
          const right = [];
          for (const l of ocrLines) {
            const cx = (l.bbox.x0 + l.bbox.x1) / 2;
            if (l.bbox.x1 - l.bbox.x0 < 0.56 && cx >= 0.52) right.push(l);
            else left.push(l);
          }
          if (left.length && right.length) {
            left.sort((a, b) => a.bbox.y0 - b.bbox.y0);
            right.sort((a, b) => a.bbox.y0 - b.bbox.y0);
            ocrLines = [...left, ...right];
          }
        }
      }
    }

    const finalText =
      ocrLines.length > 0
        ? ocrLines.map((l) => l.text).join('\n')
        : (data.text || '').trim();

    return {
      text: finalText,
      ocrLines,
    };
  } catch (err) {
    try {
      await worker.terminate();
    } catch {}
    throw err;
  }
}
