import React, { useState, useEffect, useRef } from 'react';
import { Copy, Download, RefreshCw, Share2, Upload, Wifi, X } from 'lucide-react';
import QRCode from 'qrcode';
import { copyToClipboard, downloadBlob, uid } from '../constants.js';

const PEER_PREFIX = 'qvbpro-2026-';

let peerJsPromise = null;
async function loadPeerClass() {
  if (!peerJsPromise) {
    peerJsPromise = import('peerjs').then((m) => m.Peer || m.default);
  }
  return peerJsPromise;
}

export default function WirelessShareModal({ doc, initialReceiveCode = '', onReceiveDocument, onClose, showToast }) {
  const [tab, setTab] = useState(initialReceiveCode ? 'receive' : 'send');
  const [pairCode] = useState(() => String(Math.floor(100000 + Math.random() * 900000)));
  const [inputCode, setInputCode] = useState(initialReceiveCode || '');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [textQrDataUrl, setTextQrDataUrl] = useState('');
  const [peerStatus, setPeerStatus] = useState('Đang khởi tạo kênh truyền P2P trực tiếp...');
  const [peerReady, setPeerReady] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [receiveMsg, setReceiveMsg] = useState('');

  const senderPeerRef = useRef(null);
  const receiverPeerRef = useRef(null);

  const isWebUrl = typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:');
  const shareUrl = isWebUrl
    ? `${location.origin}${location.pathname}?receive=${pairCode}`
    : `QVBPRO:${pairCode}`;

  const combinedOcrText = doc
    ? doc.pages
        .map((p, i) => (p.ocrText || '').trim() && `[Trang ${i + 1}]\n${p.ocrText.trim()}`)
        .filter(Boolean)
        .join('\n\n')
        .slice(0, 1400)
    : '';

  // Generate real ISO-compliant QR Code for Pairing URL / Code
  useEffect(() => {
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [shareUrl]);

  // Generate real QR Code for recognized OCR text
  useEffect(() => {
    if (!combinedOcrText) {
      setTextQrDataUrl('');
      return;
    }
    QRCode.toDataURL(combinedOcrText, {
      width: 260,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
      errorCorrectionLevel: 'L',
    })
      .then(setTextQrDataUrl)
      .catch(() => {});
  }, [combinedOcrText]);

  // Start WebRTC P2P Sender Room when on 'send' tab
  useEffect(() => {
    if (tab !== 'send' || !doc) return;
    let cancelled = false;

    async function startSender() {
      try {
        const Peer = await loadPeerClass();
        if (cancelled) return;
        const peer = new Peer(`${PEER_PREFIX}${pairCode}`);
        senderPeerRef.current = peer;

        peer.on('open', () => {
          if (cancelled) return;
          setPeerReady(true);
          setPeerStatus('Sẵn sàng kết nối — Mở trang này trên thiết bị nhận và nhập mã 6 số.');
        });

        peer.on('connection', (conn) => {
          setPeerStatus('Thiết bị nhận đã kết nối! Đang truyền tài liệu...');
          conn.on('open', () => {
            conn.send({
              type: 'QVB_DOC_TRANSFER',
              payload: {
                title: doc.title,
                pages: doc.pages,
              },
            });
            setPeerStatus('Đã gửi tài liệu sang thiết bị nhận thành công!');
            showToast('Đã truyền không dây tài liệu thành công!');
          });
        });

        peer.on('error', () => {
          if (!cancelled) {
            setPeerReady(false);
            setPeerStatus('Chế độ ngoại tuyến — Dùng Gói chuyển máy (.qvb.json) hoặc QR văn bản bên dưới.');
          }
        });
      } catch {
        if (!cancelled) {
          setPeerStatus('Chế độ ngoại tuyến — Dùng Gói chuyển máy (.qvb.json) hoặc QR văn bản.');
        }
      }
    }

    startSender();
    return () => {
      cancelled = true;
      if (senderPeerRef.current) {
        try {
          senderPeerRef.current.destroy();
        } catch {}
        senderPeerRef.current = null;
      }
    };
  }, [tab, doc, pairCode, showToast]);

  const connectAndReceive = async (codeOverride) => {
    const cleanCode = String(codeOverride ?? inputCode).replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setReceiveMsg('Vui lòng nhập đủ mã ghép nối gồm 6 chữ số.');
      return;
    }
    setReceiving(true);
    setReceiveMsg('Đang kết nối P2P trực tiếp tới thiết bị gửi...');
    try {
      const Peer = await loadPeerClass();
      if (receiverPeerRef.current) {
        try {
          receiverPeerRef.current.destroy();
        } catch {}
      }
      const peer = new Peer();
      receiverPeerRef.current = peer;

      const timeout = setTimeout(() => {
        setReceiving(false);
        setReceiveMsg('Không tìm thấy thiết bị gửi với mã này (kiểm tra cả 2 máy đang mở cửa sổ Chia sẻ).');
        try {
          peer.destroy();
        } catch {}
      }, 15000);

      peer.on('open', () => {
        const conn = peer.connect(`${PEER_PREFIX}${cleanCode}`, { reliable: true });
        conn.on('open', () => {
          setReceiveMsg('Đã ghép nối! Đang tải các trang tài liệu...');
        });
        conn.on('data', (msg) => {
          if (msg && msg.type === 'QVB_DOC_TRANSFER' && msg.payload?.pages?.length) {
            clearTimeout(timeout);
            const importedDoc = {
              id: uid('doc'),
              title: msg.payload.title || `Tài liệu nhận (${cleanCode})`,
              folderId: 'work',
              createdAt: Date.now(),
              updatedAt: Date.now(),
              pages: msg.payload.pages.map((p) => ({ ...p, id: uid('pg') })),
            };
            onReceiveDocument?.(importedDoc);
            setReceiving(false);
            showToast(`Đã nhận tài liệu "${importedDoc.title}" (${importedDoc.pages.length} trang)!`);
            try {
              peer.destroy();
            } catch {}
            onClose();
          }
        });
        conn.on('error', () => {
          clearTimeout(timeout);
          setReceiving(false);
          setReceiveMsg('Lỗi truyền dữ liệu P2P. Vui lòng thử lại.');
        });
      });

      peer.on('error', () => {
        clearTimeout(timeout);
        setReceiving(false);
        setReceiveMsg('Không thể kết nối tới mã phiên này. Hãy kiểm tra thiết bị gửi vẫn đang mở.');
      });
    } catch {
      setReceiving(false);
      setReceiveMsg('Không thể khởi tạo WebRTC P2P. Bạn có thể dùng tệp gói .qvb.json bên dưới.');
    }
  };

  useEffect(() => {
    if (initialReceiveCode && initialReceiveCode.replace(/\D/g, '').length === 6) {
      connectAndReceive(initialReceiveCode);
    }
    return () => {
      if (receiverPeerRef.current) {
        try {
          receiverPeerRef.current.destroy();
        } catch {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportPackage = () => {
    if (!doc) return;
    const payload = JSON.stringify({
      app: 'QuetVanBanPro',
      version: '2.9.0',
      exportedAt: Date.now(),
      document: doc,
    });
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const safeName = (doc.title || 'Tai_lieu').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '_') || 'Tai_lieu';
    downloadBlob(blob, `${safeName}.qvb.json`);
    showToast('Đã tải gói tài liệu (.qvb.json) để chuyển máy!');
  };

  const handleImportPackage = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const srcDoc = parsed.document || parsed;
        if (!srcDoc || !Array.isArray(srcDoc.pages) || !srcDoc.pages.length) {
          throw new Error('Gói tài liệu không hợp lệ');
        }
        const importedDoc = {
          id: uid('doc'),
          title: srcDoc.title || file.name.replace(/\.qvb\.json$/i, ''),
          folderId: 'work',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          pages: srcDoc.pages.map((p) => ({ ...p, id: uid('pg') })),
        };
        onReceiveDocument?.(importedDoc);
        showToast(`Đã nhập gói tài liệu "${importedDoc.title}" (${importedDoc.pages.length} trang)!`);
        onClose();
      } catch {
        showToast('Tệp gói .qvb.json không hợp lệ.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wifi className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">Chia sẻ không dây (P2P & Mã QR thật)</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            onClick={() => setTab('send')}
            className={`rounded-lg py-1.5 transition ${tab === 'send' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}
          >
            Gửi tài liệu
          </button>
          <button
            onClick={() => setTab('receive')}
            className={`rounded-lg py-1.5 transition ${tab === 'receive' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}
          >
            Nhận tài liệu
          </button>
          <button
            onClick={() => setTab('qrtext')}
            className={`rounded-lg py-1.5 transition ${tab === 'qrtext' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}
          >
            QR Văn bản
          </button>
        </div>

        {tab === 'send' && (
          <>
            {!doc ? (
              <div className="mb-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                Chưa có tài liệu nào để gửi. Hãy quét tài liệu trước hoặc chuyển sang tab <strong>Nhận tài liệu</strong>.
              </div>
            ) : (
              <>
                <div className="mb-3 flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4">
                  {qrDataUrl && (
                    <img
                      src={qrDataUrl}
                      alt="Mã QR kết nối không dây"
                      className="mb-2.5 h-36 w-36 rounded-lg bg-white p-1.5 shadow-sm"
                    />
                  )}
                  <div className="text-xs text-slate-500">Mã phiên truyền trực tiếp WebRTC P2P</div>
                  <div className="text-2xl font-bold tracking-widest text-blue-600">
                    {pairCode.slice(0, 3)} {pairCode.slice(3)}
                  </div>
                  <div className="mt-1 text-center text-xs font-medium text-slate-700">
                    Tài liệu: <strong>{doc.title}</strong> ({doc.pages.length} trang)
                  </div>
                  <div
                    className={`mt-2 rounded-lg px-2.5 py-1 text-center text-[11px] font-medium ${
                      peerReady ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200/70 text-slate-600'
                    }`}
                  >
                    {peerStatus}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      const textToCopy = isWebUrl ? shareUrl : pairCode;
                      copyToClipboard(textToCopy).then(() =>
                        showToast(isWebUrl ? 'Đã sao chép liên kết nhận tài liệu!' : `Đã sao chép mã ${pairCode}!`)
                      );
                    }}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {isWebUrl ? 'Sao chép liên kết' : 'Sao chép mã'}
                  </button>
                  <button
                    onClick={handleExportPackage}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    title="Tải gói .qvb.json để gửi qua Zalo/AirDrop"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Tải gói .qvb
                  </button>
                  {typeof navigator !== 'undefined' && navigator.share && (
                    <button
                      onClick={async () => {
                        try {
                          await navigator.share({
                            title: doc.title,
                            text: combinedOcrText || `Mã nhận tài liệu Quét Văn Bản Pro: ${pairCode}`,
                            url: isWebUrl ? shareUrl : undefined,
                          });
                        } catch {}
                      }}
                      className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )}

        {tab === 'receive' && (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-slate-600">
              Nhập <strong>mã 6 chữ số</strong> đang hiển thị trên thiết bị gửi để tải trực tiếp toàn bộ trang quét và văn bản OCR:
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={7}
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && connectAndReceive()}
                placeholder="VD: 123 456"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-center text-base font-bold tracking-widest outline-none focus:border-blue-500"
              />
              <button
                disabled={receiving}
                onClick={() => connectAndReceive()}
                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {receiving && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                {receiving ? 'Đang nhận...' : 'Kết nối'}
              </button>
            </div>
            {receiveMsg && (
              <div className="rounded-xl bg-slate-100 p-2.5 text-xs text-slate-700">{receiveMsg}</div>
            )}
            <div className="border-t border-slate-200 pt-3">
              <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:border-blue-400">
                <Upload className="h-4 w-4 text-blue-600" />
                Hoặc mở tệp gói tài liệu (.qvb.json)
                <input type="file" accept=".json,application/json" onChange={handleImportPackage} className="hidden" />
              </label>
            </div>
          </div>
        )}

        {tab === 'qrtext' && (
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
            {textQrDataUrl ? (
              <>
                <img src={textQrDataUrl} alt="Mã QR văn bản OCR" className="mb-2.5 h-44 w-44 rounded-lg bg-white p-1.5 shadow-sm" />
                <div className="text-xs font-semibold text-slate-800">Quét bằng camera điện thoại / Zalo để lấy chữ ngay</div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Đang mã hóa {combinedOcrText.length} ký tự văn bản OCR trực tiếp trong mã QR (hoạt động 100% offline).
                </div>
              </>
            ) : (
              <div className="py-6 text-xs text-slate-500">
                Tài liệu hiện tại chưa có văn bản nhận dạng (OCR). Hãy vào mục <strong>Soát chữ</strong> nhấn "Đọc chữ" trước để tạo mã QR văn bản.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
