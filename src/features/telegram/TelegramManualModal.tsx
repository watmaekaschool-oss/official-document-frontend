import { useState } from 'react';
import type { FormEvent } from 'react';
import { adminApi } from '../../services/gas/adminApi';
import type { WmkDocument } from '../../services/gas/authApi';
import './telegram-manual.css';

interface TelegramManualModalProps {
  token: string;
  document: WmkDocument;
  onClose: () => void;
  onSent: () => void | Promise<void>;
}

export function TelegramManualModal({ token, document, onClose, onSent }: TelegramManualModalProps) {
  const [message, setMessage] = useState(`📄 ${document.recvNo}\n${document.subject}\nจาก: ${document.fromSender || '-'}`);
  const [fileName] = useState('ระบบจะแนบ PDF จาก Google Drive โดยตรง');
  const fileReady = true;
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !fileReady || !message.trim()) return;
    setSending(true); setError(''); setStatus('กำลังส่ง PDF ไปยัง Telegram…');
    try {
      const result = await adminApi.sendTelegramDocument(token, {
        docId: document.docId,
        message: message.trim(),
        images: [],
        attachPdf: true,
      }) as { success?: boolean; sent?: string[]; reason?: string };
      if (result.success !== true) throw new Error(result.reason || 'ส่ง Telegram ไม่สำเร็จ');
      setStatus('ส่งเอกสารไปยัง Telegram เรียบร้อยแล้ว');
      await onSent();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ส่ง Telegram ไม่สำเร็จ');
      setStatus('');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="wmk-telegram-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !sending) onClose(); }}>
      <section className="wmk-telegram-modal" role="dialog" aria-modal="true" aria-labelledby="wmk-telegram-title">
        <header><div><small>WMK SARABAN / TELEGRAM</small><h2 id="wmk-telegram-title">แจ้งเตือน Telegram</h2><p>{document.recvNo} · {document.subject}</p></div><button type="button" aria-label="ปิด" disabled={sending} onClick={onClose}>×</button></header>
        <form onSubmit={submit}>
          <div className={`wmk-telegram-file ${fileReady ? 'is-ready' : ''}`}><span>PDF</span><div><strong>{fileName}</strong><small>พร้อมแนบส่ง Telegram</small></div></div>
          <label>ข้อความประกอบการส่ง<textarea className="input" rows={5} maxLength={1500} value={message} onChange={(event) => setMessage(event.target.value)} required disabled={sending} /></label>
          <p className="wmk-telegram-note">ระบบจะใช้ Bot Token และ Chat ID ที่กำหนดใน Script Properties เท่านั้น ไม่รับ Token หรือ Chat ID จากหน้าเว็บ</p>
          {error && <p className="wmk-telegram-error" role="alert">{error}</p>}
          {status && <p className="wmk-telegram-status" role="status">{status}</p>}
          <footer><button className="btn btn-muted" type="button" disabled={sending} onClick={onClose}>ปิด</button><button className="btn btn-primary" type="submit" disabled={!fileReady || sending || !message.trim()}>{sending ? 'กำลังส่ง…' : 'ส่ง PDF ไปยัง Telegram'}</button></footer>
        </form>
      </section>
    </div>
  );
}
