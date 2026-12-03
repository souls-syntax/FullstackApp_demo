/**
 * Certificate Service — real backend calls for issuance, verification, and
 * downloading/previewing the generated PDF. Students can never self-issue;
 * only Faculty/Head Admin can, and only for a passing Final Exam result.
 */
import { apiPost, apiGet, apiGetBlob } from './apiClient';
import type { ApiResult } from '../types';
import { getErrorMessage } from '../utils/helpers';

export interface Certificate {
  certId: string;
  studentName: string;
  examTitle: string;
  percentage: number;
  grade: string;
  issuedAt?: string;
}

export interface CertificateVerification {
  certId?: string;
  studentName?: string;
  examTitle?: string;
  percentage?: number;
  grade?: string;
  valid: boolean;
}

export const issueCertificate = async (resultId: number): Promise<ApiResult<{ certificate: Certificate }>> => {
  try { return { success: true, certificate: await apiPost<Certificate>(`/certificates/issue/${resultId}`) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

/** Public lookup — no auth required. Returns { valid: false } rather than throwing if not found. */
export const verifyCertificate = async (certId: string): Promise<CertificateVerification> =>
  apiGet<CertificateVerification>(`/certificates/verify/${certId}`);

const downloadBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};

export const downloadCertificate = async (resultId: number, studentName?: string): Promise<ApiResult> => {
  try {
    const blob = await apiGetBlob(`/certificates/${resultId}`);
    downloadBlob(blob, `TestNexus_Certificate_${(studentName || 'Student').replace(/\s+/g, '_')}.pdf`);
    return { success: true };
  } catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

/** Returns an object URL for inline preview (e.g. in an <iframe>/<object>) — caller should revoke it when done. */
export const previewCertificateUrl = async (resultId: number): Promise<string> => {
  const blob = await apiGetBlob(`/certificates/${resultId}/preview`);
  return URL.createObjectURL(blob);
};
