import { PDF_QUALITIES, uid } from '../constants.js';
import { detectDocumentCorners, renderProcessedPage } from './imageProcessing.js';

let pdfJsPromise = null;

async function loadPdfJs() {
  if (pdfJsPromise) return pdfJsPromise;
  pdfJsPromise = (async () => {
    const cdnBase = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build';
    const isHttp = typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:');

    if (isHttp) {
      try {
        const localUrl = new URL('./vendor/pdf.min.mjs', location.href).href;
        const localWorker = new URL('./vendor/pdf.worker.min.mjs', location.href).href;
        const mod = await import(/* @vite-ignore */ localUrl);
        mod.GlobalWorkerOptions.workerSrc = localWorker;
        return mod;
      } catch {}
    }

    const mod = await import(/* @vite-ignore */ `${cdnBase}/pdf.min.mjs`);
    mod.GlobalWorkerOptions.workerSrc = `${cdnBase}/pdf.worker.min.mjs`;
    return mod;
  })().catch((err) => {
    pdfJsPromise = null;
    throw err;
  });
  return pdfJsPromise;
}

/**
 * Real PDF Importer using PDF.js:
 * Renders every page of the uploaded PDF to high-res JPEG DataURL
 * and extracts embedded Vietnamese text + normalized line bounding boxes.
 */
export async function importPdfFile(file, options = {}) {
  const {
    mode = 'auto_optimize',
    defaultFilter = 'auto',
    onProgress,
  } = options;

  const pdfjsLib = await loadPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const numPages = pdf.numPages;
  const pages = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    onProgress?.(pageNum, numPages);
    const pdfPage = await pdf.getPage(pageNum);
    const baseViewport = pdfPage.getViewport({ scale: 1 });
    const targetMax = 1900;
    const scale = Math.min(2.4, Math.max(1.2, targetMax / Math.max(baseViewport.width, baseViewport.height, 1)));
    const viewport = pdfPage.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(64, Math.round(viewport.width));
    canvas.height = Math.max(64, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await pdfPage.render({ canvasContext: ctx, viewport }).promise;
    const originalUrl = canvas.toDataURL('image/jpeg', 0.92);

    // Extract embedded text layer & line bounding boxes if available
    let ocrText = '';
    let ocrLines = [];
    try {
      const textContent = await pdfPage.getTextContent();
      const rawItems = (textContent.items || []).filter((it) => it.str && it.str.trim());
      if (rawItems.length > 0) {
        const pageW = baseViewport.width || 595.28;
        const pageH = baseViewport.height || 841.89;
        const mapped = rawItems.map((it) => {
          const tx = it.transform ? it.transform[4] : 0;
          const ty = it.transform ? it.transform[5] : 0;
          const fontH = Math.max(8, Math.abs(it.height || (it.transform ? it.transform[3] : 12)));
          const itemW = Math.max(8, it.width || it.str.length * fontH * 0.5);
          const x0 = Math.min(1, Math.max(0, tx / pageW));
          const y1 = Math.min(1, Math.max(0, 1 - ty / pageH));
          const y0 = Math.min(1, Math.max(0, y1 - fontH / pageH));
          const x1 = Math.min(1, Math.max(x0 + 0.01, (tx + itemW) / pageW));
          return { str: it.str, x0, y0, x1, y1, cy: (y0 + y1) / 2 };
        });

        mapped.sort((a, b) => (Math.abs(a.cy - b.cy) > 0.012 ? a.cy - b.cy : a.x0 - b.x0));

        const groupedLines = [];
        for (const item of mapped) {
          const last = groupedLines[groupedLines.length - 1];
          if (last && Math.abs(last.cy - item.cy) <= 0.012) {
            const gap = item.x0 - last.x1;
            last.text += (gap > 0.035 ? '   ' : gap > 0.004 ? ' ' : '') + item.str;
            last.x0 = Math.min(last.x0, item.x0);
            last.y0 = Math.min(last.y0, item.y0);
            last.x1 = Math.max(last.x1, item.x1);
            last.y1 = Math.max(last.y1, item.y1);
          } else {
            groupedLines.push({
              text: item.str,
              x0: item.x0,
              y0: item.y0,
              x1: item.x1,
              y1: item.y1,
              cy: item.cy,
            });
          }
        }

        ocrLines = groupedLines.map((l) => ({
          text: l.text.trim(),
          bbox: { x0: l.x0, y0: l.y0, x1: l.x1, y1: l.y1 },
        })).filter((l) => l.text);

        ocrText = ocrLines.map((l) => l.text).join('\n');
      }
    } catch {}

    let corners = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    let filter = 'original';
    let flattenBook = false;
    let processedUrl = originalUrl;

    if (mode === 'auto_optimize') {
      const det = await detectDocumentCorners(originalUrl);
      corners = det.corners;
      filter = 'magic';
      flattenBook = true;
    } else if (mode === 'custom') {
      filter = defaultFilter || 'original';
    }

    const pageObj = {
      id: uid('pg'),
      originalUrl,
      processedUrl,
      filter,
      filterIntensity: 'medium',
      flattenBook,
      rotation: 0,
      pageSize: mode === 'keep_original' ? 'original' : 'a4',
      adjustments: mode === 'auto_optimize' ? { contrast: 4, brightness: 0, detail: 12 } : { contrast: 0, brightness: 0, detail: 0 },
      corners,
      ocrText,
      ocrLines,
      prevOcrText: '',
    };

    if (filter !== 'original' || flattenBook) {
      try {
        const rendered = await renderProcessedPage(pageObj, 1600);
        pageObj.processedUrl = rendered.toDataURL('image/jpeg', 0.92);
      } catch {}
    }

    pages.push(pageObj);
  }

  return pages;
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Encodes a JavaScript Unicode string (including full Vietnamese diacritics)
 * into a 2-byte UTF-16BE hex string for PDF Type0 /Identity-H `Tj` operator.
 */
export function encodeUtf16BeHex(str) {
  let hex = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code < 0x20 && code !== 0x09) continue;
    hex += code.toString(16).toUpperCase().padStart(4, '0');
  }
  return `<${hex}>`;
}

