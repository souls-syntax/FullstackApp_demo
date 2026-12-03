import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { byType } from '../../../utils/helpers';
import { DiffBadge, Badge } from '../../../components/Badge/Badge';
import Modal from '../../../components/Modal/Modal';
import { addQuestion, updateQuestion, deleteQuestion, fetchQuestionById } from '../../../services/questionService';
import type { Question, QuestionType, Difficulty, MCQQuestion, CodingQuestion, SqlQuestion, WebDevQuestion } from '../../../types';
import type { Action } from '../../../store/reducer';

type Dispatch = React.Dispatch<Action>;

export default function QuestionBank() {
  const { state, dispatch } = useAuth();
  const [deleteQuestionId, setDeleteQuestionId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const { allQ, searchQ, qTab, modal } = state;
  const tabs = [{ id: 'mcq', lbl: '📝 MCQ' }, { id: 'coding', lbl: '💻 Coding' }, { id: 'sql', lbl: '🗄 SQL' }, { id: 'webdev', lbl: '🌐 Web Dev' }];
  const shown = byType(allQ, qTab).filter((q) => {
    const keyword = (searchQ || "").trim().toLowerCase();
    if (!keyword)
      return true;
    const searchable = [
      "q" in q ? q.q : q.title,
      q.subj,
      "title" in q ? q.title : "",
      "tags" in q ? q.tags?.join(" ") : "",
      "criteria" in q ? q.criteria?.join(" ") : "",
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return searchable.includes(keyword);
  });

  const confirmDeleteQuestion = async () => {
    if (deleteQuestionId == null) return;
    setDeleting(true);
    setDeleteError('');
    const res = await deleteQuestion(deleteQuestionId);
    setDeleting(false);
    if (!res.success) {
      setDeleteError(res.error || 'Could not delete question.');
      return;
    }
    dispatch({
      type: 'DEL_Q',
      id: deleteQuestionId,
    });
    setDeleteQuestionId(null);
  };

  return (
    <div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-display text-[15px] font-bold text-secondary">Question Bank</div>
            <div className="text-[11.5px] text-muted mt-0.5">{byType(allQ, 'mcq').length} MCQ · {byType(allQ, 'coding').length} Coding · {byType(allQ, 'sql').length} SQL · {byType(allQ, 'webdev').length} Web Dev</div>
          </div>
          <div className="flex gap-1.5 flex-wrap items-center">
            <div className="flex items-center gap-2 bg-surface-2 border border-line-strong rounded-[10px] px-3 py-2 min-w-50 transition-all focus-within:border-primary focus-within:bg-surface max-w-50">
              <i className="ti ti-search text-faint text-sm" aria-hidden="true" />
              <input className="bg-transparent border-none outline-none text-foreground text-[13px] flex-1 font-sans placeholder:text-faint" placeholder="Search…" value={searchQ || ''} onChange={e => dispatch({ type: 'SET', payload: { searchQ: e.target.value } })} />
            </div>
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" onClick={() => dispatch({ type: 'SET', payload: { modal: 'add-mcq' } })}>+ MCQ</button>
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)] hover:-translate-y-0.5" onClick={() => dispatch({ type: 'SET', payload: { modal: 'add-coding' } })}>+ Coding</button>
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] hover:-translate-y-0.5" onClick={() => dispatch({ type: 'SET', payload: { modal: 'add-sql' } })}>+ SQL</button>
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary hover:-translate-y-0.5" onClick={() => dispatch({ type: 'SET', payload: { modal: 'add-webdev' } })}>+ Web Dev</button>
          </div>
        </div>

        <div className='flex items-center justify-between mb-4'>
          <div className="flex gap-1.25 bg-surface-2 p-1 rounded-[10px] w-fit">
            {tabs.map(t =>
              <button key={t.id} className={`px-3.25 py-1.75 border-none rounded-lg cursor-pointer font-sans text-[12px] font-semibold bg-transparent text-muted transition-all ${qTab === t.id ? ' bg-(image:--grad) text-white shadow-card' : 'text-muted hover:bg-surface hover:text-secondary'}`} onClick={() => dispatch({ type: 'SET', payload: { qTab: t.id } })}>{t.lbl} ({byType(allQ, t.id).length})
              </button>)}
          </div>
          <div className="text-xs text-muted whitespace-nowrap">
            Showing {shown.length} of {allQ.length}
          </div>
        </div>

        <div className="overflow-x-auto border border-line rounded-[10px]">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-surface-2">
                <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">#</th>
                <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Title / Question</th>
                <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Subject</th>
                <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Difficulty</th>
                <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Marks</th>
                <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Action</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={6} className="text-center p-5.5 text-muted">
                <div className="text-center py-8">
                  <div className="text-4xl mb-2">📚</div>
                  <div className="font-semibold text-secondary">No questions found</div>
                  <div className="text-xs text-muted mt-1">Add a new question or change your search.</div>
                </div>
              </td></tr>}
              {shown.map((q, i) => (
                <tr key={q.id} className="hover:bg-[rgba(43,127,184,.03)]">
                  <td className="text-muted text-xs px-3.5 py-2.5 text-[13px] border-t border-line">{i + 1}</td>
                  <td className="max-w-[320px] overflow-hidden font-medium px-3.5 py-2.5 text-[13px] border-t border-line text-foreground"><div className="font-medium line-clamp-2">{('q' in q ? q.q : q.title) || '—'}</div></td>
                  <td className='text-center border-t border-line'><Badge cls="b-blue">{q.subj}</Badge></td>
                  <td className='text-center border-t border-line'><DiffBadge d={q.diff} /></td>
                  <td className="font-bold px-3.5 py-2.5 text-[13px] border-t border-line text-foreground text-center">{q.marks}</td>
                  <td><div className="flex gap-1 border-t border-line">
                    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary" title="Edit" onClick={() => dispatch({ type: 'SET', payload: { modal: `edit-${q.type}-${q.id}` } })}>✏️ Edit</button>
                    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)]" onClick={() => { setDeleteQuestionId(q.id); setDeleteError('') }}>🗑 Delete</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table></div>
      </div>
      {modal && modal.startsWith('add-') && <QuestionModal dispatch={dispatch} type={modal} />}
      {modal && modal.startsWith('edit-') && <EditQuestionModal dispatch={dispatch} modal={modal} />}

      {deleteQuestionId !== null && (
        <div className="fixed inset-0 bg-[rgba(22,58,94,.32)] backdrop-blur-[5px] z-500 flex items-center justify-center p-4.5">
          <div className="bg-surface border border-line-strong rounded-[18px] p-7 max-h-[88vh] overflow-y-auto shadow-card-xl w-96 text-center">
            <div className="text-[44px] mb-3">⚠️</div>
            <div className="font-display text-[17px] font-bold text-danger mb-2">
              Delete this question?
            </div>
            <div className="text-[13px] text-muted mb-5">
              This cannot be undone — the question will be permanently removed.
            </div>
            {deleteError && (
              <div className="bg-[rgba(224,69,94,.08)] border border-[rgba(224,69,94,.22)] rounded-[10px] px-3.25 py-2 mb-4 text-[12.5px] text-danger text-left">
                {deleteError}
              </div>
            )}
            <div className="flex gap-2 justify-center">
              <button
                className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed"
                disabled={deleting}
                onClick={confirmDeleteQuestion}
              >
                {deleting ? 'Deleting…' : 'Yes, Delete'}
              </button>
              <button
                className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed"
                disabled={deleting}
                onClick={() => {
                  setDeleteQuestionId(null);
                  setDeleteError('');
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ModalError({ err }: { err: string }) {
  if (!err) return null;
  return <div className="bg-[rgba(249,69,96,0.08)] border border-[rgba(249,69,96,0.2)] rounded-lg px-3.25 py-2 mt-3 text-[12.5px] text-danger">⚠️ {err}</div>;
}

const trim = (v: string) => v.trim();

const isBlank = (v: string) => trim(v) === "";

const unique = (arr: string[]) =>
  [...new Set(arr.map(x => x.trim()).filter(Boolean))];

const validateMarks = (marks: number, min: number, max: number) => {
  if (Number.isNaN(marks)) return "Marks are required.";
  if (marks < min) return `Marks must be at least ${min}.`;
  if (marks > max) return `Marks cannot exceed ${max}.`;
  return "";
};

const validateTitle = (title: string, field = "Title") => {
  if (isBlank(title))
    return `${field} is required.`;
  if (trim(title).length < 3)
    return `${field} must contain at least 3 characters.`;
  if (trim(title).length > 150)
    return `${field} cannot exceed 150 characters.`;
  return "";
};

const validateDescription = (text: string, field = "Description") => {
  if (isBlank(text))
    return `${field} is required.`;
  if (trim(text).length < 10)
    return `${field} must contain at least 10 characters.`;
  if (trim(text).length > 5000)
    return `${field} cannot exceed 5000 characters.`;
  return "";
};

const validateTopic = (topic: string) => {
  if (isBlank(topic))
    return "Topic is required.";
  if (trim(topic).length < 2)
    return "Topic is too short.";
  if (trim(topic).length > 80)
    return `${topic} cannot exceed 80 characters.`;
  return "";
};

const validateMCQOptions = (opts: string[]) => {
  for (let i = 0; i < opts.length; i++) {
    if (isBlank(opts[i]))
      return `Option ${String.fromCharCode(65 + i)} is required.`;
    if (trim(opts[i]).length < 1)
      return `Option ${String.fromCharCode(65 + i)} cannot be empty.`;
    if (trim(opts[i]).length > 50)
      return `Option ${String.fromCharCode(65 + i)} cannot exceed 50 characters.`;
  }
  const lower = opts.map(x => trim(x).toLowerCase());
  if (new Set(lower).size !== lower.length)
    return "Duplicate options are not allowed.";
  return "";
};

const validateTags = (tags: string) => {
  const arr = unique(tags.split(","));
  if (arr.length > 10)
    return "Maximum 10 tags allowed.";
  return "";
};

const validateJSON = (value: string) => {
  try {
    const parsed = value.trim() ? JSON.parse(value) : [];
    if (!Array.isArray(parsed))
      return "Expected Output must be a JSON array.";
    for (const row of parsed) {
      if (
        row === null ||
        typeof row !== "object" ||
        Array.isArray(row)
      ) {
        return "Expected Output must be an array of JSON objects.";
      }
    }
    return "";
  } catch {
    return "Expected Output must contain valid JSON.";
  }
};

const validateSchemaColumns = (value: string) => {
  if (isBlank(value))
    return "At least one column is required.";
  const cols = value.split(",");
  for (const c of cols) {
    const [name, type] = c.split(":");
    if (!name?.trim())
      return "Each column must have a name.";
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name.trim()))
      return `Invalid column name "${name.trim()}".`;
    if (!type?.trim())
      return `Column "${name.trim()}" requires a datatype.`;
  }
  return "";
};

const validateTableName = (table: string) => {
  if (isBlank(table))
    return "Table name is required.";
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(trim(table)))
    return "Table name must start with a letter or underscore and contain only letters, numbers or underscores.";
  return "";
};

const validateCriteria = (criteria: string) => {
  const lines = criteria
    .split("\n")
    .map(x => x.trim())
    .filter(Boolean);
  if (lines.length === 0)
    return "At least one evaluation criterion is required.";
  return "";
};

function QuestionModal({ dispatch, type }: { dispatch: Dispatch; type: string }) {
  const [mcqF, setMcqF] = useState({ subj: '', diff: 'Easy' as Difficulty, q: '', opts: ['', '', '', ''], ans: 0, marks: 2 });
  const [codeF, setCodeF] = useState({ title: '', topic: '', diff: 'Easy' as Difficulty, marks: 10, tags: '', desc: '', ei: '', eo: '', t1i: '', t1e: '', c1: '', c2: '' });
  const [sqlF, setSqlF] = useState({ title: '', topic: '', diff: 'Easy' as Difficulty, marks: 10, desc: '', sample: '', tname: '', tcols: '', seedSql: '', expectedJson: '' });
  const [webF, setWebF] = useState({ title: '', topic: '', diff: 'Easy' as Difficulty, marks: 10, desc: '', starter: '', criteria: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const close = () => dispatch({ type: 'SET', payload: { modal: null } });

  const create = async (q: Partial<Question> & { type: QuestionType }) => {
    setSaving(true); setErr('');
    const res = await addQuestion(q);
    setSaving(false);
    if (!res.success) { setErr(res.error || 'Could not save question.'); return; }
    dispatch({ type: 'ADD_Q', q: res.question });
    dispatch({ type: "SET", payload: { modal: null } });
  };

  const saveMCQ = () => {
    if (saving) return;
    setErr("");
    const subj = trim(mcqF.subj);
    const question = trim(mcqF.q);
    let error = validateTitle(subj, "Subject");
    if (error) return setErr(error);
    error = validateDescription(question, "Question");
    if (error) return setErr(error);
    error = validateMCQOptions(mcqF.opts);
    if (error) return setErr(error);
    error = validateMarks(mcqF.marks, 1, 10);
    if (error) return setErr(error);
    if (mcqF.ans < 0 || mcqF.ans > 3)
      return setErr("Please select the correct answer.");
    create({
      type: "mcq",
      subj,
      diff: mcqF.diff,
      q: question,
      opts: mcqF.opts.map(x => trim(x)),
      ans: mcqF.ans,
      marks: mcqF.marks
    });
  };

  const saveCoding = () => {
    if (saving) return;
    setErr("");
    let error = validateTitle(codeF.title);
    if (error) return setErr(error);
    error = validateTopic(codeF.topic);
    if (error) return setErr(error);
    error = validateDescription(codeF.desc, "Problem description");
    if (error) return setErr(error);
    error = validateMarks(codeF.marks, 5, 100);
    if (error) return setErr(error);
    error = validateTags(codeF.tags);
    if (error) return setErr(error);
    if (isBlank(codeF.t1i))
      return setErr("Test input is required.");
    if (isBlank(codeF.t1e))
      return setErr("Expected output is required.");
    create({
      type: "coding",
      subj: trim(codeF.topic),
      diff: codeF.diff,
      marks: codeF.marks,
      title: trim(codeF.title),
      desc: trim(codeF.desc),
      tags: unique(codeF.tags.split(",")),
      examples:
        isBlank(codeF.ei)
          ? []
          : [
            {
              inp: trim(codeF.ei),
              out: trim(codeF.eo)
            }
          ],
      constraints: unique([
        codeF.c1,
        codeF.c2
      ]),
      tests: [
        {
          inp: trim(codeF.t1i),
          exp: trim(codeF.t1e)
        }
      ]
    });
  };

  const saveSQL = () => {
    if (saving) return;
    setErr("");
    let error = validateTitle(sqlF.title);
    if (error) return setErr(error);
    error = validateTopic(sqlF.topic);
    if (error) return setErr(error);
    error = validateDescription(sqlF.desc);
    if (error) return setErr(error);
    error = validateMarks(sqlF.marks, 5, 100);
    if (error) return setErr(error);
    error = validateTableName(sqlF.tname);
    if (error)
      return setErr(error);
    if (isBlank(sqlF.tname))
      return setErr("Table name is required.");
    error = validateSchemaColumns(sqlF.tcols);
    if (error) return setErr(error);
    if (isBlank(sqlF.seedSql))
      return setErr("Seed SQL is required.");
    error = validateJSON(sqlF.expectedJson);
    if (error) return setErr(error);
    const expectedOutput = sqlF.expectedJson.trim()
      ? JSON.parse(sqlF.expectedJson)
      : [];
    const cols = sqlF.tcols
      .split(",")
      .map(c => {
        const [name, type] = c.split(":");
        return {
          col: trim(name),
          type: trim(type)
        };
      });
    create({
      type: "sql",
      subj: trim(sqlF.topic),
      diff: sqlF.diff,
      marks: sqlF.marks,
      title: trim(sqlF.title),
      desc: trim(sqlF.desc),
      expectedOutput,
      schema: {
        [trim(sqlF.tname)]: cols
      },
      seedDataSql: sqlF.seedSql.trim()
    });
  };

  const saveWeb = () => {
    if (saving) return;
    setErr("");
    let error = validateTitle(webF.title);
    if (error) return setErr(error);
    error = validateTopic(webF.topic);
    if (error) return setErr(error);
    error = validateDescription(webF.desc);
    if (error) return setErr(error);
    error = validateMarks(webF.marks, 5, 100);
    if (error) return setErr(error);
    if (isBlank(webF.starter))
      return setErr("Starter HTML is required.");
    error = validateCriteria(webF.criteria);
    if (error) return setErr(error);
    create({
      type: "webdev",
      subj: trim(webF.topic),
      diff: webF.diff,
      marks: webF.marks,
      title: trim(webF.title),
      desc: trim(webF.desc),
      starterHtml: webF.starter,
      criteria: webF.criteria
        .split("\n")
        .map(x => trim(x))
        .filter(Boolean)
    });
  };

  const titles: Record<string, string> = { 'add-mcq': '➕ Add MCQ', 'add-coding': '💻 Add Coding', 'add-sql': '🗄 Add SQL', 'add-webdev': '🌐 Add Web Dev' };

  return (
    <Modal title={titles[type]} onClose={close}>
      {type === 'add-mcq' && <>

        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Subject / Topic</label>
          <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" maxLength={80} value={mcqF.subj} onChange={e => setMcqF({ ...mcqF, subj: e.target.value })} placeholder="Math — Algebra" /></div>

        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Question</label>
          <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={3} maxLength={5000} value={mcqF.q} onChange={e => setMcqF({ ...mcqF, q: e.target.value })} placeholder="Write the question…" /></div>
        {mcqF.opts.map((o, i) => (
          <div className="mb-3.5" key={i}><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Option {String.fromCharCode(65 + i)}{mcqF.ans === i ? ' ✓' : ''}</label>
            <div className="flex gap-1.5 items-center">
              <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" maxLength={50} value={o} onChange={e => { const opts = [...mcqF.opts]; opts[i] = e.target.value; setMcqF({ ...mcqF, opts }); }} />
              <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg ${mcqF.ans === i ? 'bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]' : 'bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary'}`} onClick={() => setMcqF({ ...mcqF, ans: i })}>✓</button>
            </div>
          </div>
        ))}
        <div className="grid grid-cols-2 gap-2.75"><div className="mb-3.5">
          <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Difficulty</label><select className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={mcqF.diff} onChange={e => setMcqF({ ...mcqF, diff: e.target.value as Difficulty })}><option>Easy</option><option>Medium</option><option>Hard</option></select></div><div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Marks</label><input className="no-spinner-scroll no-spinner w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="number" min="1" max="10" value={mcqF.marks} onChange={(e) => { const value = Number(e.target.value); if (Number.isNaN(value)) return; setMcqF({ ...mcqF, marks: value }); }} onWheel={(e) => { e.currentTarget.blur(); }} />
          </div>
        </div>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 w-full justify-center text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={saving} onClick={saveMCQ}>{saving ? 'Saving…' : 'Add MCQ Question'}</button>
      </>}

      {type === 'add-coding' && <>
        <div className="grid grid-cols-2 gap-2.75">
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Title</label>
            <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.title} onChange={e => setCodeF({ ...codeF, title: e.target.value })} placeholder="Two Sum" />
          </div>
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Topic</label>
            <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.topic} onChange={e => setCodeF({ ...codeF, topic: e.target.value })} placeholder="Arrays" />
          </div>
        </div>
        <div className="mb-3.5">
          <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Description</label>
          <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={3} value={codeF.desc} onChange={e => setCodeF({ ...codeF, desc: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-2.75">
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Difficulty</label>
            <select className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.diff} onChange={e => setCodeF({ ...codeF, diff: e.target.value as Difficulty })}>
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
          </div>
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Marks</label>
            <input className="no-spinner-scroll no-spinner w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="number" min="5" max="100" value={codeF.marks} onChange={(e) => { const value = Number(e.target.value); if (Number.isNaN(value)) return; setCodeF({ ...codeF, marks: value }); }} onWheel={(e) => { e.currentTarget.blur(); }} />
          </div>
        </div>
        <div className="mb-3.5">
          <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Tags (comma sep)</label>
          <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.tags} onChange={e => setCodeF({ ...codeF, tags: e.target.value })} placeholder="Array, Hash Map" />
        </div>
        <div className="grid grid-cols-2 gap-2.75">
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Example Input</label>
            <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.ei} onChange={e => setCodeF({ ...codeF, ei: e.target.value })} />
          </div>
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Example Output</label>
            <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.eo} onChange={e => setCodeF({ ...codeF, eo: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.75">
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Test Input</label>
            <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.t1i} onChange={e => setCodeF({ ...codeF, t1i: e.target.value })} />
          </div>
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Test Expected</label>
            <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.t1e} onChange={e => setCodeF({ ...codeF, t1e: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.75">
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Constraint 1</label>
            <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.c1} onChange={e => setCodeF({ ...codeF, c1: e.target.value })} />
          </div>
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Constraint 2</label>
            <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={codeF.c2} onChange={e => setCodeF({ ...codeF, c2: e.target.value })} />
          </div>
        </div>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed w-full justify-center bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]" disabled={saving} onClick={saveCoding}>{saving ? 'Saving…' : 'Add Coding Problem'}</button>
      </>}

      {type === 'add-sql' && <>
        <div className="grid grid-cols-2 gap-2.75"><div className="mb-3.5">
          <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Title</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={sqlF.title} onChange={e => setSqlF({ ...sqlF, title: e.target.value })} placeholder="Find all employees" /></div><div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Topic</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={sqlF.topic} onChange={e => setSqlF({ ...sqlF, topic: e.target.value })} placeholder="SELECT" /></div></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Description</label><textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={3} value={sqlF.desc} onChange={e => setSqlF({ ...sqlF, desc: e.target.value })} /></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Sample Answer</label><textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)] font-mono" rows={2} value={sqlF.sample} onChange={e => setSqlF({ ...sqlF, sample: e.target.value })} placeholder="SELECT * FROM employees;" /></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Table Name</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={sqlF.tname} onChange={e => setSqlF({ ...sqlF, tname: e.target.value })} placeholder="employees" /></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Columns (name:TYPE, comma sep) — shown to students as a schema reference</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={sqlF.tcols} onChange={e => setSqlF({ ...sqlF, tcols: e.target.value })} placeholder="id:INT, name:VARCHAR(100)" /></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Seed Data SQL (CREATE TABLE + INSERT statements — builds the real sandbox used to run and grade queries)</label><textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={4} value={sqlF.seedSql} onChange={e => setSqlF({ ...sqlF, seedSql: e.target.value })} placeholder={'CREATE TABLE employees (id INT, name VARCHAR(100), dept VARCHAR(50), salary INT);\nINSERT INTO employees VALUES (1, \'Alice\', \'Engineering\', 90000);'} /></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Expected Output (JSON array of row objects — the correct result of the model query)</label><textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)] font-mono text-xs" rows={3} value={sqlF.expectedJson} onChange={e => setSqlF({ ...sqlF, expectedJson: e.target.value })} placeholder={'[{"id":1,"name":"Alice","dept":"Engineering","salary":90000}]'} /></div>
        <div className="grid grid-cols-2 gap-2.75">
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Difficulty</label><select className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={sqlF.diff} onChange={e => setSqlF({ ...sqlF, diff: e.target.value as Difficulty })}><option>Easy</option><option>Medium</option><option>Hard</option></select>
          </div>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Marks</label><input className="no-spinner-scroll no-spinner w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="number" min="5" value={sqlF.marks} onChange={(e) => { const value = Number(e.target.value); if (Number.isNaN(value)) return; setSqlF({ ...sqlF, marks: value }); }} onWheel={(e) => { e.currentTarget.blur(); }} /></div></div>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed w-full justify-center bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)]" disabled={saving} onClick={saveSQL}>{saving ? 'Saving…' : 'Add SQL Problem'}</button>
      </>}

      {type === 'add-webdev' && <>
        <div className="grid grid-cols-2 gap-2.75"><div className="mb-3.5">
          <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Title</label>
          <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={webF.title} onChange={e => setWebF({ ...webF, title: e.target.value })} placeholder="Responsive Navbar" />
        </div>
          <div className="mb-3.5">
            <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Topic</label>
            <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={webF.topic} onChange={e => setWebF({ ...webF, topic: e.target.value })} placeholder="HTML/CSS" /></div></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Description</label><textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={3} value={webF.desc} onChange={e => setWebF({ ...webF, desc: e.target.value })} /></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Starter HTML</label><textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={5} value={webF.starter} onChange={e => setWebF({ ...webF, starter: e.target.value })} /></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Criteria (one per line)</label><textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={4} value={webF.criteria} onChange={e => setWebF({ ...webF, criteria: e.target.value })} placeholder={'Logo on left\nDark background'} /></div>
        <div className="grid grid-cols-2 gap-2.75"><div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Difficulty</label><select className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={webF.diff} onChange={e => setWebF({ ...webF, diff: e.target.value as Difficulty })}><option>Easy</option><option>Medium</option><option>Hard</option></select></div>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Marks</label><input className="no-spinner-scroll no-spinner w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="number" min="5" value={webF.marks} onChange={(e) => { const value = Number(e.target.value); if (Number.isNaN(value)) return; setWebF({ ...webF, marks: value }); }} onWheel={(e) => { e.currentTarget.blur(); }} /></div></div>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed w-full justify-center bg-(image:--grad) text-white border-none px-4.5 py-2.5 rounded-lg cursor-pointer text-[13px]" disabled={saving} onClick={saveWeb}>{saving ? 'Saving…' : 'Add Web Dev Problem'}</button>
      </>}
      <ModalError err={err} />
    </Modal>
  );
}

function EditQuestionModal({ dispatch, modal }: { dispatch: Dispatch; modal: string }) {
  // modal format: "edit-mcq-<id>", "edit-coding-<id>", etc.
  const parts = modal.split('-');
  const qType = parts[1]; // mcq, coding, sql, webdev
  const qId = parts.slice(2).join('-'); // rest is the id
  const [orig, setOrig] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError('');
    fetchQuestionById(Number(qId))
      .then(q => { if (!cancelled) { setOrig(q); setLoading(false); } })
      .catch(err => { if (!cancelled) { setFetchError('Could not load question details.'); setLoading(false); } });
    return () => { cancelled = true; };
  }, [qId]);

  if (loading) return null;
  if (fetchError) return <div className="text-danger text-xs p-3">{fetchError}</div>;
  if (!orig) return null;
  const close = () => dispatch({ type: 'SET', payload: { modal: null } });

  const titles: Record<string, string> = { mcq: '✏️ Edit MCQ', coding: '✏️ Edit Coding', sql: '✏️ Edit SQL', webdev: '✏️ Edit Web Dev' };

  return (
    <Modal title={titles[qType] || '✏️ Edit Question'} onClose={close}>
      {qType === 'mcq' && <EditMCQ orig={orig as MCQQuestion} dispatch={dispatch} />}
      {qType === 'coding' && <EditCoding orig={orig as CodingQuestion} dispatch={dispatch} />}
      {qType === 'sql' && <EditSQL orig={orig as SqlQuestion} dispatch={dispatch} />}
      {qType === 'webdev' && <EditWebDev orig={orig as WebDevQuestion} dispatch={dispatch} />}
    </Modal>
  );
}

function useSaveQuestion(dispatch: Dispatch) {
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const save = async (q: Question) => {
    setSaving(true); setErr('');
    const res = await updateQuestion(q);
    setSaving(false);
    if (!res.success) { setErr(res.error || 'Could not save changes.'); return false; }
    dispatch({ type: 'EDIT_Q', q: res.question });
    dispatch({ type: "SET", payload: { modal: null } });
    return true;
  };
  return { save, saving, err, setErr };
}

function EditMCQ({ orig, dispatch }: { orig: MCQQuestion; dispatch: Dispatch }) {
  const [f, setF] = useState({ ...orig, opts: [...(orig.opts || ['', '', '', ''])] });
  const { save, saving, err, setErr } = useSaveQuestion(dispatch);

  const doSave = async () => {
    if (saving) return;
    setErr("");
    const subject = trim(f.subj);
    const question = trim(f.q);
    let error = validateTitle(subject, "Subject");
    if (error) return setErr(error);
    error = validateDescription(question, "Question");
    if (error) return setErr(error);
    error = validateMCQOptions(f.opts);
    if (error) return setErr(error);
    error = validateMarks(f.marks, 1, 10);
    if (error) return setErr(error);
    if (f.ans === undefined || f.ans < 0 || f.ans > 3)
      return setErr("Please select the correct answer.");
    await save({
      ...orig,
      ...f,
      subj: subject,
      q: question,
      opts: f.opts.map(x => trim(x)),
      marks: Number(f.marks)
    });
  };

  return <>
    <ModalError err={err} />
    <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Subject / Topic</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" maxLength={80} value={f.subj || ''} onChange={e => setF({ ...f, subj: e.target.value })} /></div>
    <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Question</label><textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" maxLength={5000} rows={3} value={f.q || ''} onChange={e => setF({ ...f, q: e.target.value })} /></div>
    {f.opts.map((o, i) => (
      <div className="mb-3.5" key={i}>
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Option {String.fromCharCode(65 + i)}{f.ans === i ? ' ✓' : ''}</label>
        <div className="flex gap-1.5 items-center">
          <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" maxLength={50} value={o} onChange={e => { const opts = [...f.opts]; opts[i] = e.target.value; setF({ ...f, opts }); }} />
          <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg ${f.ans === i ? 'bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]' : 'bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary'}`} onClick={() => setF({ ...f, ans: i })}>✓</button>
        </div>
      </div>
    ))}
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Difficulty</label><select className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.diff} onChange={e => setF({ ...f, diff: e.target.value as Difficulty })}><option>Easy</option><option>Medium</option><option>Hard</option></select>
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Marks</label>
        <input className="no-spinner-scroll no-spinner w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="number" min="1" max="10" value={f.marks} step="1" onChange={(e) => { const value = Number(e.target.value); if (Number.isNaN(value)) return; setF({ ...f, marks: value }); }} onWheel={(e) => { e.currentTarget.blur(); }} />
      </div>
    </div>
    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 w-full justify-center text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={saving} onClick={doSave} >{saving ? 'Saving…' : 'Save Changes'}</button>
  </>;
}

function EditCoding({ orig, dispatch }: { orig: CodingQuestion; dispatch: Dispatch }) {
  const ex = (orig.examples || [])[0] || { inp: '', out: '' };
  const tc = (orig.tests || [])[0] || { inp: '', exp: '' };
  const [f, setF] = useState({ ...orig, ei: ex.inp || '', eo: ex.out || '', t1i: tc.inp || '', t1e: tc.exp || '', c1: (orig.constraints || [])[0] || '', c2: (orig.constraints || [])[1] || '', tags: (orig.tags || []).join(', ') });
  const { save, saving, err, setErr } = useSaveQuestion(dispatch);
  const doSave = async () => {
    if (saving) return;
    setErr("");
    let error = validateTitle(f.title);
    if (error) return setErr(error);
    error = validateTopic(f.subj);
    if (error) return setErr(error);
    error = validateDescription(f.desc, "Problem description");
    if (error) return setErr(error);
    error = validateMarks(Number(f.marks), 5, 100);
    if (error) return setErr(error);
    error = validateTags(f.tags);
    if (error) return setErr(error);
    if (isBlank(f.t1i))
      return setErr("Test input is required.");
    if (isBlank(f.t1e))
      return setErr("Expected output is required.");
    await save({
      ...orig,
      title: trim(f.title),
      subj: trim(f.subj),
      diff: f.diff,
      marks: Number(f.marks),
      desc: trim(f.desc),
      tags: unique(f.tags.split(",")),
      examples:
        isBlank(f.ei)
          ? []
          : [{
            inp: trim(f.ei),
            out: trim(f.eo)
          }],
      constraints: unique([
        f.c1,
        f.c2
      ]),
      tests: [{
        inp: trim(f.t1i),
        exp: trim(f.t1e)
      }]
    });
  };

  return <>
    <ModalError err={err} />
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Title</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.title} maxLength={150} onChange={e => setF({ ...f, title: e.target.value })} />
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Topic</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.subj} maxLength={80} onChange={e => setF({ ...f, subj: e.target.value })} />
      </div>
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Description</label>
      <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={3} value={f.desc || ''} maxLength={5000} onChange={e => setF({ ...f, desc: e.target.value })} />
    </div>
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Difficulty</label>
        <select className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.diff} onChange={e => setF({ ...f, diff: e.target.value as Difficulty })}><option>Easy</option><option>Medium</option><option>Hard</option></select>
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Marks</label>
        <input className="no-spinner-scroll no-spinner w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="number" min="5" value={f.marks} step="1" onChange={(e) => { const value = Number(e.target.value); if (Number.isNaN(value)) return; setF({ ...f, marks: value }); }} onWheel={(e) => { e.currentTarget.blur(); }} />
      </div>
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Tags (comma sep)</label>
      <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.tags || ''} maxLength={1000} onChange={e => setF({ ...f, tags: e.target.value })} />
    </div>
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Example Input</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.ei} maxLength={1000} onChange={e => setF({ ...f, ei: e.target.value })} />
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Example Output</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.eo} maxLength={2000} onChange={e => setF({ ...f, eo: e.target.value })} />
      </div>
    </div>
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Test Input</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.t1i} maxLength={2000} onChange={e => setF({ ...f, t1i: e.target.value })} />
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Test Expected</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.t1e} maxLength={2000} onChange={e => setF({ ...f, t1e: e.target.value })} />
      </div>
    </div>
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Constraint 1</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.c1} maxLength={200} onChange={e => setF({ ...f, c1: e.target.value })} />
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Constraint 2</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.c2} maxLength={200} onChange={e => setF({ ...f, c2: e.target.value })} />
      </div>
    </div>
    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 w-full justify-center bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={saving} onClick={doSave} >{saving ? 'Saving…' : 'Save Changes'}</button>
  </>;
}

