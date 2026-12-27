import { PDFDocument, degrees } from 'pdf-lib';
import React, { useState, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Layers,
  RefreshCw,
  RotateCw,
  Square,
  SquareCheckBig,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PDF_QUALITIES, formatDateTime, uid } from '../constants.js';
import { decodeImageFileToDataUrls } from '../utils/imageProcessing.js';
import { buildPdfBlob, importPdfFile } from '../utils/pdfEngine.js';

export default function PdfToolsModal({ initialTool, documents, onAddDocument, onClose, onExportReady, showToast }) {
  const [tool, setTool] = useState(initialTool || 'merge');
  const [localDocs, setLocalDocs] = useState(() => documents || []);
  const [selectedDocIds, setSelectedDocIds] = useState(() => (documents || []).slice(0, 2).map((d) => d.id));
  const [splitDocId, setSplitDocId] = useState(documents?.[0]?.id || '');
  const [splitRange, setSplitRange] = useState('1');
  const [qualityId, setQualityId] = useState('uhd');
  const originals=useRef(new Map());
  const [preserveOriginal,setPreserveOriginal]=useState(true);
  const [pdfSizeMode, setPdfSizeMode] = useState('a4');
  const [workPages, setWorkPages] = useState(() => {
    if (initialTool === 'img2pdf') return [];
    const first = documents?.[0];
    return first ? first.pages.map((p) => ({ ...p, docTitle: first.title })) : [];
  });
  const [processing, setProcessing] = useState(false);
  const [importingPdf, setImportingPdf] = useState(false);

  const toggleDocSelect = (id) => {
    setSelectedDocIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const loadDocToOrganize = (id) => {
    const doc = localDocs.find((d) => d.id === id);
    if (doc) setWorkPages(doc.pages.map((p) => ({ ...p, docTitle: doc.title })));
  };

  const movePage = (idx, dir) => {
    setWorkPages((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const rotatePage = (idx) => {
    setWorkPages((prev) => prev.map((p, i) => (i === idx ? { ...p, rotation: ((p.rotation || 0) + 90) % 360 } : p)));
  };

  const removePage = (idx) => {
    setWorkPages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleImportExternalPdf = async (e) => {
    const files = Array.from(e.target.files || []).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    e.target.value = '';
    if (!files.length) return;
    setImportingPdf(true);
    try {
      const createdDocs = [];
      for (const file of files) {
        const pages = await importPdfFile(file, { mode: 'keep_original' });
        pages.forEach((page,index)=>originals.current.set(page.id,{file,index}));
        const newDoc = {
          id: uid('doc'),
          title: file.name.replace(/\.pdf$/i, ''),
          folderId: 'work',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          pages,
        };
        createdDocs.push(newDoc);
        onAddDocument?.(newDoc);
      }
      setLocalDocs((prev) => [...createdDocs, ...prev]);
      if (tool === 'merge') {
        setSelectedDocIds((prev) => [...prev, ...createdDocs.map((d) => d.id)]);
      } else if (tool === 'split' && createdDocs[0]) {
        setSplitDocId(createdDocs[0].id);
        setSplitRange(`1-${createdDocs[0].pages.length}`);
      } else if (tool === 'organize') {
        const pagesToAppend = createdDocs.flatMap((d) => d.pages.map((p) => ({ ...p, docTitle: d.title })));
        setWorkPages((prev) => [...prev, ...pagesToAppend]);
      }
      showToast(`Đã nạp thật ${createdDocs.reduce((s, d) => s + d.pages.length, 0)} trang từ tệp PDF!`);
    } catch (err) {
      showToast('Không thể đọc tệp PDF: ' + (err?.message || 'Tệp không hợp lệ'));
    } finally {
      setImportingPdf(false);
    }
  };

  const handleAddImages = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setImportingPdf(true);
    try {
      const added = [];
      for (const file of files) {
        if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          const pdfPages = await importPdfFile(file, { mode: 'keep_original' });
          pdfPages.forEach((page,index)=>originals.current.set(page.id,{file,index}));
          added.push(...pdfPages);
        } else {
          const urls = await decodeImageFileToDataUrls(file);
          for (const url of urls) {
            added.push({
              id: uid('pg'),
              originalUrl: url,
              processedUrl: url,
              filter: 'original',
              filterIntensity: 'medium',
              rotation: 0,
              pageSize: 'a4',
              adjustments: { contrast: 0, brightness: 0, detail: 0 },
              ocrText: '',
              docTitle: file.name,
            });
          }
        }
      }
      if (added.length) {
        setWorkPages((prev) => [...prev, ...added]);
        showToast(`Đã thêm ${added.length} trang vào danh sách xuất PDF`);
      }
    } catch (err) {
      showToast('Không đọc được ảnh: ' + (err?.message || 'Định dạng không hỗ trợ'));
    } finally {
      setImportingPdf(false);
    }
  };

  const handleExport = async () => {
    setProcessing(true);
    try {
      let pagesToExport = [];
      let filename = 'Tai_lieu_PDF.pdf';

      if (tool === 'merge') {
        selectedDocIds.forEach((id) => {
          const d = localDocs.find((x) => x.id === id);
          if (d) pagesToExport.push(...d.pages);
        });
        filename = `Ghep_PDF_${selectedDocIds.length}_tai_lieu.pdf`;
      } else if (tool === 'split') {
        const doc = localDocs.find((d) => d.id === splitDocId);
        if (doc) {
          const indices = new Set();
          splitRange.split(',').forEach((token) => {
            const part = token.trim();
            if (part.includes('-')) {
              const [a, b] = part.split('-').map((n) => parseInt(n, 10));
              if (!isNaN(a) && !isNaN(b)) {
                for (let k = Math.max(1, a); k <= Math.min(doc.pages.length, b); k++) indices.add(k - 1);
              }
            } else {
              const n = parseInt(part, 10);
              if (!isNaN(n) && n >= 1 && n <= doc.pages.length) indices.add(n - 1);
            }
          });
          pagesToExport = Array.from(indices)
            .sort((a, b) => a - b)
            .map((i) => doc.pages[i]);
          filename = `${doc.title.replace(/\s+/g, '_')}_tach_trang.pdf`;
        }
      } else {
        pagesToExport = workPages;
        filename = tool === 'img2pdf' ? 'Anh_sang_PDF.pdf' : 'Cat_ghep_PDF.pdf';
      }

      if (!pagesToExport.length) {
        showToast('Vui lòng chọn ít nhất 1 trang hợp lệ để xuất PDF.');
        setProcessing(false);
        return;
      }

      if(preserveOriginal && pagesToExport.every(p=>originals.current.has(p.id))){
        // Copy vector pages directly; output is a new PDF and does not preserve digital signatures.
        const out=await PDFDocument.create(),loaded=new Map();
        for(const page of pagesToExport){
          const {file,index}=originals.current.get(page.id);
          if(!loaded.has(file))loaded.set(file,await PDFDocument.load(await file.arrayBuffer()));
          const [copied]=await out.copyPages(loaded.get(file),[index]);
          if(page.rotation)copied.setRotation(degrees((copied.getRotation().angle+page.rotation)%360));
          out.addPage(copied);
        }
        const blob=new Blob([await out.save()],{type:'application/pdf'});
        onExportReady({blob,filename,pageCount:pagesToExport.length,format:'PDF giữ nội dung vector gốc (không giữ chữ ký số)'});
        return;
      }
      if(preserveOriginal)showToast('Có trang scan hoặc PDF đã lưu cũ: xuất lại dạng ảnh; không giữ chữ ký số.');
      const hasOcr = pagesToExport.some((p) => (p.ocrText || '').trim().length > 0);
      const blob = await buildPdfBlob(pagesToExport, {
        qualityId,
        pdfSizeMode,
        searchable: hasOcr,
      });
      onExportReady({
        blob,
        filename,
        pageCount: pagesToExport.length,
        format: hasOcr ? 'PDF (giữ lớp chữ tìm kiếm)' : 'PDF',
      });
    } catch (err) {
      showToast('Không thể tạo tệp PDF: ' + (err?.message || 'Lỗi không xác định'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">Bộ công cụ PDF</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="flex items-start gap-2 border-b border-slate-200 bg-emerald-50 px-5 py-2 text-xs text-emerald-900"><input type="checkbox" checked={preserveOriginal} onChange={e=>setPreserveOriginal(e.target.checked)}/> <span>Giữ nội dung PDF gốc (chỉ các PDF vừa tải vào cửa sổ này). Không giữ chữ ký số; nếu bỏ chọn sẽ xuất theo chất lượng/khổ giấy bên dưới.</span></label>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5">
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'merge', label: 'Ghép PDF' },
              { id: 'split', label: 'Tách PDF' },
              { id: 'organize', label: 'Cắt ghép PDF' },
              { id: 'img2pdf', label: 'Ảnh sang PDF' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setTool(tab.id);
                  if (tab.id === 'organize' && workPages.length === 0 && localDocs[0]) {
                    loadDocToOrganize(localDocs[0].id);
                  }
                }}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                  tool === tab.id ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {tool !== 'img2pdf' && (
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100">
              {importingPdf ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {importingPdf ? 'Đang đọc PDF...' : '+ Nạp tệp PDF từ máy'}
              <input type="file" accept=".pdf,application/pdf" multiple={tool !== 'split'} onChange={handleImportExternalPdf} className="hidden" />
            </label>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tool === 'merge' && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Chọn các tài liệu đã quét hoặc nhấn <strong>"+ Nạp tệp PDF từ máy"</strong> để ghép nối tiếp thành 1 tệp PDF:
              </p>
              {localDocs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  Chưa có tài liệu nào. Hãy nạp tệp PDF từ máy hoặc quét ảnh trước.
                </div>
              ) : (
                <div className="space-y-2">
                  {localDocs.map((doc) => {
                    const checked = selectedDocIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => toggleDocSelect(doc.id)}
                        className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                          checked ? 'border-blue-500 bg-blue-50/70' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {checked ? (
                            <SquareCheckBig className="h-5 w-5 text-blue-600" />
                          ) : (
                            <Square className="h-5 w-5 text-slate-400" />
                          )}
                          <div>
                            <div className="text-sm font-medium text-slate-900">{doc.title}</div>
                            <div className="text-xs text-slate-500">
                              {doc.pages.length} trang · Cập nhật {formatDateTime(doc.updatedAt)}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tool === 'split' && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Chọn tài liệu cần tách</label>
                <select
                  value={splitDocId}
                  onChange={(e) => setSplitDocId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  {localDocs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.pages.length} trang)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Khoảng trang muốn trích xuất (ví dụ: 1, 2-3)
                </label>
                <input
                  type="text"
                  value={splitRange}
                  onChange={(e) => setSplitRange(e.target.value)}
                  placeholder="1-2"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {(tool === 'organize' || tool === 'img2pdf') && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {tool === 'organize' ? (
                  <select
                    onChange={(e) => loadDocToOrganize(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm outline-none"
                  >
                    {localDocs.map((d) => (
                      <option key={d.id} value={d.id}>
                        Nạp từ: {d.title} ({d.pages.length} trang)
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-sm text-slate-600">Thêm nhiều ảnh (JPG, PNG, WEBP, TIFF, HEIC) để gom thành tệp PDF:</span>
                )}
                <label className="cursor-pointer rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800">
                  {importingPdf ? 'Đang nạp...' : '+ Thêm ảnh / PDF từ máy'}
                  <input
                    type="file"
                    accept="image/*,.heic,.heif,.tif,.tiff,.pdf,application/pdf"
                    multiple
                    onChange={handleAddImages}
                    className="hidden"
                  />
                </label>
              </div>

              {workPages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  Chưa có trang nào. Nhấn "+ Thêm ảnh / PDF từ máy" để bắt đầu.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {workPages.map((pg, idx) => (
                    <div key={pg.id + idx} className="rounded-xl border border-slate-200 bg-slate-50 p-2">
                      <div className="relative mb-2 flex h-32 items-center justify-center overflow-hidden rounded-lg bg-white">
                        <img
                          src={pg.processedUrl || pg.originalUrl}
                          alt={`Trang ${idx + 1}`}
                          style={{ transform: `rotate(${pg.rotation || 0}deg)` }}
                          className="max-h-full max-w-full object-contain transition-transform"
                        />
                        <span className="absolute left-1.5 top-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Trang {idx + 1}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex gap-1">
                          <button
                            onClick={() => movePage(idx, -1)}
                            disabled={idx === 0}
                            className="rounded p-1 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                            title="Chuyển trước"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => movePage(idx, 1)}
                            disabled={idx === workPages.length - 1}
                            className="rounded p-1 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                            title="Chuyển sau"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => rotatePage(idx)}
                            className="rounded p-1 text-slate-600 hover:bg-slate-200"
                            title="Xoay 90°"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          onClick={() => removePage(idx)}
                          className="rounded p-1 text-rose-600 hover:bg-rose-100"
                          title="Xóa trang"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Chất lượng PDF</label>
              <select
                value={qualityId}
                onChange={(e) => setQualityId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none"
              >
                {PDF_QUALITIES.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Khổ khi xuất PDF</label>
              <select
                value={pdfSizeMode}
                onChange={(e) => setPdfSizeMode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none"
              >
                <option value="a4">A4 cho toàn bộ PDF</option>
                <option value="per_page">Theo thiết lập từng trang</option>
                <option value="original">Giữ khổ gốc của ảnh</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
          <button onClick={onClose} className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
            Đóng
          </button>
          <button
            disabled={processing || importingPdf}
            onClick={handleExport}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {processing ? 'Đang xử lý...' : 'Xuất tệp PDF'}
          </button>
        </div>
      </div>
    </div>
  );
}
