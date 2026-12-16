import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { authApi } from '../../services/gas/authApi';
import { uploadNewDocumentFile, type UploadDocumentResult } from './uploadFileForm';
import './upload-document.css';

interface UploadJob {
  key: string;
  file: File;
  subject: string;
  sender: string;
}

interface UploadDocumentModalProps {
  token: string;
  onClose: () => void;
  onUploaded: () => void | Promise<void>;
}

const MAX_FILE_SIZE = 15 * 1024 * 1024;

function fileKey(file: File): string {
  return `${file.name}|${file.size}|${file.lastModified}`;
}

function subjectFromFilename(name: string): string {
  return name.replace(/\.pdf$/i, '').replace(/^\s*\d+\s*[-_.]?\s*/, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
}

function formatFileSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadDocumentModal({ token, onClose, onUploaded }: UploadDocumentModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [defaultSender, setDefaultSender] = useState('สพป.ชม.2');
  const [operationMode, setOperationMode] = useState('normal');
  const [loadingDefaults, setLoadingDefaults] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState('');
  const [failed, setFailed] = useState<Array<{ subject: string; message: string }>>([]);
  const [dragging, setDragging] = useState(false);
  const onCloseRef = useRef(onClose);
  const uploadingRef = useRef(uploading);
  onCloseRef.current = onClose;
  uploadingRef.current = uploading;

  useEffect(() => {
    let active = true;
    authApi.getApplicationSettings(token)
      .then((settings) => {
        if (!active) return;
        const defaults = (settings.defaults || {}) as { fromSender?: string; operationMode?: string };
        if (defaults.fromSender) setDefaultSender(defaults.fromSender);
        if (defaults.operationMode) setOperationMode(defaults.operationMode);
      })
      .catch(() => undefined)
      .finally(() => { if (active) setLoadingDefaults(false); });
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !uploadingRef.current) onCloseRef.current(); };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [token]);

  function addFiles(incoming: FileList | File[]) {
    const selected = Array.from(incoming);
    const invalidType = selected.find((file) => !/\.pdf$/i.test(file.name) && file.type !== 'application/pdf' && file.type !== 'application/octet-stream');
    if (invalidType) { setError(`ไฟล์ ${invalidType.name} ไม่ใช่ PDF`); return; }
    const oversized = selected.find((file) => file.size > MAX_FILE_SIZE);
    if (oversized) { setError(`ไฟล์ ${oversized.name} มีขนาดเกิน 15 MB`); return; }
    setError('');
    setJobs((current) => {
      const next = new Map(current.map((job) => [job.key, job]));
      selected.forEach((file) => {
        const key = fileKey(file);
        if (!next.has(key)) next.set(key, { key, file, subject: subjectFromFilename(file.name), sender: defaultSender });
      });
      return [...next.values()];
    });
  }

  function updateJob(key: string, field: 'subject' | 'sender', value: string) {
    setJobs((current) => current.map((job) => job.key === key ? { ...job, [field]: value } : job));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!jobs.length || uploading) return;
    const invalid = jobs.find((job) => !job.subject.trim() || !job.sender.trim());
    if (invalid) { setError(`กรุณากรอกเรื่องและหน่วยงานผู้ส่งให้ครบ: ${invalid.file.name}`); return; }
    if (operationMode !== 'normal') {
      const detail = operationMode === 'acting'
        ? 'หนังสือทั้งหมดจะใช้โหมดรองรักษาการ'
        : 'หนังสือทั้งหมดจะข้ามคิวรองผู้อำนวยการและส่งตรงผู้อำนวยการ';
      if (!window.confirm(`ยืนยันการดำเนินงาน?\n${detail}`)) return;
    }
    const summary = jobs.map((job, index) => `${index + 1}. ${job.subject} — ${job.sender}`).join('\n');
    if (!window.confirm(`ยืนยันเพิ่มหนังสือ ${jobs.length} ฉบับ?\nระบบจะบันทึก PDF แยกฉบับและออกเลขรับต่อเนื่อง\n\n${summary}`)) return;

    setUploading(true);
    setError('');
    setFailed([]);
    setProgress(0);
    const completed: UploadDocumentResult[] = [];
    const failures: Array<{ job: UploadJob; message: string }> = [];

    for (let index = 0; index < jobs.length; index += 1) {
      const job = jobs[index];
      setProgressLabel(`กำลังเพิ่ม ${index + 1}/${jobs.length} — ${job.subject}`);
      setProgress(Math.round((index / jobs.length) * 100));
      try {
        const result = await uploadNewDocumentFile(job.file, {
          sessionToken: token,
          fromSender: job.sender.trim(),
          subject: job.subject.trim(),
          operationMode,
          sourceNames: JSON.stringify([job.file.name]),
        });
        if (!result.success) throw new Error(result.message || 'บันทึกเอกสารไม่สำเร็จ');
        completed.push(result);
      } catch (reason) {
        failures.push({ job, message: reason instanceof Error ? reason.message : String(reason || 'ไม่ทราบสาเหตุ') });
      }
      setProgress(Math.round(((index + 1) / jobs.length) * 100));
    }

    setUploading(false);
    setProgressLabel('');
    if (completed.length) await onUploaded();
    if (failures.length) {
      setJobs(failures.map(({ job }) => job));
      setFailed(failures.map(({ job, message }) => ({ subject: job.subject, message })));
      setError(`เพิ่มสำเร็จ ${completed.length} ฉบับ และไม่สำเร็จ ${failures.length} ฉบับ — รายการที่ไม่สำเร็จยังคงอยู่เพื่อให้ลองใหม่`);
      return;
    }
    onClose();
  }

  return (
    <div className="modal-backdrop wmk-v303-upload-backdrop wmk-react-upload-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !uploading) onClose(); }}>
      <section className="modal-panel upload-single-window-panel wmk-v303-upload-panel wmk-react-upload-panel" role="dialog" aria-modal="true" aria-labelledby="wmk-upload-title">
        <header className="wmk-v303-upload-header">
          <div className="wmk-v303-upload-heading"><span className="wmk-v303-upload-heading-icon" aria-hidden="true">↑</span><div><small>WMK SARABAN / IMPORT DOCUMENTS</small><h2 id="wmk-upload-title">นำเข้าหนังสือรับเรื่องใหม่</h2><p>เลือก PDF หลายฉบับ กำหนดรายละเอียด และเลือกเส้นทางดำเนินงาน</p></div></div>
          <button type="button" className="wmk-v303-upload-close close-modal" aria-label="ปิด" disabled={uploading} onClick={onClose}>×</button>
        </header>
        <div className="wmk-v303-upload-steps"><span><b>1</b> เลือกไฟล์ PDF</span><span><b>2</b> ตรวจชื่อเรื่องและผู้ส่ง</span><span><b>3</b> การดำเนินงาน</span></div>
        <form className="space-y-4 wmk-v303-upload-form" onSubmit={submit}>
          <input type="hidden" name="sessionToken" value={token} readOnly />
          <section className="wmk-v303-upload-section">
            <div className="wmk-v303-upload-section-title"><strong>01 · เลือกเอกสาร PDF</strong><span>ไม่เกิน 15 MB ต่อไฟล์</span></div>
            <div className={`wmk-v303-upload-dropzone wmk-v304-dropzone ${dragging ? 'is-dragover' : ''} ${jobs.length ? 'has-files' : ''}`} role="button" tabIndex={0} aria-label="ลากไฟล์ PDF มาวาง หรือกดเลือกไฟล์จากอุปกรณ์" onClick={() => inputRef.current?.click()} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); inputRef.current?.click(); } }} onDragEnter={(event) => { event.preventDefault(); setDragging(true); }} onDragOver={(event) => event.preventDefault()} onDragLeave={(event) => { if (event.currentTarget === event.target) setDragging(false); }} onDrop={(event) => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}>
              <div className="wmk-v304-drop-illustration" aria-hidden="true">⇧</div><strong>ลากไฟล์ PDF มาวางที่นี่</strong><small>หรือเลือกไฟล์จากเครื่อง · เพิ่มได้หลายไฟล์</small>
              <button type="button" id="wmk-upload-browse" className="wmk-v304-browse-btn" onClick={(event) => { event.stopPropagation(); inputRef.current?.click(); }}>＋ เลือกไฟล์ PDF</button>
              <span className="wmk-v304-drop-status" role="status" aria-live="polite">{jobs.length ? `เลือกแล้ว ${jobs.length} ไฟล์ PDF · ลากเพิ่มได้` : 'ยังไม่ได้เลือกไฟล์'}</span>
              <input ref={inputRef} className="wmk-v305-picker" type="file" accept="application/pdf,.pdf" multiple aria-label="เลือกเอกสาร PDF" onChange={(event) => { if (event.target.files) addFiles(event.target.files); event.target.value = ''; }} />
            </div>
          </section>
          <section className="wmk-v303-upload-section wmk-v303-upload-files">
            <div className="wmk-v303-upload-section-title"><strong>02 · ตรวจสอบชื่อเรื่องและหน่วยงานผู้ส่ง</strong><span>{jobs.length ? `${jobs.length} ไฟล์` : 'ยังไม่เลือกไฟล์'}</span></div>
            <div className="wmk-upload-list-hint">แก้ไข “เรื่อง” และ “จาก” ได้ทันทีในทุกกล่อง</div>
            <div className="multi-file-click-list wmk-upload-scroll-list">
              {!jobs.length && <div className="multi-file-empty">ยังไม่ได้เลือกไฟล์ PDF</div>}
              {jobs.map((job, index) => (
                <section key={job.key} className="selected-file-card wmk-v305-file-box">
                  <header className="wmk-v305-file-head"><span className="selected-file-number">{index + 1}</span><span className="wmk-v305-file-title"><b title={job.file.name}>{job.file.name}</b><small>{formatFileSize(job.file.size)} · PDF</small></span><button type="button" className="wmk-upload-remove" disabled={uploading} aria-label={`นำไฟล์ ${job.file.name} ออก`} onClick={() => setJobs((current) => current.filter((item) => item.key !== job.key))}>×</button></header>
                  <div className="wmk-v305-file-fields"><label><span>เรื่อง <em>*</em></span><input className="input selected-file-subject" value={job.subject} maxLength={1000} required disabled={uploading} onChange={(event) => updateJob(job.key, 'subject', event.target.value)} /></label><label><span>จาก (หน่วยงานผู้ส่ง) <em>*</em></span><input className="input selected-file-sender" value={job.sender} maxLength={500} required disabled={uploading} onChange={(event) => updateJob(job.key, 'sender', event.target.value)} /></label></div>
                </section>
              ))}
            </div>
          </section>
          <fieldset className="operation-picker wmk-v303-operation-picker" disabled={uploading || loadingDefaults}>
            <legend>03 · เลือกเส้นทางการดำเนินงาน</legend>
            <label className="operation-option operation-normal"><input type="radio" name="operationMode" value="normal" checked={operationMode === 'normal'} onChange={() => setOperationMode('normal')} /><span><b>1. ปกติ</b><small>ธุรการ → รองผู้อำนวยการ → ผู้อำนวยการ</small></span></label>
            <label className="operation-option operation-acting-option"><input type="radio" name="operationMode" value="acting" checked={operationMode === 'acting'} onChange={() => setOperationMode('acting')} /><span><b>2. รองรักษาการ</b><small>รองผู้อำนวยการรักษาการแทนผู้อำนวยการ</small></span></label>
            <label className="operation-option operation-director-option"><input type="radio" name="operationMode" value="director" checked={operationMode === 'director'} onChange={() => setOperationMode('director')} /><span><b>3. รองผู้อำนวยการไม่อยู่</b><small>ส่งตรงให้ผู้อำนวยการดำเนินงาน</small></span></label>
          </fieldset>
          {error && <p className="wmk-upload-error" role="alert">{error}</p>}
          {failed.length > 0 && <div className="wmk-upload-failed-list">{failed.map((item) => <p key={`${item.subject}-${item.message}`}><strong>{item.subject}</strong><small>{item.message}</small></p>)}</div>}
          {uploading && <div className="wmk-upload-progress" role="status"><div>{progressLabel}</div><div className="ack-all-progress"><div style={{ width: `${progress}%` }} /></div></div>}
          <div className="upload-two-actions wmk-v303-upload-footer"><span className="wmk-v303-upload-footer-note">{loadingDefaults ? 'กำลังโหลดค่าเริ่มต้น…' : 'ตรวจสอบข้อมูลทุกฉบับก่อนนำเข้า'}</span><button type="button" className="btn btn-muted close-modal" disabled={uploading} onClick={onClose}>ยกเลิก</button><button type="submit" className="btn btn-add-book upload-add-book-blue" disabled={!jobs.length || uploading || loadingDefaults}>{uploading ? `กำลังเพิ่ม ${progress}%` : `＋ เพิ่มหนังสือ ${jobs.length || ''}`}</button></div>
        </form>
      </section>
    </div>
  );
}