function EditSQL({ orig, dispatch }: { orig: SqlQuestion; dispatch: Dispatch }) {
  const first = Object.entries(orig.schema || {}).map(([tname, cols]) => ({ tname, cols: (cols || []).map(c => `${c.col}:${c.type}`).join(', ') }))[0] || { tname: '', cols: '' };
  const [f, setF] = useState({ ...orig, tname: first.tname, tcols: first.cols, seedSql: orig.seedDataSql || '', expectedJson: JSON.stringify(orig.expectedOutput || [], null, 2) });
  const { save, saving, err, setErr } = useSaveQuestion(dispatch);
  const doSave = async () => {
    if (saving) return;
    setErr("");
    let error = validateTitle(f.title);
    if (error) return setErr(error);
    error = validateTopic(f.subj);
    if (error) return setErr(error);
    error = validateDescription(f.desc);
    if (error) return setErr(error);
    error = validateMarks(Number(f.marks), 5, 100);
    if (error) return setErr(error);
    error = validateTableName(f.tname);
    if (error)
      return setErr(error);
    if (isBlank(f.tname))
      return setErr("Table name is required.");
    error = validateSchemaColumns(f.tcols);
    if (error) return setErr(error);
    if (isBlank(f.seedSql))
      return setErr("Seed Data SQL is required.");
    error = validateJSON(f.expectedJson);
    if (error) return setErr(error);
    const expectedOutput =
      f.expectedJson.trim() === ""
        ? []
        : JSON.parse(f.expectedJson);
    const schemaColumns = f.tcols
      .split(",")
      .map(c => {
        const [col, type] = c.split(":");
        return {
          col: trim(col),
          type: trim(type)
        };
      });
    await save({
      ...orig,
      title: trim(f.title),
      subj: trim(f.subj),
      diff: f.diff,
      marks: Number(f.marks),
      desc: trim(f.desc),
      schema: {
        [trim(f.tname)]: schemaColumns
      },
      seedDataSql: f.seedSql.trim(),
      expectedOutput
    });
  };
  return <>
    <ModalError err={err} />
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Title</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.title || ''} maxLength={150} onChange={e => setF({ ...f, title: e.target.value })} />
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Topic</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.subj || ''} maxLength={80} onChange={e => setF({ ...f, subj: e.target.value })} />
      </div>
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Description</label>
      <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={3} value={f.desc || ''} maxLength={5000} onChange={e => setF({ ...f, desc: e.target.value })} />
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Table Name</label>
      <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.tname || ''} maxLength={80} onChange={e => setF({ ...f, tname: e.target.value })} />
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Columns (name:TYPE, comma sep) — shown to students as a schema reference</label>
      <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.tcols || ''} maxLength={2000} onChange={e => setF({ ...f, tcols: e.target.value })} />
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Seed Data SQL (CREATE TABLE + INSERT statements — builds the real sandbox used to run and grade queries)</label>
      <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)] font-mono text-xs" rows={4} maxLength={30000} spellCheck={false} value={f.seedSql || ''} onChange={e => setF({ ...f, seedSql: e.target.value })} />
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Expected Output (JSON array of row objects — the correct result of the model query)</label>
      <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)] font-mono text-xs" rows={3} value={f.expectedJson || ''} maxLength={30000} spellCheck={false} onChange={e => setF({ ...f, expectedJson: e.target.value })} />
    </div>
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Difficulty</label>
        <select className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.diff} onChange={e => setF({ ...f, diff: e.target.value as Difficulty })}><option>Easy</option><option>Medium</option><option>Hard</option></select>
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Marks</label>
        <input className="no-spinner-scroll no-spinner w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="number" min="5" value={f.marks} step="1" onChange={(e) => { const value = Number(e.target.value); if (Number.isNaN(value)) return; setF({ ...f, marks: value }); }} onWheel={(e) => { e.currentTarget.blur(); }} />
      </div>
    </div>
    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 w-full justify-center bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={saving} onClick={doSave}>{saving ? 'Saving…' : 'Save Changes'}</button>
  </>;
}