/**
 * Generates a strictly Adobe-compliant ToUnicode CMap stream mapping every
 * 16-bit BMP code unit (0x0000..0xFFFF, 256 codes per bfrange line) directly
 * to its Unicode UTF-16 code point so Ctrl+F and Copy/Paste preserve 100% Vietnamese accents.
 */
function buildIdentityToUnicodeCMap() {
  const ranges = [];
  for (let hi = 0x00; hi <= 0xff; hi++) {
    if (hi >= 0xd8 && hi <= 0xdf) continue; // skip UTF-16 surrogate halves
    const hHex = hi.toString(16).toUpperCase().padStart(2, '0');
    const endLo = hi === 0xff ? 'FD' : 'FF';
    ranges.push(`<${hHex}00> <${hHex}${endLo}> <${hHex}00>`);
  }

  let body = `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespace
<0000> <FFFF>
endcodespace
`;
  for (let i = 0; i < ranges.length; i += 100) {
    const chunk = ranges.slice(i, i + 100);
    body += `${chunk.length} beginbfrange\n${chunk.join('\n')}\nendbfrange\n`;
  }
  body += `endcmap
CMapName currentdict /CMap defineresource pop
end
end`;
  return body;
}

/**
 * Builds a PDF 1.4 Blob with full Vietnamese Unicode Searchable PDF invisible text layer (`3 Tr`).
 */
