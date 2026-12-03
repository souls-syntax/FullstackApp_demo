import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import { fetchExamResults } from '../../../services/resultService';
import { issueCertificate, previewCertificateUrl, downloadCertificate } from '../../../services/certificateService';
import type { Exam, ExamResultSummary } from '../../../types';
import { getErrorMessage } from '../../../utils/helpers';

interface Row {
  exam: Exam;
  r: ExamResultSummary;
}

/**
 * Certificates are issued manually by the Head Admin (or faculty) once a
 * student passes an exam marked "Final Exam". Pulls results for every Final
 * Exam and merges them client-side, since there's no single "all results" endpoint.
 */
export default function Certificates() {
  const { state } = useAuth();
  const { exams } = state;
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFor, setPreviewFor] = useState<string | null>(null);

  const finalExams = exams.filter(e => e.isFinalExam);

  const load = () => {
    setLoading(true); setLoadErr('');
    Promise.all(finalExams.map(e => fetchExamResults(e.id).then(results => results.filter(r => r.pass).map(r => ({ exam: e, r })))))
      .then(lists => setRows(lists.flat()))
      .catch(err => setLoadErr(err.message || 'Could not load results.'))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [exams.length]);

  const issue = async (resultId: number) => {
    setBusyId(resultId);
    const res = await issueCertificate(resultId);
    setBusyId(null);
    if (!res.success) { alert(res.error || 'Could not issue this certificate.'); return; }
    setRows(rs => rs.map(row => row.r.id === resultId
      ? { ...row, r: { ...row.r, certificateIssued: true, certId: res.certificate.certId, certIssuedDate: res.certificate.issuedAt } }
      : row));
  };

  const openPreview = async (resultId: number, studentName: string) => {
    setBusyId(resultId);
    try {
      const url = await previewCertificateUrl(resultId);
      setPreviewUrl(url); setPreviewFor(studentName);
    } catch (err) {
      alert(getErrorMessage(err, 'Could not load the certificate preview.'));
    } finally {
      setBusyId(null);
    }
  };

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null); setPreviewFor(null);
  };

  if (previewUrl) {
    return (
      <div>
        <div className="mb-3.5 flex items-center justify-between gap-2.5 flex-wrap">
          <div className="px-4 py-2.5 font-semibold text-[13px] text-foreground">{previewFor}'s Certificate</div>
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed mb-4" onClick={closePreview}>← Back to Certificates</button>
        </div>
        <div className="bg-surface border border-line rounded-2xl shadow-card overflow-hidden">
          <iframe title="Certificate preview" src={previewUrl} className="w-full h-[75vh] border-none" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="font-display text-[15px] font-bold text-secondary">Certificates</div>
          <div className="text-[11.5px] text-muted mt-0.5">Only Final Exams are eligible for certificates. Issue a certificate once a student has passed — students cannot self-issue.</div>
        </div>
        <Badge cls="b-green">{rows.length} eligible result{rows.length !== 1 ? 's' : ''}</Badge>
      </div>
      {loading ? (
        <div className="text-center p-7.5 text-[13px] text-muted">Loading…</div>
      ) : loadErr ? (
        <div className="text-center p-7.5 text-[13px] text-danger">⚠️ {loadErr}</div>
      ) : rows.length === 0 ? (
        <div className="text-center p-7.5 text-[13px] text-muted">No passing Final Exam submissions yet. Only exams marked as <strong>🏁 Final Exam</strong> are eligible for certificates.</div>
      ) : (
        <div className="overflow-x-auto border border-line rounded-[10px]">
          <table className="w-full border-collapse"><thead><tr className="bg-surface-2">
            <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Student</th><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Exam</th><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Score</th><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Grade</th><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Date</th><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Certificate</th>
          </tr>
          </thead>
            <tbody>{rows.map(({ exam, r }) => (
              <tr key={r.id} className="hover:bg-[rgba(43,127,184,.03)]">
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground font-semibold">{r.studentName || 'Student'}</td>
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{exam.title} {exam.isFinalExam && <Badge cls="b-red">🏁 Final</Badge>}</td>
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line font-bold text-accent">{r.pct}%</td>
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground"><Badge cls="b-green">{r.grade}</Badge></td>
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-xs text-muted">{r.date}</td>
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">
                  {r.certificateIssued ? (
                    <div className="flex gap-1.5 items-center">
                      <Badge cls="b-yellow">🏆 Issued</Badge>
                      <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busyId === r.id} onClick={() => openPreview(r.id, r.studentName)}>{busyId === r.id ? '…' : 'View'}</button>
                      <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busyId === r.id} onClick={() => downloadCertificate(r.id, r.studentName)}>⬇</button>
                    </div>
                  ) : (
                    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busyId === r.id} onClick={() => issue(r.id)}>
                      {busyId === r.id ? 'Issuing…' : '🏆 Issue Certificate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
