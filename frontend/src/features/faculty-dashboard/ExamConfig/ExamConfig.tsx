import React, { useState, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { byType, checkAccess, getErrorMessage } from '../../../utils/helpers';
import { Badge } from '../../../components/Badge/Badge';
import Modal from '../../../components/Modal/Modal';
import { downloadExamMCQTemplate, parseMCQWorkbook, type ParsedQuestionsResult } from '../../../utils/bulkQuestions';
import {
  createExam, updateExam, deleteExam, closeExam, openExam, toggleExamResult, appendMcqQuestions,
} from '../../../services/examService';
import { addQuestion } from '../../../services/questionService';
import type { Exam, ExamMode, MCQQuestion, CodingQuestion, SqlQuestion, WebDevQuestion, ApiResult } from '../../../types';
import type { Action } from '../../../store/reducer';

type Dispatch = React.Dispatch<Action>;

const MODES: Array<{ id: ExamMode; icon: string; name: string; desc: string }> = [
  { id: 'mcq', icon: '📝', name: 'MCQ Only', desc: 'Multiple choice' },
  { id: 'coding', icon: '💻', name: 'Coding Only', desc: 'Programming' },
  { id: 'sql', icon: '🗄', name: 'SQL Only', desc: 'Database' },
  { id: 'webdev', icon: '🌐', name: 'Web Dev', desc: 'HTML/CSS/JS' },
  { id: 'both', icon: '🎯', name: 'MCQ+Coding', desc: 'Both' },
  { id: 'all', icon: '🚀', name: 'All Sections', desc: 'Everything' },
];

import type { ExamFormState } from '../../../types';

export default function ExamConfig() {
  const { state, dispatch } = useAuth();
  const { exams, allQ, modal, deleteExamId, bulkExamId, editExamId } = state;
  const examForm = state.examForm;
  const mcqQ = byType(allQ, 'mcq') as MCQQuestion[], codingQ = byType(allQ, 'coding') as CodingQuestion[],
    sqlQ = byType(allQ, 'sql') as SqlQuestion[], webQ = byType(allQ, 'webdev') as WebDevQuestion[];
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null); // per-row action in flight (close/open/delete/toggle)
  const [confirmAction, setConfirmAction] = useState<{ examId: number; type: "close" | "open"; } | null>(null);

  const blankForm: ExamFormState = { title: '', mode: 'both', duration: 75, date: '', startTime: '', endTime: '', instructions: '', showResult: true, isFinalExam: false, webcamEnabled: true, maxTabSwitches: 5, randomizeQ: false, randomizeOpts: false, negativeMarking: false, negativeMarkPercent: 0, passingMarks: 0, mcqIds: [], codingIds: [], sqlIds: [], webIds: [] };

  const replaceExam = (updated: Exam) => dispatch({ type: 'SET', payload: { exams: exams.map(e => e.id === updated.id ? updated : e) } });

  const openCreate = () => dispatch({ type: 'SET', payload: { modal: 'create-exam', examForm: blankForm, editExamId: null } });

  const formatTime = (value?: string | null) => {
    if (!value) return "";
    const d = new Date(value);
    return d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };

  const openEdit = (e: Exam) => {
    dispatch({
      type: 'SET', payload: {
        modal: 'create-exam', editExamId: e.id,
        examForm: {
          title: e.title, mode: e.mode, duration: e.duration, date: e.date || '',
          startTime: formatTime(e.startTime),
          endTime: formatTime(e.endTime),
          instructions: e.instructions || '', showResult: e.showResult !== false, isFinalExam: !!e.isFinalExam,
          webcamEnabled: e.webcamEnabled !== false, maxTabSwitches: e.maxTabSwitches ?? 5, randomizeQ: !!e.randomizeQ, randomizeOpts: !!e.randomizeOpts,
          negativeMarking: e.negativeMarking, negativeMarkPercent: e.negativeMarkPercent, passingMarks: e.passingMarks,
          mcqIds: (e.mcqQ || []).map(q => q.id), codingIds: (e.codingP || []).map(q => q.id),
          sqlIds: (e.sqlP || []).map(q => q.id), webIds: (e.webP || []).map(q => q.id),
        } satisfies ExamFormState,
      },
    });
  };

  const buildExamObj = (f: ExamFormState): Partial<Exam> => {
    return {
      title: f.title.trim(), mode: f.mode, duration: f.duration || 75,
      startTime: f.date && f.startTime ? `${f.date}T${f.startTime}:00` : null,
      endTime: f.date && f.endTime ? `${f.date}T${f.endTime}:00` : null,
      showResult: f.showResult !== false, isFinalExam: !!f.isFinalExam,
      webcamEnabled: f.webcamEnabled !== false, maxTabSwitches: f.maxTabSwitches || 5, randomizeQ: !!f.randomizeQ, randomizeOpts: !!f.randomizeOpts,
      negativeMarking: !!f.negativeMarking, negativeMarkPercent: f.negativeMarkPercent ?? 0, passingMarks: f.passingMarks ?? 0,
      mcqQ: mcqQ.filter(q => (f.mcqIds || []).includes(q.id)),
      codingP: codingQ.filter(q => (f.codingIds || []).includes(q.id)),
      sqlP: sqlQ.filter(q => (f.sqlIds || []).includes(q.id)),
      webP: webQ.filter(q => (f.webIds || []).includes(q.id)),
    };
  };

  const persist = async () => {
    if (!examForm) return;
    setFormErr("");
    const title = examForm.title.trim();
    if (!title) {
      setFormErr("Exam title is required.");
      return;
    }
    if (title.length > 100) {
      setFormErr("Exam title cannot exceed 100 characters.");
      return;
    }
    const start = new Date(`${examForm.date}T${examForm.startTime}:00`);
    const end = new Date(`${examForm.date}T${examForm.endTime}:00`);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      setFormErr("Please select valid date and time.");
      return;
    }
    if (start >= end) {
      setFormErr("End time must be later than start time.");
      return;
    }

    const exists = exams.some(e =>
      e.id !== editExamId &&
      e.title.trim().toLowerCase() === title.toLowerCase()
    );
    if (exists) {
      setFormErr("An exam with this title already exists.");
      return;
    }
    if (
      examForm.duration < 15 ||
      examForm.duration > 300
    ) {
      setFormErr("Duration must be between 15 and 300 minutes.");
      return;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selected = new Date(examForm.date);
    selected.setHours(0, 0, 0, 0);
    if (examForm.date && selected < today) {
      setFormErr("Exam date cannot be in the past.");
      return;
    }
    if (examForm.date && examForm.startTime) {
      const now = new Date();
      const selectedDate = new Date(examForm.date);
      selectedDate.setHours(0, 0, 0, 0);
      const currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0);
      if (selectedDate.getTime() === currentDate.getTime()) {
        const [hours, minutes] = examForm.startTime.split(":").map(Number);
        const startDateTime = new Date();
        startDateTime.setHours(hours, minutes, 0, 0);
        if (startDateTime <= now) {
          setFormErr("Start time must be later than the current time.");
          return;
        }
      }
    }
    const totalQuestions =
      examForm.mcqIds.length +
      examForm.codingIds.length +
      examForm.sqlIds.length +
      examForm.webIds.length;
    if (totalQuestions === 0) {
      setFormErr("Please select at least one question.");
      return;
    }
    if (examForm.mode === "mcq" && examForm.mcqIds.length === 0) {
      setFormErr("Please select at least one MCQ question.");
      return;
    }

    if (examForm.mode === "coding" && examForm.codingIds.length === 0) {
      setFormErr("Please select at least one coding problem.");
      return;
    }

    if (examForm.mode === "sql" && examForm.sqlIds.length === 0) {
      setFormErr("Please select at least one SQL problem.");
      return;
    }

    if (examForm.mode === "webdev" && examForm.webIds.length === 0) {
      setFormErr("Please select at least one Web Development problem.");
      return;
    }

    if (examForm.mode === "both") {
      if (
        examForm.mcqIds.length === 0 ||
        examForm.codingIds.length === 0
      ) {
        setFormErr("MCQ + Coding exams require at least one MCQ and one Coding question.");
        return;
      }
    }

    if (examForm.mode === "all") {
      if (
        examForm.mcqIds.length === 0 ||
        examForm.codingIds.length === 0 ||
        examForm.sqlIds.length === 0 ||
        examForm.webIds.length === 0
      ) {
        setFormErr("All Sections exams require at least one question from every section.");
        return;
      }
    }
    setSaving(true);
    const exam = buildExamObj(examForm);
    const res = editExamId ? await updateExam(editExamId, exam) : await createExam(exam);
    setSaving(false);
    if (!res.success) { setFormErr(res.error || 'Could not save the exam.'); return; }
    dispatch({
      type: 'SET',
      payload: {
        exams: editExamId ? exams.map(e => e.id === editExamId ? res.exam : e) : [...exams, res.exam],
        modal: null, examForm: null, editExamId: null,
      },
    });
  };
  const saveDraft = () => persist();

  const runRowAction = async (id: number, fn: (id: number) => Promise<ApiResult<{ exam: Exam }>>) => {
    setBusyId(id);
    const res = await fn(id);
    setBusyId(null);
    if (!res.success) { alert(res.error || 'That action failed.'); return; }
    if (res.exam) replaceExam(res.exam);
  };

  const doDelete = async () => {
    if (deleteExamId === null) return;
    setBusyId(deleteExamId);
    const res = await deleteExam(deleteExamId);
    setBusyId(null);
    if (!res.success) { alert(res.error || 'Could not delete exam.'); return; }
    dispatch({ type: 'SET', payload: { exams: exams.filter(e => e.id !== deleteExamId), deleteExamId: null } });
  };

  const nm = examForm?.mode || 'both';
  const needsMCQ = (['mcq', 'both', 'all'] as ExamMode[]).includes(nm), needsCoding = (['coding', 'both', 'all'] as ExamMode[]).includes(nm);
  const needsSQL = (['sql', 'all'] as ExamMode[]).includes(nm), needsWeb = (['webdev', 'all'] as ExamMode[]).includes(nm);

  const setForm = (patch: Partial<ExamFormState>) => dispatch({ type: 'SET', payload: { examForm: { ...examForm!, ...patch } } });

  return (
    <div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div><div className="font-display text-[15px] font-bold text-secondary">Exam Configuration</div><div className="text-[11.5px] text-muted mt-0.5">Create, manage, close or delete exams</div></div>
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={openCreate}>+ Create Exam</button>
        </div>
        {exams.length === 0 && <div className="text-center p-7.5 text-[13px] text-muted">No exams yet.</div>}
        {exams.length > 0 && (
          <div className="overflow-x-auto border border-line rounded-[10px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-surface-2">
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Title</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Mode</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Duration</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Window</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Result</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Approval</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Status</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>{exams.map(e => {
                const a = checkAccess(e), closed = e.status === 'closed', rowBusy = busyId === e.id;
                return (
                  <tr key={e.id} className="hover:bg-[rgba(43,127,184,.03)]">
                    <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground font-semibold">{e.title}{e.isFinalExam && <Badge cls="b-red" style={{ marginLeft: 6 }}>🏁 Final</Badge>}</td>
                    <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground"><Badge cls="b-purple">{e.mode.toUpperCase()}</Badge></td>
                    <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{e.duration}min</td>
                    <td className="px-3.5 py-2.5 border-t border-line text-[11px] text-muted font-mono">
                      {e.startTime && e.endTime ? (
                        <>
                          <div>
                            {new Date(e.startTime).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>

                          <div>
                            {new Date(e.startTime).toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {" - "}
                            {new Date(e.endTime).toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </>
                      ) : (
                        "—"
                      )}</td>
                    <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground"><Badge cls={e.showResult ? 'b-green' : 'b-red'}>{e.showResult ? 'Visible' : 'Hidden'}</Badge></td>
                    <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">
                      {e.status === 'pending_approval' && <Badge cls="b-yellow">⏳ Pending</Badge>}
                      {e.status === 'rejected' && <Badge cls="b-red">✕ Rejected</Badge>}
                      {e.status === 'draft' && <Badge cls="b-blue">📝 Draft</Badge>}
                      {(e.status === "active" || e.status === "closed") && (
                        e.reviewedById === state.currentUser?.id
                          ? <Badge cls="b-purple">🟦 Self Approved</Badge>
                          : <Badge cls="b-green">✓ Approved</Badge>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{closed ? <Badge cls="b-red">Closed</Badge> : e.status === 'draft' ? <Badge cls="b-blue">Draft</Badge> : e.status === 'pending_approval' ? <Badge cls="b-yellow">Pending Approval</Badge> : e.status === 'rejected' ? <Badge cls="b-red">Rejected</Badge> : a.ok ? <Badge cls="b-green">Live</Badge> : a.status === 'upcoming' ? <Badge cls="b-blue">Soon</Badge> : <Badge cls="b-yellow">Expired</Badge>}</td>
                    <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground"><div className="flex flex-wrap gap-1 items-center">
                      {e.status === "pending_approval" && (
                        <Badge cls="b-yellow">
                          ⏳ Waiting for Approval
                        </Badge>
                      )}
                      {(e.status === 'draft' || e.status === 'rejected') && (
                        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" title="Edit exam" onClick={() => openEdit(e)}>✏️ Edit</button>
                      )}
                      {(e.status === "draft" || e.status === "rejected") && (
                        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" title="Bulk questions (Excel)" onClick={() => dispatch({ type: 'SET', payload: { bulkExamId: e.id } })}><i className="ti ti-table-import" aria-hidden="true" /></button>
                      )}

                      {(e.status === "active" || e.status === "closed") && (
                        <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed ${e.showResult !== false
                          ? "bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]"
                          : "bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)]"}`} disabled={rowBusy}
                          title={e.showResult ? "Results visible — click to hide" : "Results hidden — click to release"}
                          onClick={() => runRowAction(e.id, toggleExamResult)}
                        >{e.showResult ? "👁 Visible" : "🔒 Hidden"}
                        </button>
                      )}
                      {e.status !== 'pending_approval' && e.status !== 'rejected' && e.status !== 'draft' && (!closed
                        ? <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={rowBusy} title="Close" onClick={() => setConfirmAction({ examId: e.id, type: "close", })}>{rowBusy ? "Closing..." : "⛔"}</button>
                        : <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={rowBusy} title="Re-open" onClick={() => setConfirmAction({ examId: e.id, type: "open", })}>{rowBusy ? "Opening..." : "↺"}</button>)}
                      {(e.status === "draft" || e.status === "rejected" || e.status === "active" || e.status === "closed") && (
                        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={rowBusy} title="Delete" onClick={() => dispatch({ type: 'SET', payload: { deleteExamId: e.id } })}>🗑</button>
                      )}
                    </div></td>
                  </tr>
                );
              })}</tbody>
            </table></div>
        )}
        {exams.some(e => e.status === 'rejected') && (
          <div className="mt-3 text-xs text-muted">
            {exams.filter(e => e.status === 'rejected').map(e => (
              <div key={e.id} className="py-1.5">⚠️ <strong>{e.title}</strong> was rejected{e.rejectReason ? `: ${e.rejectReason}` : '.'}</div>
            ))}
          </div>
        )}
      </div>

      {deleteExamId && (
        <div className="fixed inset-0 bg-[rgba(22,58,94,.32)] backdrop-blur-[5px] z-500 flex items-center justify-center p-4.5"><div className="bg-surface border border-line-strong rounded-[18px] p-7 max-h-[88vh] overflow-y-auto shadow-card-xl w-90 text-center">
          <div className="text-[44px] mb-3">⚠️</div>
          <div className="font-display text-[17px] font-bold text-danger mb-2">
            Delete Exam?
          </div>
          <div className='font-display text-[17px] font-bold text-foreground mb-2'>{exams.find(e => e.id === deleteExamId)?.title}</div>
          <div className="text-[13px] text-muted mb-5">
            This will permanently remove the exam,
            its question mappings and all related data.
            This action cannot be undone.
          </div>
          <div className="flex gap-2 justify-center">
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busyId === deleteExamId} onClick={doDelete}>{busyId === deleteExamId ? 'Deleting…' : 'Yes, Delete'}</button>
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { deleteExamId: null } })}>Cancel</button>
          </div>

        </div>
        </div>
      )}

      {confirmAction && (
        <div className="fixed inset-0 bg-[rgba(22,58,94,.32)] backdrop-blur-[5px] z-500 flex items-center justify-center p-4.5">
          <div className="bg-surface border border-line-strong rounded-[18px] p-7 shadow-card-xl w-90 text-center">
            <div className="text-[44px] mb-3">{confirmAction.type === "close" ? "⛔" : "↺"}</div>
            <div className="font-display text-[17px] font-bold text-secondary mb-2"> {confirmAction.type === "close" ? "Close this exam?" : "Re-open this exam?"}</div>
            <div className="font-display text-[16px] font-bold text-foreground mb-2"> {exams.find(e => e.id === confirmAction.examId)?.title}</div>
            <div className="text-[13px] text-muted mb-5"> {confirmAction.type === "close" ? "Students will no longer be able to continue attempting this exam." : "This exam will become available again according to its scheduled time."}</div>
            <div className="flex gap-2 justify-center">
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold text-white border border-transparent shadow-card-lg bg-(image:--grad) px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45"
                disabled={busyId === confirmAction.examId} onClick={async () => {
                  const id = confirmAction.examId; const type = confirmAction.type; setConfirmAction(null);
                  await runRowAction(id, type === "close" ? closeExam : openExam);
                }}>{confirmAction.type === "close" ? "Yes, Close" : "Yes, Re-open"}</button>
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg"
                onClick={() => setConfirmAction(null)}
              >Cancel</button>
            </div>
          </div>
        </div>
      )}

      {bulkExamId && (
        <BulkUploadModal
          exam={exams.find(e => e.id === bulkExamId)}
          onSaved={replaceExam}
          onClose={() => dispatch({ type: 'SET', payload: { bulkExamId: null } })}
        />
      )}

      {modal === 'create-exam' && examForm && (
        <Modal title={editExamId ? "✏️ Edit Exam" : "📝 Create New Exam"} onClose={() => dispatch({ type: 'SET', payload: { modal: null } })} width={560}>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Exam Title</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={examForm.title || ''} onChange={e => setForm({ title: e.target.value })} placeholder="Mid-Semester CS Exam" /></div>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Exam Mode</label>
            <div className="grid grid-cols-3 gap-2.5 mt-1.25">{MODES.map(m => (
              <div key={m.id} className={`bg-surface-2 border-2 rounded-[13px] p-3.5 cursor-pointer transition-all text-left select-none ${nm === m.id ? 'border-primary bg-[rgba(43,127,184,.08)]' : 'border-line-strong'} hover:border-primary hover:bg-surface`} onClick={() => setForm({ mode: m.id })}>
                <span className="text-[22px] mb-1.75 block">{m.icon}</span><div className="font-display text-[13px] font-bold mb-0.5 text-secondary">{m.name}</div><div className="text-[11px] text-muted">{m.desc}</div>
              </div>
            ))}</div>
          </div>
          <div className="grid grid-cols-2 gap-2.75">
            <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Duration (min)</label><input className="no-spinner-scroll no-spinner w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="number" min="15" max="300" value={examForm.duration || 75} onChange={e => setForm({ duration: +e.target.value })} onWheel={(e) => e.currentTarget.blur()} /></div>
            <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Date</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="date" value={examForm.date || ''} onChange={e => setForm({ date: e.target.value })} /></div>
          </div>
          <div className="bg-surface-2 rounded-lg px-3.5 py-3 mb-3 border border-line">
            <div className="font-semibold text-xs mb-2.25 text-accent">⏰ Access Window (leave blank = no restriction)</div>
            <div className="grid grid-cols-2 gap-2.75">
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Start Time</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="time" value={examForm.startTime || ''} onChange={e => setForm({ startTime: e.target.value })} /></div>
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">End Time</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="time" value={examForm.endTime || ''} onChange={e => setForm({ endTime: e.target.value })} /></div>
            </div>
          </div>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Instructions for students (optional)</label>
            <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={3} value={examForm.instructions || ''} onChange={e => setForm({ instructions: e.target.value })} placeholder="e.g. No negative marking. Calculators are not allowed. Read each question carefully before answering." />
          </div>
          <div className="bg-surface-2 rounded-lg px-3.5 py-3 mb-3 border border-line">
            <div className="font-semibold text-xs mb-2.25 text-accent">📊 Exam Settings</div>
            <div className="flex gap-4.5 flex-wrap">
              <label className="flex items-center gap-1.75 cursor-pointer text-[12.5px] text-foreground"><input type="checkbox" checked={examForm.showResult !== false} onChange={e => setForm({ showResult: e.target.checked })} className="w-auto" /> Show result to students</label>
              <label className="flex items-center gap-1.75 cursor-pointer text-[12.5px] text-foreground"><input type="checkbox" checked={!!examForm.isFinalExam} onChange={e => setForm({ isFinalExam: e.target.checked })} className="w-auto" /> Mark as Final Exam</label>
            </div>
            <div className="text-[11.5px] text-muted mt-2 leading-[1.6]">
              After saving as a draft, continue the approval workflow from the Faculty Approval Center.
            </div>
          </div>
          <div className="bg-surface-2 rounded-lg px-3.5 py-3 mb-3 border border-line">
            <div className="font-semibold text-xs mb-2.25 text-accent">🔒 Monitoring &amp; Randomization</div>
            <div className="flex flex-col gap-2.5">
              <label className="flex items-center gap-1.75 text-[12.5px] text-foreground">
                <span className="shrink-0"><strong>Max tab switches</strong><br /><span className="text-[11px] text-muted">Auto-submit once a student exceeds this many tab switches</span></span>
                <input type="number" min={1} max={20} value={examForm.maxTabSwitches ?? 5}
                  onChange={e => setForm({ maxTabSwitches: Math.max(1, parseInt(e.target.value, 10) || 5) })}
                  onWheel={(e) => e.currentTarget.blur()}
                  className="w-10 ml-auto no-spinner-scroll no-spinner bg-surface-2 border border-line-strong rounded-[10px] px-2.5 py-1.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" />
              </label>

              <label className="flex items-start gap-1.75 cursor-pointer text-[12.5px] text-foreground">
                <input type="checkbox" checked={examForm.webcamEnabled !== false} onChange={e => setForm({ webcamEnabled: e.target.checked })} className="w-auto mt-0.5" />
                <span><strong>Webcam monitoring</strong><br /><span className="text-[11px] text-muted">Take snapshots every 30 seconds and flag face violations during the exam</span></span>
              </label>

              <label className="flex items-start gap-1.75 cursor-pointer text-[12.5px] text-foreground">
                <input type="checkbox" checked={!!examForm.randomizeQ} onChange={e => setForm({ randomizeQ: e.target.checked })} className="w-auto mt-0.5" />
                <span><strong>Randomize question order</strong><br /><span className="text-[11px] text-muted">Shuffle questions per student so each attempt has a different order</span></span>
              </label>

              <label className="flex items-start gap-1.75 cursor-pointer text-[12.5px] text-foreground">
                <input type="checkbox" checked={!!examForm.randomizeOpts} onChange={e => setForm({ randomizeOpts: e.target.checked })} className="w-auto mt-0.5" />
                <span><strong>Randomize option order</strong><br /><span className="text-[11px] text-muted">Shuffle MCQ answer choices per question to prevent answer pattern copying</span></span>
              </label>
            </div>
          </div>
          {needsMCQ && <QuestionPicker label="MCQ Questions" field="mcqIds" items={mcqQ} examForm={examForm} dispatch={dispatch} render={q => <>{q.q} <span className="text-muted">({q.marks}m)</span></>} />}
          {needsCoding && <QuestionPicker label="Coding Problems" field="codingIds" items={codingQ} examForm={examForm} dispatch={dispatch} render={q => <>{q.title} <span className="text-muted">({q.marks}m)</span></>} />}
          {needsSQL && <QuestionPicker label="SQL Problems" field="sqlIds" items={sqlQ} examForm={examForm} dispatch={dispatch} render={q => <>{q.title} <span className="text-muted">({q.marks}m)</span></>} />}
          {needsWeb && <QuestionPicker label="Web Dev Problems" field="webIds" items={webQ} examForm={examForm} dispatch={dispatch} render={q => <>{q.title} <span className="text-muted">({q.marks}m)</span></>} />}
          {formErr && <div className="bg-[rgba(249,69,96,0.08)] border border-[rgba(249,69,96,0.2)] rounded-lg px-3.25 py-2 mb-3 text-[12.5px] text-danger">⚠️ {formErr}</div>}
          <div className="flex gap-2 mt-1">
            {(() => {
              const currentStatus = editExamId ? exams.find(e => e.id === editExamId)?.status : null;
              if (currentStatus === 'rejected') {
                return (
                  <>
                    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary w-full justify-center cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={!examForm.title || saving} onClick={saveDraft}>{saving ? 'Saving…' : '💾 Save as Draft'}</button>
                  </>
                );
              }
              return (
                <>
                  <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary w-full justify-center px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={!examForm.title || saving} onClick={saveDraft}>{saving ? 'Saving…' : editExamId ? '💾 Save Changes' : '💾 Save as Draft'}</button>
                </>
              );
            })()}
          </div>
        </Modal>
      )}
    </div>
  );
}

interface QuestionPickerProps<T extends { id: number }> {
  label: string;
  field: keyof Pick<ExamFormState, 'mcqIds' | 'codingIds' | 'sqlIds' | 'webIds'>;
  items: T[];
  examForm: ExamFormState;
  dispatch: Dispatch;
  render: (q: T) => React.ReactNode;
}

function QuestionPicker<T extends { id: number }>({ label, field, items, examForm, dispatch, render }: QuestionPickerProps<T>) {
  const selected = examForm[field] || [];
  return (
    <div className="mb-3.5">
      <label id={`eq-label-${field}`} className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">{label} ({selected.length} selected)</label>
      <div className="bg-surface-2 border border-line rounded-lg p-2 max-h-30 overflow-y-auto mt-1">
        {items.length === 0
          ? <div className="text-xs text-muted p-2 text-center">None in bank.</div>
          : items.map(q => (
            <label key={q.id} className="flex items-start gap-1.75 px-0.5 py-1.25 cursor-pointer border-b border-line text-xs">
              <input type="checkbox" checked={selected.includes(q.id)} onChange={() => dispatch({ type: 'TOGGLE_EXAM_Q', field, id: q.id })} className="w-auto mt-0.5" />
              <span className="flex-1 text-foreground">{render(q)}</span>
            </label>
          ))}
      </div>
    </div>
  );
}

function BulkUploadModal({ exam, onSaved, onClose }: { exam: Exam | undefined; onSaved: (exam: Exam) => void; onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ParsedQuestionsResult | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  if (!exam) return null;
  const currentCount = (exam.mcqQ || []).length;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(''); setResult(null); setBusy(true); setFileName(file.name);
    try {
      const res = await parseMCQWorkbook(file);
      setResult(res);
    } catch {
      setError('Could not read that file. Make sure it is the .xlsx template downloaded from here.');
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    if (!result?.questions?.length) return;
    setBusy(true); setError('');
    // Create each question, tracking successes so a partial failure doesn't strand
    // already-created questions unattached.
    const created: number[] = [];
    let failedAt: string | null = null;
    for (const q of result.questions) {
      try {
        const res = await addQuestion(q);
        if (!res.success) throw new Error(res.error || 'Could not save a question.');
        created.push(res.question.id);
      } catch (err) {
        failedAt = getErrorMessage(err, 'Could not save a question.');
        break;
      }
    }
    try {
      if (created.length) {
        const attachRes = await appendMcqQuestions(exam.id, created);
        if (!attachRes.success) throw new Error(attachRes.error || 'Could not attach questions to the exam.');
        onSaved(attachRes.exam);
      }
      if (failedAt) {
        setError(`${created.length} of ${result.questions.length} question(s) added before this failed: ${failedAt}`);
      } else {
        onClose();
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Bulk upload failed partway through.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Bulk Questions" onClose={onClose} width={520}>
      <div className="text-[12.5px] text-muted mb-4 leading-[1.6]">
        Manage MCQs for <strong className="text-secondary">{exam.title}</strong> in Excel. Download the sheet,
        add new questions on fresh rows, then upload it back — existing questions are kept and only new rows are added.
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4.5">
        <div className="bg-surface-2 rounded-xl p-3.5 border border-line text-center">
          <div className="font-display text-[21px] font-extrabold text-primary">{currentCount}</div>
          <div className="text-[10px] text-muted mt-0.5">MCQs in this exam</div>
        </div>
        <div className="bg-surface-2 rounded-xl p-3.5 border border-line text-center">
          <div className="font-display text-[21px] font-extrabold text-primary">.xlsx</div>
          <div className="text-[10px] text-muted mt-0.5">Template format</div>
        </div>
      </div>

      <div className="font-bold text-xs mb-2 text-secondary">1. Download the sheet</div>
      <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary w-full justify-center mb-4.5 cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => downloadExamMCQTemplate(exam)}>
        <i className="ti ti-download" aria-hidden="true" /> Download Excel{currentCount > 0 ? ' with existing questions' : ' template'}
      </button>

      <div className="font-bold text-xs mb-2 text-secondary">2. Upload the filled sheet</div>
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={e => handleFile(e.target.files?.[0])}
      />
      <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busy} onClick={() => fileRef.current?.click()}>
        <i className="ti ti-upload" aria-hidden="true" /> {busy ? 'Working…' : fileName ? 'Choose a different file' : 'Choose Excel file'}
      </button>
      {fileName && <div className="text-[11.5px] text-muted mt-1.75 text-center">{fileName}</div>}

      {error && (
        <div className="bg-[rgba(224,69,94,0.08)] border border-[rgba(224,69,94,0.22)] rounded-[10px] px-3.25 py-2.5 mt-3.5 text-[12.5px] text-danger">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-4">
          <div className="flex gap-2 mb-2.5">
            <Badge cls="b-green">{result.added} new question{result.added !== 1 ? 's' : ''}</Badge>
            {result.skipped > 0 && <Badge cls="b-blue">{result.skipped} existing kept</Badge>}
            {result.errors.length > 0 && <Badge cls="b-red">{result.errors.length} issue{result.errors.length !== 1 ? 's' : ''}</Badge>}
          </div>
          {result.errors.length > 0 && (
            <div className="bg-surface-2 border border-line rounded-[10px] px-3.25 py-2.5 mb-3 text-xs text-muted max-h-27.5 overflow-y-auto">
              {result.errors.map((er, i) => <div key={i} className="py-0.5">• {er}</div>)}
            </div>
          )}
          {result.added > 0 ? (
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busy} onClick={apply}>
              {busy ? 'Saving…' : `Add ${result.added} question${result.added !== 1 ? 's' : ''} to "${exam.title}"`}
            </button>
          ) : (
            <div className="text-[12.5px] text-muted text-center py-1.5">
              No new questions found. Add rows with a blank "Existing ID" and upload again.
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