export async function buildPdfBlob(pages, options = {}) {
  const {
    qualityId = 'hd',
    pdfSizeMode = 'a4',
    searchable = false,
    includePageNumbers = false,
    headerText = '',
    footerText = '',
  } = options;

  const quality = PDF_QUALITIES.find((q) => q.id === qualityId) || PDF_QUALITIES[1];
  const preparedPages = [];

  for (let idx = 0; idx < pages.length; idx++) {
    const page = pages[idx];
    const canvas = await renderProcessedPage(page, quality.maxDim, {
      pageNumberLabel: includePageNumbers ? `Trang ${idx + 1} / ${pages.length}` : '',
      headerText,
      footerText,
    });
    const b64 = canvas.toDataURL('image/jpeg', quality.jpegQuality).split(',')[1];
    const jpegBytes = base64ToBytes(b64);

    let ptW = 595.28;
    let ptH = 841.89;
    if (pdfSizeMode === 'letter') {
      if (canvas.width > canvas.height) {
        ptW = 792;
        ptH = 612;
      } else {
        ptW = 612;
        ptH = 792;
      }
    } else if (pdfSizeMode === 'original' || (pdfSizeMode === 'per_page' && page.pageSize === 'original')) {
      const ratio = 595.28 / Math.max(1, canvas.width);
      ptW = 595.28;
      ptH = Math.max(100, canvas.height * ratio);
    } else if (canvas.width > canvas.height) {
      ptW = 841.89;
      ptH = 595.28;
    }

    preparedPages.push({
      jpegBytes,
      imgW: canvas.width,
      imgH: canvas.height,
      ptW: Number(ptW.toFixed(2)),
      ptH: Number(ptH.toFixed(2)),
      ocrText: page.ocrText || '',
      ocrLines: Array.isArray(page.ocrLines) ? page.ocrLines : [],
    });
  }

  const encoder = new TextEncoder();
  const chunks = [];
  let offset = 0;
  const offsets = [0];

  const writeStr = (s) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    offset += bytes.length;
  };
  const writeBytes = (b) => {
    chunks.push(b);
    offset += b.length;
  };

  writeStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // Object IDs:
  // 1: Catalog
  // 2: Pages
  // 3: Type0 Unicode Font (/F1)
  // 4: CIDFontType2 Descendant
  // 5: ToUnicode CMap stream
  // 6: FontDescriptor
  let nextObjId = 7;
  const pageObjIds = [];
  const pageEntries = preparedPages.map((p) => {
    const imgObj = nextObjId++;
    const contentObj = nextObjId++;
    const pageObj = nextObjId++;
    pageObjIds.push(pageObj);
    return { ...p, imgObj, contentObj, pageObj };
  });

  offsets[1] = offset;
  writeStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = offset;
  writeStr(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>\nendobj\n`);

  offsets[3] = offset;
  writeStr('3 0 obj\n<< /Type /Font /Subtype /Type0 /BaseFont /ArialUnicode /Encoding /Identity-H /DescendantFonts [4 0 R] /ToUnicode 5 0 R >>\nendobj\n');

  offsets[4] = offset;
  writeStr('4 0 obj\n<< /Type /Font /Subtype /CIDFontType2 /BaseFont /ArialUnicode /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 6 0 R /DW 550 >>\nendobj\n');

  const cmapBytes = encoder.encode(buildIdentityToUnicodeCMap());
  offsets[5] = offset;
  writeStr(`5 0 obj\n<< /Length ${cmapBytes.length} >>\nstream\n`);
  writeBytes(cmapBytes);
  writeStr('\nendstream\nendobj\n');

  offsets[6] = offset;
  writeStr('6 0 obj\n<< /Type /FontDescriptor /FontName /ArialUnicode /Flags 32 /FontBBox [-100 -200 1000 900] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >>\nendobj\n');

  for (const p of pageEntries) {
    offsets[p.imgObj] = offset;
    writeStr(
      `${p.imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.imgW} /Height ${p.imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
    );
    writeBytes(p.jpegBytes);
    writeStr('\nendstream\nendobj\n');

    let streamStr = `q\n${p.ptW} 0 0 ${p.ptH} 0 0 cm\n/Im0 Do\nQ\n`;

    if (searchable && p.ocrText.trim()) {
      streamStr += 'BT\n3 Tr\n';

      // Check if user has not manually overwritten ocrText away from ocrLines
      const linesCombined = p.ocrLines.map((l) => l.text).join('\n').trim();
      const useBoundingBoxes = p.ocrLines.length > 0 && linesCombined === p.ocrText.trim();

      if (useBoundingBoxes) {
        for (const line of p.ocrLines) {
          if (!line.text || !line.text.trim()) continue;
          const b = line.bbox || { x0: 0.06, y0: 0.06, x1: 0.9, y1: 0.09 };
          const x = Math.max(8, Math.min(p.ptW - 12, b.x0 * p.ptW));
          const y = Math.max(8, Math.min(p.ptH - 12, p.ptH - b.y1 * p.ptH));
          const boxH = Math.max(7, Math.min(48, (b.y1 - b.y0) * p.ptH * 0.88));
          const boxW = Math.max(20, (b.x1 - b.x0) * p.ptW);
          const estTextW = Math.max(1, line.text.length * boxH * 0.55);
          const hScale = Math.min(220, Math.max(40, Math.round((boxW / estTextW) * 100)));
          streamStr += `/F1 ${boxH.toFixed(1)} Tf\n${hScale} Tz\n1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm\n${encodeUtf16BeHex(line.text)} Tj\n`;
        }
      } else {
        const textLines = p.ocrText.split('\n').map((l) => l.trim()).filter(Boolean);
        const usableH = Math.max(120, p.ptH - 72);
        const stepY = usableH / Math.max(1, textLines.length);
        const fontSize = Math.max(7, Math.min(12, stepY * 0.78));
        streamStr += `/F1 ${fontSize.toFixed(1)} Tf\n100 Tz\n`;
        textLines.forEach((line, idx) => {
          const y = Math.max(16, p.ptH - 36 - idx * stepY).toFixed(1);
          streamStr += `1 0 0 1 36 ${y} Tm\n${encodeUtf16BeHex(line)} Tj\n`;
        });
      }
      streamStr += 'ET\n';
    }

    const contentBytes = encoder.encode(streamStr);
    offsets[p.contentObj] = offset;
    writeStr(`${p.contentObj} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    writeBytes(contentBytes);
    writeStr('\nendstream\nendobj\n');

    offsets[p.pageObj] = offset;
    writeStr(
      `${p.pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.ptW} ${p.ptH}] /Resources << /XObject << /Im0 ${p.imgObj} 0 R >> /Font << /F1 3 0 R >> >> /Contents ${p.contentObj} 0 R >>\nendobj\n`
    );
  }

  const xrefOffset = offset;
  const totalObjs = nextObjId;
  writeStr(`xref\n0 ${totalObjs}\n`);
  writeStr('0000000000 65535 f \n');
  for (let i = 1; i < totalObjs; i++) {
    writeStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  writeStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

function splitTableCells(line) {
  if (line.includes('|')) {
    const parts = line.split('|').map((c) => c.trim());
    if (parts[0] === '') parts.shift();
    if (parts[parts.length - 1] === '') parts.pop();
    return parts.length >= 2 ? parts : null;
  }
  if (line.includes('\t')) {
    const parts = line.split('\t').map((c) => c.trim()).filter(Boolean);
    return parts.length >= 2 ? parts : null;
  }
  const multiSpace = line.trim().split(/\s{3,}/);
  return multiSpace.length >= 2 ? multiSpace : null;
}

function renderLinesAsHtml(text, ocrLines, readingOrder, esc) {
  const rawLines = text.split('\n');

  // Column layout reconstruction when readingOrder === 'column'
  if (readingOrder === 'column') {
    if (Array.isArray(ocrLines) && ocrLines.length >= 4) {
      const leftLines = [];
      const rightLines = [];
      for (const l of ocrLines) {
        const cx = ((l.bbox?.x0 ?? 0) + (l.bbox?.x1 ?? 1)) / 2;
        const width = (l.bbox?.x1 ?? 1) - (l.bbox?.x0 ?? 0);
        if (width < 0.56 && cx >= 0.52) {
          rightLines.push(l.text);
        } else {
          leftLines.push(l.text);
        }
      }
      if (rightLines.length > 0 && leftLines.length > 0) {
        return `<table style="width:100%;border-collapse:collapse;margin-bottom:10pt;">
          <tr>
            <td style="width:50%;vertical-align:top;padding-right:12pt;">${leftLines.map((l) => `<p style="margin:0 0 6pt 0;line-height:1.45;">${esc(l)}</p>`).join('')}</td>
            <td style="width:50%;vertical-align:top;padding-left:12pt;">${rightLines.map((l) => `<p style="margin:0 0 6pt 0;line-height:1.45;">${esc(l)}</p>`).join('')}</td>
          </tr>
        </table>`;
      }
    }
    // Fallback 2-column split if lines contain two wide-separated columns
    const leftCol = [];
    const rightCol = [];
    let foundSplit = false;
    for (const line of rawLines) {
      const parts = line.split(/\s{4,}/);
      if (parts.length === 2) {
        foundSplit = true;
        leftCol.push(parts[0]);
        rightCol.push(parts[1]);
      } else {
        leftCol.push(line);
      }
    }
    if (foundSplit && rightCol.length >= 2) {
      return `<table style="width:100%;border-collapse:collapse;margin-bottom:10pt;">
        <tr>
          <td style="width:50%;vertical-align:top;padding-right:12pt;">${leftCol.map((l) => `<p style="margin:0 0 6pt 0;line-height:1.45;">${esc(l) || '&nbsp;'}</p>`).join('')}</td>
          <td style="width:50%;vertical-align:top;padding-left:12pt;">${rightCol.map((l) => `<p style="margin:0 0 6pt 0;line-height:1.45;">${esc(l) || '&nbsp;'}</p>`).join('')}</td>
        </tr>
      </table>`;
    }
  }

  // Table row detection for 'row' or 'auto'
  const tryTable = readingOrder === 'row' || readingOrder === 'auto';
  if (tryTable) {
    const blocks = [];
    let currentTable = [];

    const flushTable = () => {
      if (currentTable.length >= 2 || (readingOrder === 'row' && currentTable.length >= 1)) {
        const maxCols = Math.max(...currentTable.map((r) => r.length));
        const rowsHtml = currentTable
          .map((cells, rIdx) => {
            const padded = [...cells];
            while (padded.length < maxCols) padded.push('');
            const isHeader = rIdx === 0;
            return `<tr>${padded
              .map(
                (c) =>
                  `<td style="border:1pt solid #475569;padding:5pt 8pt;${isHeader ? 'background:#f1f5f9;font-weight:bold;' : ''}">${esc(c) || '&nbsp;'}</td>`
              )
              .join('')}</tr>`;
          })
          .join('');
        blocks.push(
          `<table style="width:100%;border-collapse:collapse;margin:8pt 0 12pt 0;font-size:12pt;">${rowsHtml}</table>`
        );
      } else if (currentTable.length === 1) {
        blocks.push(`<p style="margin:0 0 6pt 0;line-height:1.45;">${esc(currentTable[0].join(' | '))}</p>`);
      }
      currentTable = [];
    };

    for (const line of rawLines) {
      const cells = splitTableCells(line);
      if (cells) {
        currentTable.push(cells);
      } else {
        if (currentTable.length) flushTable();
        blocks.push(`<p style="margin:0 0 6pt 0;line-height:1.45;">${esc(line) || '&nbsp;'}</p>`);
      }
    }
    if (currentTable.length) flushTable();
    return blocks.join('\n');
  }

  return rawLines.map((line) => `<p style="margin:0 0 6pt 0;line-height:1.45;">${esc(line) || '&nbsp;'}</p>`).join('');
}

export function buildWordBlob(title, pages, readingOrder = 'auto') {
  const esc = (s) => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const orderLabels = {
    auto: 'Tự động nhận hàng / bảng & đoạn văn',
    row: 'Ưu tiên dựng bảng theo hàng',
    column: 'Chia bố cục theo cột văn bản',
  };

  const sections = pages
    .map((page, idx) => {
      const text = (page.ocrText || '').trim();
      const content = text
        ? renderLinesAsHtml(text, page.ocrLines, readingOrder, esc)
        : `<p style="color:#64748b;font-style:italic;">[Trang ${idx + 1} chưa được nhận dạng văn bản. Chèn ảnh bản quét:]</p><p><img src="${page.processedUrl || page.originalUrl}" style="max-width:100%;height:auto;" /></p>`;
      const br = idx < pages.length - 1 ? '<br clear="all" style="page-break-before:always" />' : '';
      return `<div class="page-section">${content}</div>${br}`;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="vi">
<head>
<meta charset="utf-8" />
<title>${esc(title)}</title>
<style>
  body { font-family: 'Times New Roman', serif; font-size: 13pt; color: #111827; margin: 2cm; }
  p { mso-line-height-rule: exactly; }
  table { border-collapse: collapse; width: 100%; }
</style>
</head>
<body>
  <div style="font-size:9pt;color:#64748b;margin-bottom:12pt;">Xuất từ Quét Văn Bản Pro · Chế độ bố cục: ${esc(orderLabels[readingOrder] || readingOrder)}</div>
  ${sections}
</body>
</html>`;

  return new Blob(['\uFEFF', html], { type: 'application/msword;charset=utf-8' });
}
