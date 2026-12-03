import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import { previewCertificateUrl, downloadCertificate } from '../../../services/certificateService';
import type { ExamResultSummary } from '../../../types';
import { getErrorMessage } from '../../../utils/helpers';

export default function MyCertificates() {
  const { state } = useAuth();
  const { examHistory } = state;
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFor, setPreviewFor] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const issued = examHistory.filter(r => r.certificateIssued);
  const pending = examHistory.filter(r => r.pass && !r.certificateIssued && r.showResult !== false && r.isFinalExam);

  const openPreview = async (r: ExamResultSummary) => {
    setBusyId(r.id);
    try {
      const url = await previewCertificateUrl(r.id);
      setPreviewUrl(url); setPreviewFor(r.examTitle);
    } catch (err) {
      alert(getErrorMessage(err, 'Could not load your certificate.'));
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
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary mb-4" onClick={closePreview}>
          ← Back to My Certificates
        </button>
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card overflow-hidden">
          <div className="px-4 py-2.5 border-b border-line font-semibold text-[13px] text-foreground">{previewFor}</div>
          <iframe title="Certificate preview" src={previewUrl} className="w-full h-[75vh] border-none" />
        </div>
      </div>
    );
  }

  if (issued.length === 0 && pending.length === 0) {
    return (
      <div className="text-center px-5 py-15 text-muted">
        <div className="text-[44px] mb-3">🏆</div>
        <div className="font-display text-[17px] text-foreground mb-1.5">No Certificates Yet</div>
        <div className="text-[13px]">Pass a <strong>Final Exam</strong> and the Head Admin will issue your certificate here. Unit exams do not generate certificates.</div>
      </div>
    );
  }

  return (
    <div>
      {issued.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 shadow-card mb-3.5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="font-display text-[15px] font-bold text-secondary">🏆 Issued Certificates</div>
              <div className="text-[11.5px] text-muted mt-0.5">{issued.length} certificate{issued.length !== 1 ? 's' : ''} issued by the Head Admin</div>
            </div>
            <Badge cls="b-yellow">{issued.length} issued</Badge>
          </div>
          <div className="flex flex-col gap-2.5 mt-1">
            {issued.map(r => (
              <div key={r.id} className="flex items-center justify-between px-3.5 py-3 bg-surface-2 rounded-[10px] border border-[rgba(245,158,11,0.25)]">
                <div>
                  <div className="font-bold text-sm mb-0.75 text-foreground">
                    {r.examTitle}
                    {r.isFinalExam && <Badge cls="b-red" style={{ marginLeft: 6 }}>🏁 Final</Badge>}
                  </div>
                  <div className="text-xs text-muted">
                    📅 {r.date} · Score: <strong className="text-accent">{r.pct}%</strong> · Grade: <strong>{r.grade}</strong>
                  </div>
                  {r.certId && (
                    <div className="text-[11px] text-muted mt-0.75 font-mono">
                      Cert ID: {r.certId}
                    </div>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" disabled={busyId === r.id} onClick={() => openPreview(r)}>
                    {busyId === r.id ? '…' : '📄 View Certificate'}
                  </button>
                  <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary" disabled={busyId === r.id} onClick={() => downloadCertificate(r.id, r.studentName)}>⬇</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {pending.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="font-display text-[15px] font-bold text-secondary">⏳ Awaiting Certificate</div>
              <div className="text-[11.5px] text-muted mt-0.5">You passed a Final Exam — the Head Admin will issue your certificate soon</div>
            </div>
          </div>
          <div className="flex flex-col gap-2 mt-1">
            {pending.map(r => (
              <div key={r.id} className="flex items-center justify-between px-3.5 py-2.75 bg-surface-2 rounded-[10px] border border-line">
                <div>
                  <div className="font-semibold text-[13px] mb-0.5 text-foreground">{r.examTitle}</div>
                  <div className="text-xs text-muted">
                    📅 {r.date} · Score: <strong className="text-accent">{r.pct}%</strong> · Grade: <strong>{r.grade}</strong>
                  </div>
                </div>
                <Badge cls="b-yellow">⏳ Pending</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
