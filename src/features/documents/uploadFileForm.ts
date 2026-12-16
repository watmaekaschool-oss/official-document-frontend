import { documentApi } from '../../services/gas/documentApi';

export interface UploadDocumentFields {
  sessionToken: string;
  fromSender: string;
  subject: string;
  operationMode: string;
  sourceNames: string;
}

export interface UploadDocumentResult {
  success: boolean;
  docId?: string;
  recvNo?: string;
  message?: string;
}

export async function uploadNewDocumentFile(file: File, fields: UploadDocumentFields): Promise<UploadDocumentResult> {
  const header = await file.slice(0, 1024).text();
  if (!header.includes('%PDF-')) throw new Error('ไม่พบส่วนหัว PDF กรุณาตรวจสอบไฟล์');
  if (file.type && file.type !== 'application/pdf' && file.type !== 'application/octet-stream') {
    throw new Error('ชนิดไฟล์ไม่ตรงกับ PDF');
  }

  const uploadFile = file.type === 'application/pdf'
    ? file
    : new File([file], file.name, { type: 'application/pdf', lastModified: file.lastModified });
  const form = document.createElement('form');
  form.method = 'post';
  form.enctype = 'multipart/form-data';
  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.name = 'pdfFile';
  const transfer = new DataTransfer();
  transfer.items.add(uploadFile);
  fileInput.files = transfer.files;
  form.appendChild(fileInput);
  document.body.appendChild(form);

  try {
    return await documentApi.uploadNewDocument(form) as UploadDocumentResult;
  } finally {
    form.remove();
  }
}
