import { useEffect, useRef, useState } from 'react';
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type RenderTask } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
import { documentApi } from '../../services/gas/documentApi';
import type { WmkDocument } from '../../services/gas/authApi';
import './pdf-workspace.css';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfWorkspaceProps {
  token: string;
  document: WmkDocument;
  onClose: () => void;
  userRole: string;
  isAcknowledged: boolean;
  onAcknowledged: () => void | Promise<void>;
}

interface PdfFileResponse {
  success: boolean;
  file?: { base64?: string; name?: string; mimeType?: string; size?: number };
  message?: string;
}

function decodeBase64(value: string): Uint8Array {
  const binary = window.atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function PdfWorkspace({ token, document, onClose, userRole, isAcknowledged, onAcknowledged }: PdfWorkspaceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfRef = useRef<PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.1);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('เอกสาร PDF');
  const [acknowledging, setAcknowledging] = useState(false);
  const [acknowledgementMessage, setAcknowledgementMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<typeof getDocument> | null = null;
    setLoading(true);
    setError('');
    setPdf(null);
    pdfRef.current = null;

    documentApi.getFileFast(token, document.docId)
      .then((raw) => {
        const result = raw as PdfFileResponse;
        if (!result.success || !result.file?.base64) throw new Error(result.message || 'ไม่พบไฟล์ PDF ของเอกสารนี้');
        if (result.file.name) setFileName(result.file.name);
        loadingTask = getDocument({ data: decodeBase64(result.file.base64) });
        return loadingTask.promise;
      })
      .then((loadedPdf) => {
        if (cancelled) {
          void loadedPdf.destroy();
          return;
        }
        pdfRef.current = loadedPdf;
        setPdf(loadedPdf);
        setPageNumber(1);
        void documentApi.markOpened(token, document.docId).catch(() => undefined);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'ไม่สามารถเปิดเอกสาร PDF ได้');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      if (loadingTask) void loadingTask.destroy();
      if (pdfRef.current) void pdfRef.current.destroy();
      pdfRef.current = null;
    };
  }, [document.docId, token]);

  useEffect(() => {
    if (!pdf || !canvasRef.current) return;
    let cancelled = false;
    setRendering(true);
    renderTaskRef.current?.cancel();
    pdf.getPage(pageNumber)
      .then((page) => {
        if (cancelled || !canvasRef.current) return;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('เบราว์เซอร์ไม่รองรับ Canvas สำหรับแสดง PDF');
        const pixelRatio = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        const task = page.render({ canvasContext: context, viewport });
        renderTaskRef.current = task;
        return task.promise;
      })
      .catch((reason: unknown) => {
        if (!cancelled && !(reason instanceof Error && reason.name === 'RenderingCancelledException')) {
          setError(reason instanceof Error ? reason.message : 'แสดงหน้า PDF ไม่สำเร็จ');
        }
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [pdf, pageNumber, scale]);


  async function acknowledgeDocument() {
    if (acknowledging || isAcknowledged) return;
    setAcknowledging(true);
    setAcknowledgementMessage('กำลังตรวจสอบสิทธิ์และเตรียมลายเซ็น…');
    try {
      let saved: Record<string, unknown> | null = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const signing = await documentApi.getSigningData(token, document.docId) as unknown as {
          success: boolean; message?: string; alreadyAcknowledged?: boolean; legacy?: boolean;
          file?: { base64?: string }; signatureDataUrl?: string;
          slot?: { pageIndex?: number; x?: number; y?: number; width?: number; height?: number };
          expectedVersion?: number; expectedFileId?: string;
        };
        if (signing.success !== true) throw new Error(signing.message || 'ตรวจสอบสิทธิ์รับทราบไม่สำเร็จ');
        if (signing.alreadyAcknowledged) { saved = { success: true }; break; }
        if (signing.legacy) {
          saved = await documentApi.acknowledgeLegacy(token, document.docId) as Record<string, unknown>;
          break;
        }
        if (!signing.file?.base64 || !signing.signatureDataUrl || !signing.slot) throw new Error('ข้อมูลไฟล์หรือลายเซ็นไม่ครบถ้วน');
        const { PDFDocument } = await import('pdf-lib');
        const pdfDocument = await PDFDocument.load(decodeBase64(signing.file.base64));
        const pages = pdfDocument.getPages();
        const slot = signing.slot;
        const page = pages[Math.max(0, Number(slot.pageIndex) || 0)];
        if (!page) throw new Error('ไม่พบหน้าสำหรับวางลายเซ็น');
        const [metadata, encoded] = signing.signatureDataUrl.split(',');
        if (!metadata || !encoded) throw new Error('รูปแบบข้อมูลลายเซ็นไม่ถูกต้อง');
        const signatureBytes = decodeBase64(encoded);
        const image = /image\/(jpe?g)/i.test(metadata)
          ? await pdfDocument.embedJpg(signatureBytes)
          : await pdfDocument.embedPng(signatureBytes);
        const slotWidth = Number(slot.width);
        const slotHeight = Number(slot.height);
        const x = Number(slot.x);
        const y = Number(slot.y);
        if (![slotWidth, slotHeight, x, y].every(Number.isFinite) || slotWidth <= 0 || slotHeight <= 0) throw new Error('ตำแหน่งช่องลายเซ็นไม่ถูกต้อง');
        const padding = Math.max(1.5, Math.min(slotWidth, slotHeight) * 0.06);
        const maxWidth = Math.max(1, slotWidth - padding * 2);
        const maxHeight = Math.max(1, slotHeight - padding * 2);
        const ratio = Math.min(maxWidth / image.width, maxHeight / image.height);
        const width = image.width * ratio;
        const height = image.height * ratio;
        page.drawImage(image, { x: x + padding + (maxWidth - width) / 2, y: y + padding + (maxHeight - height) / 2, width, height });
        const base64 = await pdfDocument.saveAsBase64();
        try {
          saved = await documentApi.saveAcknowledgement(token, {
            docId: document.docId, base64, expectedVersion: signing.expectedVersion, expectedFileId: signing.expectedFileId,
          }) as Record<string, unknown>;
          break;
        } catch (reason) {
          if (!(reason instanceof Error && /ACK_VERSION_CONFLICT/.test(reason.message)) || attempt >= 2) throw reason;
        }
      }
      if (!saved || saved.success !== true) throw new Error(String(saved?.message || 'ไม่สามารถบันทึกลายเซ็นได้ กรุณาลองใหม่'));
      setAcknowledgementMessage('บันทึกการรับทราบเรียบร้อยแล้ว');
      await onAcknowledged();
    } catch (reason) {
      setAcknowledgementMessage(reason instanceof Error ? reason.message : 'รับทราบเอกสารไม่สำเร็จ');
    } finally {
      setAcknowledging(false);
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="wmk-pdf-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="wmk-pdf-workspace" role="dialog" aria-modal="true" aria-labelledby="wmk-pdf-title">
        <header className="wmk-pdf-toolbar">
          <div className="wmk-pdf-title-wrap">
            <span className="wmk-pdf-file-icon" aria-hidden="true">PDF</span>
            <div><strong id="wmk-pdf-title">{document.recvNo} · {document.subject}</strong><small>{fileName}</small></div>
          </div>
          <div className="wmk-pdf-actions">
            <button type="button" className="btn btn-muted" onClick={() => setScale((value) => Math.max(.5, Math.round((value - .1) * 10) / 10))} disabled={scale <= .5}>−</button>
            <span className="wmk-pdf-zoom" aria-live="polite">{Math.round(scale * 100)}%</span>
            <button type="button" className="btn btn-muted" onClick={() => setScale((value) => Math.min(2.5, Math.round((value + .1) * 10) / 10))} disabled={scale >= 2.5}>+</button>
            {userRole === 'ครู' && !isAcknowledged && <button type="button" className="btn btn-primary" onClick={acknowledgeDocument} disabled={acknowledging || loading || !!error}>{acknowledging ? 'กำลังบันทึก…' : 'รับทราบเอกสาร'}</button>}
            <button type="button" className="btn btn-muted" onClick={onClose}>ปิด</button>
          </div>
        </header>
        <div className="wmk-pdf-stage">
          {loading && <div className="wmk-pdf-state" role="status">กำลังโหลดเอกสาร…</div>}
          {error && <div className="wmk-pdf-error" role="alert">{error}</div>}
          {!loading && !error && pdf && (
            <>
              <div className="wmk-pdf-page-wrap"><canvas ref={canvasRef} aria-label={`หน้า ${pageNumber} จาก ${pdf.numPages}`} /></div>
              {rendering && <span className="wmk-pdf-render-status" role="status">กำลังแสดงผล…</span>}
            </>
          )}
        </div>
        {acknowledgementMessage && <div className="wmk-pdf-ack-status" role="status">{acknowledgementMessage}</div>}
        <footer className="wmk-pdf-footer">
          <button type="button" className="btn btn-muted" onClick={() => setPageNumber((page) => Math.max(1, page - 1))} disabled={!pdf || pageNumber <= 1}>หน้าก่อนหน้า</button>
          <span>หน้า {pdf ? pageNumber : '—'} / {pdf?.numPages ?? '—'}</span>
          <button type="button" className="btn btn-muted" onClick={() => setPageNumber((page) => Math.min(pdf?.numPages || 1, page + 1))} disabled={!pdf || pageNumber >= pdf.numPages}>หน้าถัดไป</button>
        </footer>
      </section>
    </div>
  );
}