function EditWebDev({ orig, dispatch }: { orig: WebDevQuestion; dispatch: Dispatch }) {
  const [f, setF] = useState({ ...orig, criteria: (orig.criteria || []).join('\n') });
  const { save, saving, err, setErr } = useSaveQuestion(dispatch);
  const doSave = async () => {
    if (saving) return;
    setErr("");
    let error = validateTitle(f.title);
    if (error) return setErr(error);
    error = validateTopic(f.subj);
    if (error) return setErr(error);
    error = validateDescription(f.desc);
    if (error) return setErr(error);
    error = validateMarks(Number(f.marks), 5, 100);
    if (error) return setErr(error);
    if (isBlank(f.starterHtml))
      return setErr("Starter HTML is required.");
    error = validateCriteria(f.criteria);
    if (error) return setErr(error);
    await save({
      ...orig,
      title: trim(f.title),
      subj: trim(f.subj),
      diff: f.diff,
      marks: Number(f.marks),
      desc: trim(f.desc),
      starterHtml: f.starterHtml,
      criteria: f.criteria
        .split("\n")
        .map(c => trim(c))
        .filter(Boolean)
    });
  };
  return <>
    <ModalError err={err} />
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Title</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.title || ''} maxLength={150} onChange={e => setF({ ...f, title: e.target.value })} />
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Topic</label>
        <input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.subj || ''} maxLength={80} onChange={e => setF({ ...f, subj: e.target.value })} />
      </div>
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Description</label>
      <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={3} value={f.desc || ''} maxLength={5000} onChange={e => setF({ ...f, desc: e.target.value })} />
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Starter HTML</label>
      <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)] font-mono text-[11px]" rows={5} value={f.starterHtml || ''} maxLength={30000} spellCheck={false} onChange={e => setF({ ...f, starterHtml: e.target.value })} />
    </div>
    <div className="mb-3.5">
      <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Criteria (one per line)</label>
      <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={4} value={f.criteria || ''} maxLength={3000} onChange={e => setF({ ...f, criteria: e.target.value })} />
    </div>
    <div className="grid grid-cols-2 gap-2.75">
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Difficulty</label>
        <select className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={f.diff} onChange={e => setF({ ...f, diff: e.target.value as Difficulty })}><option>Easy</option><option>Medium</option><option>Hard</option></select>
      </div>
      <div className="mb-3.5">
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Marks</label>
        <input className="no-spinner-scroll no-spinner w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="number" min="5" value={f.marks} step="1" onChange={(e) => { const value = Number(e.target.value); if (Number.isNaN(value)) return; setF({ ...f, marks: value }); }} onWheel={(e) => { e.currentTarget.blur(); }} />
      </div>
    </div>
    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 w-full justify-center bg-(image:--grad) text-white border-none cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={saving} onClick={doSave}>{saving ? 'Saving…' : 'Save Changes'}</button>
  </>;
}
