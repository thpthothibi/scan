import React, { useState, useMemo } from 'react';
import { Download, Eye, EyeOff, Lock, Printer, RefreshCw, X } from 'lucide-react';
import { PDF_MARGINS, PDF_PAGE_SIZES, PDF_QUALITIES } from '../constants.js';
import { buildPdfBlob, estimatePdfSizeKB, resolvePdfPageDims } from '../utils/pdfEngine.js';

export default function PdfPreviewModal({
  doc,
  qualityId,
  customJpegQuality,
  pdfSizeMode,
  orientation,
  marginPreset,
  fitMode,
  includePageNumbers,
  pageNumberPos,
  pageNumberFormat,
  headerText,
  footerText,
  password,
  onChangeOptions,
  onClose,
  onDownloadReady,
  showToast,
}) {
  const [showPass, setShowPass] = useState(false);
  const [generating, setGenerating] = useState(false);

  const marginObj = useMemo(
    () => PDF_MARGINS.find((m) => m.id === marginPreset) || PDF_MARGINS[0],
    [marginPreset]
  );

  const estKB = useMemo(
    () => estimatePdfSizeKB(doc.pages, qualityId, customJpegQuality),
    [doc.pages, qualityId, customJpegQuality]
  );

  const sizePreset = useMemo(
    () => PDF_PAGE_SIZES.find((s) => s.id === pdfSizeMode) || PDF_PAGE_SIZES[0],
    [pdfSizeMode]
  );

  const formatNumLabel = (idx) => {
    const n = idx + 1;
    const t = doc.pages.length;
    if (pageNumberFormat === '{n} / {t}') return `${n} / ${t}`;
    if (pageNumberFormat === '- {n} -') return `- ${n} -`;
    return `Trang ${n} / ${t}`;
  };

  const handlePrintNow = () => {
    const win = window.open('', '_blank', 'width=900,height=720');
    if (!win) {
      showToast('Trình duyệt đã chặn cửa sổ in. Hãy cho phép pop-up hoặc tải file PDF để in.');
      return;
    }
    const mmMap = { none: '0mm', narrow: '8mm', normal: '15mm', wide: '22mm' };
    const marginCss = mmMap[marginPreset] || '0mm';
    const cssSize =
      pdfSizeMode === 'a3'
        ? 'A3'
        : pdfSizeMode === 'a5'
        ? 'A5'
        : pdfSizeMode === 'b5'
        ? 'B5'
        : pdfSizeMode === 'letter'
        ? 'letter'
        : pdfSizeMode === 'legal'
        ? 'legal'
        : 'A4';
    const orientCss = orientation === 'landscape' ? ' landscape' : orientation === 'portrait' ? ' portrait' : '';

    const pagesHtml = doc.pages
      .map((pg, idx) => {
        const src = pg.processedUrl || pg.originalUrl;
        const numText = includePageNumbers && pageNumberPos !== 'none' ? formatNumLabel(idx) : '';
        return `<div class="sheet">
          ${headerText ? `<div class="hdr">${headerText.replace(/</g, '&lt;')}</div>` : ''}
          <img src="${src}" class="${fitMode === 'cover' ? 'cover' : 'contain'}" />
          <div class="ftr">
            <span>${(footerText || '').replace(/</g, '&lt;')}</span>
            <span>${numText}</span>
          </div>
        </div>`;
      })
      .join('');

    win.document.write(`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>In — ${(doc.title || 'Tai lieu').replace(/</g, '&lt;')}</title>
<style>
  @page { size: ${cssSize}${orientCss}; margin: ${marginCss}; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, sans-serif; background: #e2e8f0; }
  .sheet {
    position: relative;
    width: 100%;
    height: 100vh;
    background: #ffffff;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    page-break-after: always;
    overflow: hidden;
  }
  .sheet:last-child { page-break-after: auto; }
  .sheet img { max-width: 100%; max-height: calc(100% - 28px); display: block; }
  .sheet img.cover { width: 100%; height: 100%; object-fit: cover; }
  .hdr { position: absolute; top: 4px; left: 8px; right: 8px; text-align: center; font-size: 10pt; color: #475569; }
  .ftr { position: absolute; bottom: 4px; left: 8px; right: 8px; display: flex; justify-content: space-between; font-size: 9pt; color: #475569; }
  @media print { body { background: #fff; } .sheet { height: 100vh; } }
</style>
</head>
<body>${pagesHtml}<script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };<\/script></body>
</html>`);
    win.document.close();
  };

  const handleExportPdf = async (searchable) => {
    setGenerating(true);
    try {
      const safeName =
        (doc.title || 'Tai_lieu')
          .replace(/[^\p{L}\p{N}\s_-]/gu, '')
          .trim()
          .replace(/\s+/g, '_') || 'Tai_lieu';
      const blob = await buildPdfBlob(doc.pages, {
        title: doc.title,
        qualityId,
        customJpegQuality,
        pdfSizeMode,
        orientation,
        marginPreset,
        fitMode,
        searchable,
        includePageNumbers,
        pageNumberPos,
        pageNumberFormat,
        headerText,
        footerText,
        password,
      });
      onDownloadReady({
        blob,
        filename: `${safeName}${searchable ? '_OCR' : ''}${password.trim() ? '_baomat' : ''}.pdf`,
        pageCount: doc.pages.length,
        format: `${searchable ? 'PDF tìm kiếm tiếng Việt' : 'PDF ảnh'}${password.trim() ? ' · RC4 128-bit (cũ)' : ''}`,
      });
    } catch (err) {
      showToast('Lỗi tạo PDF: ' + (err?.message || 'Thử lại sau'));
    } finally {
      setGenerating(false);
    }
  };

  const hasAnyOcr = doc.pages.some((p) => (p.ocrText || '').trim().length > 0);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/85 text-slate-900 backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 bg-slate-950 px-4 py-3 text-white">
        <div>
          <h3 className="text-base font-bold">Xem trước bố cục trang PDF & In ấn</h3>
          <p className="text-xs text-slate-400">
            {doc.title} · {doc.pages.length} trang · Ước tính{' '}
            <strong className="text-emerald-400">
              {estKB > 1024 ? `${(estKB / 1024).toFixed(2)} MB` : `${estKB} KB`}
            </strong>
          </p>
        </div>
        <button onClick={onClose} className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Quick Live Settings Bar */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-700 bg-slate-900 px-4 py-2.5 text-xs text-slate-200">
        <select
          value={pdfSizeMode}
          onChange={(e) => onChangeOptions({ pdfSizeMode: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 outline-none"
        >
          {PDF_PAGE_SIZES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={orientation}
          onChange={(e) => onChangeOptions({ orientation: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 outline-none"
        >
          <option value="auto">Hướng: Tự động</option>
          <option value="portrait">Hướng: Dọc (Portrait)</option>
          <option value="landscape">Hướng: Ngang (Landscape)</option>
        </select>

        <select
          value={marginPreset}
          onChange={(e) => onChangeOptions({ marginPreset: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 outline-none"
        >
          {PDF_MARGINS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          value={qualityId}
          onChange={(e) => onChangeOptions({ qualityId: e.target.value, customJpegQuality: null })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 outline-none"
        >
          {PDF_QUALITIES.map((q) => (
            <option key={q.id} value={q.id}>
              {q.label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1">
          <Lock className="h-3.5 w-3.5 text-amber-400" />
          <input
            type={showPass ? 'text' : 'password'}
            value={password}
            onChange={(e) => onChangeOptions({ password: e.target.value })}
            placeholder="Mật khẩu PDF (tùy chọn)"
            className="w-36 bg-transparent text-xs text-white placeholder-slate-400 outline-none"
          />
          <button type="button" onClick={() => setShowPass((v) => !v)} className="text-slate-400 hover:text-white">
            {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Scrollable Sheet Preview */}
      <div className="flex-1 overflow-y-auto bg-slate-800/70 p-6">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6">
          {doc.pages.map((pg, idx) => {
            const dims = resolvePdfPageDims(1000, 1414, pdfSizeMode, orientation, pg.pageSize);
            const aspect = dims.ptW / Math.max(1, dims.ptH);
            const marginPctX = (marginObj.pt / Math.max(1, dims.ptW)) * 100;
            const marginPctY = (marginObj.pt / Math.max(1, dims.ptH)) * 100;
            const numLabel = includePageNumbers && pageNumberPos !== 'none' ? formatNumLabel(idx) : '';

            return (
              <div key={pg.id} className="flex flex-col items-center gap-1.5 w-full">
                <div
                  style={{
                    aspectRatio: `${aspect}`,
                    maxWidth: aspect > 1 ? '680px' : '460px',
                    padding: `${marginPctY}% ${marginPctX}%`,
                  }}
                  className="relative flex w-full items-center justify-center overflow-hidden rounded bg-white shadow-2xl ring-1 ring-slate-300"
                >
                  {marginObj.pt > 0 && headerText && (
                    <div className="pointer-events-none absolute left-4 right-4 top-1.5 truncate text-center text-[10px] font-semibold text-slate-500">
                      {headerText}
                    </div>
                  )}

                  {marginObj.pt > 0 && (
                    <div className="pointer-events-none absolute inset-0 border border-dashed border-blue-200/70" style={{ margin: `${marginPctY}% ${marginPctX}%` }} />
                  )}

                  <img
                    src={pg.processedUrl || pg.originalUrl}
                    alt={`Xem trước trang ${idx + 1}`}
                    className={`h-full w-full ${fitMode === 'cover' ? 'object-cover' : 'object-contain'}`}
                  />

                  {marginObj.pt > 0 && footerText && (
                    <div className="pointer-events-none absolute bottom-1.5 left-4 max-w-[60%] truncate text-[10px] font-semibold text-slate-500">
                      {footerText}
                    </div>
                  )}

                  {numLabel && (
                    <div
                      className={`pointer-events-none absolute rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ${
                        pageNumberPos === 'top_right'
                          ? 'right-3 top-1.5'
                          : pageNumberPos === 'bottom_center'
                          ? 'bottom-1.5 left-1/2 -translate-x-1/2'
                          : 'bottom-1.5 right-3'
                      }`}
                    >
                      {numLabel}
                    </div>
                  )}
                </div>
                <span className="text-[11px] font-medium text-slate-300">
                  Trang {idx + 1} / {doc.pages.length} · {sizePreset.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 bg-slate-950 px-4 py-3 text-white">
        <button
          onClick={handlePrintNow}
          className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 sm:text-sm"
        >
          <Printer className="h-4 w-4 text-blue-400" />
          In trực tiếp
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            disabled={generating}
            onClick={() => handleExportPdf(false)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50 sm:text-sm"
          >
            <Download className="h-4 w-4" />
            Tải PDF ảnh
          </button>
          <button
            disabled={generating}
            onClick={() => handleExportPdf(hasAnyOcr)}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 sm:text-sm"
          >
            {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {generating
              ? 'Đang tạo PDF...'
              : hasAnyOcr
              ? 'Tải PDF Tìm kiếm (Tiếng Việt)'
              : 'Tải file PDF'}
          </button>
        </div>
      </div>
    </div>
  );
}
