import React, { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { fmtTime, getErrorMessage } from '../../../utils/helpers';
import { setupAntiCheat, MAX_TABS } from '../../../utils/antiCheat';
import { DiffBadge, Badge } from '../../../components/Badge/Badge';
import ScoreRing from '../../../components/ScoreRing/ScoreRing';
import WebcamMonitor from '../../../components/WebcamMonitor/WebcamMonitor';
import { useWebcam } from '../../../hooks/useWebcam';
import Certificate from '../../../components/Certificate/Certificate';
import { submitExamAttempt } from '../../../services/examService';
import { fetchResultAnalysis } from '../../../services/resultService';
import { runCode, LANGUAGE_IDS } from '../../../services/judgeService';
import { runSqlQuery } from '../../../services/sqlService';
import { connectWs, subscribeWs, publishWs } from '../../../services/wsClient';
import type { AppState, Action, CodeStateEntry, WebCodeEntry } from '../../../store/reducer';
import type { MCQQuestion, CodingQuestion, SqlQuestion, WebDevQuestion, SubmitPayload } from '../../../types';

type Dispatch = React.Dispatch<Action>;
interface PhaseProps { state: AppState; dispatch: Dispatch }

export default function ExamPage() {
  const { state, dispatch } = useAuth();
  const { examPhase } = state;
  if (examPhase === 'instructions') return <ExamInstructions state={state} dispatch={dispatch} />;
  if (examPhase === 'webcam_check') return <WebcamCheck state={state} dispatch={dispatch} />;
  if (examPhase === 'result') return <ExamResult state={state} dispatch={dispatch} />;
  if (examPhase === 'feedback') return <ExamFeedback state={state} dispatch={dispatch} />;
  if (examPhase === 'cert') return <ExamCert state={state} dispatch={dispatch} />;
  return <ExamFrame state={state} dispatch={dispatch} />;
}

// ── INSTRUCTIONS ──────────────────────────────────────────────────────────────
function ExamInstructions({ state, dispatch }: PhaseProps) {
  const e = state.activeExam!;
  const mcqQ = e.mcqQ || [], codingP = e.codingP || [], sqlP = e.sqlP || [], webP = e.webP || [];
  const secs = [mcqQ.length > 0 && 'MCQ', codingP.length > 0 && 'Coding', sqlP.length > 0 && 'SQL', webP.length > 0 && 'Web Dev'].filter(Boolean);
  return (
    <div className="min-h-screen bg-[linear-gradient(160deg,#eaf3fb,#dceaf6)] dark:bg-[linear-gradient(160deg,#0d121c,#121a28)] flex items-center justify-center p-6">
      <div className="bg-surface border border-line rounded-[22px] p-9.5 max-w-135 w-full text-center shadow-card-xl relative">
        <div className="font-display text-xs font-bold tracking-[1px] uppercase text-primary mb-2">Exam instructions</div>
        <div className="font-display text-[22px] font-extrabold mb-1.25 text-secondary">{e.title}</div>
        <div className="text-[13px] text-muted mb-4.5">Sections: {secs.join(' → ')}</div>
        <div className="grid gap-2.5 mb-5.5" style={{ gridTemplateColumns: `repeat(${Math.min(secs.length + 1, 4)},1fr)` }}>
          {mcqQ.length > 0 && <div className="bg-surface-2 rounded-xl p-3.5 border border-line"><div className="font-display text-[21px] font-extrabold text-primary">{mcqQ.length}</div><div className="text-[10px] text-muted mt-0.5"> MCQ Questions</div></div>}
          {codingP.length > 0 && <div className="bg-surface-2 rounded-xl p-3.5 border border-line"><div className="font-display text-[21px] font-extrabold text-primary">{codingP.length}</div><div className="text-[10px] text-muted mt-0.5">Coding</div></div>}
          {sqlP.length > 0 && <div className="bg-surface-2 rounded-xl p-3.5 border border-line"><div className="font-display text-[21px] font-extrabold text-primary">{sqlP.length}</div><div className="text-[10px] text-muted mt-0.5">SQL</div></div>}
          {webP.length > 0 && <div className="bg-surface-2 rounded-xl p-3.5 border border-line"><div className="font-display text-[21px] font-extrabold text-primary">{webP.length}</div><div className="text-[10px] text-muted mt-0.5">Web Dev</div></div>}
          <div className="bg-surface-2 rounded-xl p-3.5 border border-line"><div className="font-display text-[21px] font-extrabold text-primary">{e.duration || 75}m</div><div className="text-[10px] text-muted mt-0.5">Duration</div></div>
          {/* <div className="bg-surface-2 rounded-xl p-3.5 border border-line"><div className="font-display text-[21px] font-extrabold text-primary">{e.duration || 75}m</div><div className="text-[10px] text-muted mt-0.5">Duration</div></div> */}
        </div>
        <div className="text-left bg-surface-2 rounded-xl p-3.5 px-4.25 mb-5 border border-line">
          {([e.webcamEnabled !== false && 'Webcam proctoring with face detection is active throughout', `Switching tabs ${e.maxTabSwitches || MAX_TABS} times will auto-submit your exam`, 'The exam runs in fullscreen — exiting prompts you to return', 'Right-click and copy shortcuts are disabled', 'Use “Mark for review” to flag MCQs you want to revisit', 'A short feedback form appears after you submit'] as Array<string | false>).filter(Boolean).map(r => (
            <div key={r as string} className="flex items-start gap-2.5 py-1.5 text-[12.5px] text-muted"><span className="text-primary shrink-0">▸</span>{r}</div>
          ))}
        </div>
        {e.instructions && (
          <div className="text-left bg-surface-2 rounded-xl p-3.5 px-4.25 mb-5 border border-primary">
            <div className="font-bold text-xs mb-1.5 text-secondary">📌 Instructions from your faculty</div>
            <div className="text-[12.5px] text-muted whitespace-pre-wrap">{e.instructions}</div>
          </div>
        )}
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center p-3 text-[14.5px] cursor-pointer px-3 py-1.5 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed"
          onClick={() => {
            const fullTime = (e.duration || 75) * 60;
            let timeLeft = fullTime;
            // If exam has a defined endTime today, cap by how much time is left in window
            if (e.date && e.endTime) {
              const [endH, endM] = e.endTime.split(':').map(Number);
              const now = new Date();
              const end = new Date(now);
              end.setHours(endH, endM, 0, 0);
              const remainingMs = end.getTime() - now.getTime();
              if (remainingMs > 0 && remainingMs < fullTime * 1000) {
                timeLeft = Math.floor(remainingMs / 1000);
              }
            }
            dispatch({ type: 'SET', payload: { examPhase: e.webcamEnabled !== false ? 'webcam_check' : 'mcq', timeLeft } });
          }}>
          {e.webcamEnabled !== false ? 'Continue to camera check' : 'Continue to exam'}
        </button>
        <button className="inline-flex mt-4 items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary w-full justify-center mb-4.5 p-3 text-[14.5px] cursor-pointer px-3 py-1.5 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed"
          onClick={() => dispatch({ type: 'SET', payload: { screen: 'app', page: 'exam', activeExam: null } })}>← Back</button>
      </div>
    </div>
  );
}

// ── WEBCAM CHECK (pre-exam) ───────────────────────────────────────────────────
function WebcamCheck({ state, dispatch }: PhaseProps) {
  const e = state.activeExam!;
  const mcqQ = e.mcqQ || [], codingP = e.codingP || [], sqlP = e.sqlP || [];
  const first = mcqQ.length > 0 ? 'mcq' : codingP.length > 0 ? 'coding' : sqlP.length > 0 ? 'sql' : 'webdev';

  const { videoRef, canvasRef, camOk, faceStatus } = useWebcam(e.id);
  const [faceSeen, setFaceSeen] = useState(false);

  useEffect(() => {
    if (faceStatus === 'ok') setFaceSeen(true);
  }, [faceStatus]);

  const camPass = camOk === true;
  const facePass = camPass && faceSeen;
  const singlePass = facePass && faceStatus !== 'multiple';
  const allPass = camPass && facePass && singlePass;

  const checks = [
    { key: 'cam', label: camOk === false ? 'Camera blocked — allow access and retry' : 'Camera connected', state: camOk === false ? 'fail' : camPass ? 'pass' : 'pending' },
    { key: 'face', label: facePass ? 'Face detected' : 'Position your face in the frame', state: facePass ? 'pass' : 'pending' },
    { key: 'single', label: faceStatus === 'multiple' ? 'Multiple people detected — only you should be visible' : 'Only one person in view', state: faceStatus === 'multiple' ? 'fail' : singlePass ? 'pass' : 'pending' },
  ];

  return (
    <div className="min-h-screen bg-[linear-gradient(160deg,#eaf3fb,#dceaf6)] dark:bg-[linear-gradient(160deg,#0d121c,#121a28)] flex items-center justify-center p-6">
      <div className="bg-surface border border-line rounded-[22px] p-6 max-w-135 w-full text-center shadow-card-xl relative">
        <div className="font-display text-[22px] font-extrabold mb-1.25 text-secondary">Camera check</div>
        <div className="text-[13px] text-muted mb-4.5">
          This exam is proctored. Allow camera access and make sure your face is clearly visible before you begin.
        </div>

        <div className="bg-[#0f2438] rounded-2xl border border-line-strong overflow-hidden relative max-w-96 mx-auto">
          <div className="absolute top-1.75 left-1.75 bg-[rgba(15,36,56,.82)] rounded-md px-2 py-0.75 text-[10px] font-bold flex items-center gap-1.25 z-10 text-white"><div className="w-1.5 h-1.5 rounded-full bg-[#5ce0a0] animate-blink" />LIVE</div>
          {camOk === null && <div className="p-6.5 text-[12.5px] text-[#cdd9e6] text-center">Requesting camera…</div>}
          {camOk === false && <div className="p-6.5 text-[12.5px] text-[#ff9aa9] text-center">Camera access was blocked. Enable it in your browser, then retry.</div>}
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`w-full aspect-4/3 object-cover rounded-xl block -scale-x-100 ${camOk === true ? "block" : "hidden"}`}
          />
          <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full pointer-events-none z-5 -scale-x-100" />
        </div>

        <div className="text-left flex flex-col gap-2.5 my-2.5 mx-auto max-w-95">
          {checks.map(c => (
            <div key={c.key} className={`flex items-center gap-2.75 px-2.5 py-1.25 rounded-xl bg-surface-2 border border-line text-[13px] font-semibold text-muted transition-all ${c.state === 'pass' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : c.state === 'fail' ? 'bg-red-500/10 border-red-500/30 text-red-400' : ''}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[13px] shrink-0 ${c.state === 'pass' ? 'bg-emerald-500 text-white' : c.state === 'fail' ? 'bg-red-500 text-white' : 'bg-surface-3 text-faint'}`}>
                {c.state === 'pass' ? '✓' : c.state === 'fail' ? '✕' : ''}
              </span>
              <span className={` ${c.state === 'pass' ? 'text-emerald-500' : c.state === 'fail' ? 'text-red-500' : 'text-primary'}`}>{c.label}</span>
            </div>
          ))}
        </div>
        <div className="text-[11.5px] text-muted my-3 leading-[1.6]">
          Your camera stays on for the duration of the exam and is monitored for proctoring.
        </div>

        {camOk === false ? (
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center p-3 cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => window.location.reload()}>
            Retry camera access
          </button>
        ) : (
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center p-3 text-[14.5px] cursor-pointer px-3 py-1.5 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={!allPass}
            onClick={() => dispatch({ type: 'SET', payload: { examPhase: first } })}>
            {allPass ? 'Begin exam' : 'Complete the checks to continue'}
          </button>
        )}
        <button className="inline-flex mt-4 items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary w-full justify-center mb-4.5 p-3 text-[14.5px] cursor-pointer px-3 py-1.5 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed"
          onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'instructions' } })}>← Back</button>
      </div>
    </div>
  );
}

// ── EXAM FRAME ────────────────────────────────────────────────────────────────
function ExamFrame({ state, dispatch }: PhaseProps) {
  const { activeExam: e, examPhase, mcqCur, mcqAnswers, reviews, cIdx, sIdx, wIdx, timeLeft, tabCount, codeState, sqlAnswers, sqlSubmitted, sqlResults, webCode, codeTestResults, codeLang, examStartRemaining, faceViolations, currentUser, pendingStripMsg } = state;
  const exam = e!;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const submittingRef = useRef(false);
  const isMCQ = examPhase === 'mcq', isCode = examPhase === 'coding', isSQL = examPhase === 'sql', isWeb = examPhase === 'webdev';
  const isCodingIntro = examPhase === 'coding_intro';
  const mcqQ = exam.mcqQ || [], codingP = exam.codingP || [], sqlP = exam.sqlP || [], webP = exam.webP || [];
  const phClr = isMCQ ? 'var(--ac)' : isCodingIntro || isCode ? 'var(--ac3)' : isSQL ? 'var(--warn)' : 'var(--ac2)';
  // This exam's own configured tab-switch limit (set in Exam Config).
  const maxTabs = exam.maxTabSwitches || MAX_TABS;
  const wLeft = maxTabs - tabCount;

  const doSubmit = useCallback(async (reason: string) => {
    if (submittingRef.current) return; // guard against double-submit (timeout race + manual click, etc.)
    submittingRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);

    const codeResults: SubmitPayload['codeResults'] = {};
    for (const p of codingP) {
      const trs = codeTestResults[p.id] || [];
      const cs: CodeStateEntry = codeState[p.id] || {};
      const lang = typeof cs.lang === 'string' ? cs.lang : codeLang;
      const rawSource = cs[lang];
      codeResults[p.id] = { passed: trs.filter(t => t === 'pass').length, total: (p.tests || []).length, lang, sourceCode: typeof rawSource === 'string' ? rawSource : '', languageId: LANGUAGE_IDS[lang] || LANGUAGE_IDS.python };
    }
    const webResults: SubmitPayload['webResults'] = {};
    for (const p of webP) {
      const wc = webCode[p.id] || { html: '', css: '', js: '' };
      webResults[p.id] = { html: wc.html || '', css: wc.css || '', js: wc.js || '', submitted: !!wc.submitted };
    }

    // Server re-executes each submitted SQL query itself for grading.
    const sqlQueries: SubmitPayload['sqlQueries'] = {};
    for (const p of sqlP) if (sqlSubmitted[p.id]) sqlQueries[p.id] = sqlAnswers[p.id] || '';

    const timeUsedSeconds = Math.max(0, (examStartRemaining ?? (exam.duration || 75) * 60) - timeLeft);

    const payload: SubmitPayload = {
      mcqAnswers, codeResults, sqlQueries, webResults,
      submitReason: reason as SubmitPayload['submitReason'], tabSwitchCount: tabCount, faceViolations,
      timeUsedSeconds, reviewedQuestionIds: reviews,
      answerSnapshot: JSON.stringify({ codeState, webCode }),
    };

    try {
      const result = await submitExamAttempt(exam.id, payload);
      let analysis = null;
      try { analysis = await fetchResultAnalysis(result.id); } catch { /* non-fatal — review section just won't have data */ }
      dispatch({ type: 'SET', payload: { examPhase: 'result', submitReason: reason, lastResult: result, lastAnalysis: analysis } });
    } catch (err) {
      submittingRef.current = false;
      alert(getErrorMessage(err, 'Could not submit your exam — please check your connection and try again.'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam, mcqAnswers, codingP, codeTestResults, codeLang, webP, webCode, sqlP, sqlAnswers, sqlSubmitted, tabCount, faceViolations, timeLeft, examStartRemaining, reviews, codeState, dispatch]);

  const doSubmitRef = useRef(doSubmit);
  useEffect(() => { doSubmitRef.current = doSubmit; }, [doSubmit]);

  // Timer — runs continuously for the entire exam, independent of which
  // section the student is currently viewing.
  const timeLeftRef = useRef(timeLeft);
  useEffect(() => { timeLeftRef.current = timeLeft; }, [timeLeft]);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      const next = Math.max(0, timeLeftRef.current - 1);
      dispatch({ type: 'SET', payload: { timeLeft: next } });
      if (timeLeftRef.current <= 1) { if (timerRef.current) clearInterval(timerRef.current); doSubmitRef.current('time'); }
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  // Live proctoring channel: publishes tab-switch/fullscreen events, and listens for the
  // server's own timer sync + force-submit on tab-limit/time breaches.
  useEffect(() => {
    if (!currentUser?.id || !exam?.id) return;
    const unsubs: Array<() => void> = [];
    const disconnect = connectWs({
      onConnect: () => {
        unsubs.push(subscribeWs(`/topic/student/${currentUser.id}`, msgRaw => {
          const msg = msgRaw as { type: string; examId: number; remainingSeconds?: number; reason?: string };
          if (msg.type === 'TIMER_SYNC' && msg.examId === exam.id && msg.remainingSeconds != null) {
            dispatch({ type: 'SET', payload: { timeLeft: Math.max(0, Number(msg.remainingSeconds)) } });
          } else if (msg.type === 'FORCE_SUBMIT' && msg.examId === exam.id) {
            doSubmitRef.current(msg.reason || 'time');
          }
        }));
      },
      onError: () => { /* Live monitoring is a nice-to-have during the exam — never block the student on it. */ },
    });
    return () => { unsubs.forEach(u => u()); disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, exam?.id]);

  // Security — refs mirror live values so listeners (recreated only per examPhase change)
  // never read a stale snapshot.
  const tabCountRef = useRef(tabCount);
  useEffect(() => { tabCountRef.current = tabCount; }, [tabCount]);
  const pendingStripMsgRef = useRef(pendingStripMsg);
  useEffect(() => { pendingStripMsgRef.current = pendingStripMsg; }, [pendingStripMsg]);

  useEffect(() => {
    const cleanup = setupAntiCheat({
      onTabSwitch: () => {
        const violationCount = tabCountRef.current + 1;
        tabCountRef.current = violationCount; // update immediately — don't wait for the render round-trip
        dispatch({ type: 'TAB_SWITCH' });
        publishWs('/app/exam.event', { type: 'TAB_SWITCH', examId: exam.id, studentId: currentUser?.id, studentName: state.userName, violationCount });
        if (violationCount >= maxTabs) doSubmitRef.current('tabLimit');
      },
      onFullscreenExit: () => {
        publishWs('/app/exam.event', { type: 'FULLSCREEN_EXIT', examId: exam.id, studentId: currentUser?.id, studentName: state.userName });
        const b = document.getElementById('fs-blocker');
        if (b) b.style.display = 'flex';
      },
    });
    // Re-show the warning strip on tab return; the "N warnings left" pill is reactive already.
    const onVis = () => {
      if (!document.hidden && pendingStripMsgRef.current) {
        const strip = document.getElementById('sec-strip');
        if (strip) { strip.textContent = pendingStripMsgRef.current; strip.style.display = 'flex'; setTimeout(() => { strip.style.display = 'none'; dispatch({ type: 'CLEAR_STRIP' }); }, 5500); }
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => { cleanup(); document.removeEventListener('visibilitychange', onVis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reFS = () => { const el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().then(() => { const b = document.getElementById('fs-blocker'); if (b) b.style.display = 'none'; }).catch(() => { }); };

  const nextBtn = () => {
    const p = examPhase;
    if (p === 'mcq') {
      if (codingP.length > 0) return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'coding_intro' } })}>MCQ Done → Coding</button>;
      if (sqlP.length > 0) return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'sql' } })}>MCQ Done → SQL</button>;
      if (webP.length > 0) return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'webdev' } })}>MCQ Done → Web</button>;
      return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => doSubmit('manual')}>⬆ Submit</button>;
    }
    if (p === 'coding_intro') {
      return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'coding' } })}>Start Coding →</button>;
    }
    if (p === 'coding') {
      if (sqlP.length > 0) return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'sql' } })}>Coding Done → SQL</button>;
      if (webP.length > 0) return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'webdev' } })}>Coding Done → Web</button>;
      return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => doSubmit('manual')}>⬆ Submit</button>;
    }
    if (p === 'sql') {
      if (webP.length > 0) return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'webdev' } })}>SQL Done → Web Dev</button>;
      return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => doSubmit('manual')}>⬆ Submit</button>;
    }
    return <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => doSubmit('manual')}>⬆ Final Submit</button>;
  };

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <div id="fs-blocker" className="fixed inset-0 bg-[rgba(15,36,56,.97)] z-99999 hidden flex-col items-center justify-center gap-4 text-center p-7.5 text-white">
        <div className="text-[46px]">⛶</div>
        <h2 className="font-display text-danger text-[21px]">Fullscreen Required</h2>
        <p className="text-muted text-[13px] max-w-85 text-center">Exiting fullscreen is not allowed during the exam.</p>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3.5 py-2.5 text-[13px] rounded-[10px] disabled:opacity-45 disabled:cursor-not-allowed" onClick={reFS}>↩ Return to Fullscreen</button>
      </div>
      <div id="sec-strip" className="fixed top-0 left-0 right-0 z-9999 bg-danger text-white font-bold text-[12px] px-4 py-2 flex items-center justify-center gap-2.5" />
      <div className="bg-surface border-b border-line h-13.5 px-4.5 flex items-center justify-between shrink-0 shadow-card">
        <div className="flex items-center gap-2.5">
          <div className="font-display text-[13px] font-extrabold text-secondary">Test<span className="text-primary">Nexus</span></div>
          <div className="flex items-center gap-1.5 bg-surface-2 border border-line-strong rounded-full px-3 py-1.25 text-[11.5px] font-bold text-foreground"><div className="w-1.5 h-1.5 rounded-full animate-blink" style={{ background: phClr }} />{isMCQ ? 'MCQ' : isCodingIntro ? 'Coding' : isCode ? 'Coding' : isSQL ? 'SQL' : isWeb ? 'Web Dev' : ''}</div>
          {isCodingIntro && mcqQ.length > 0 && <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'mcq' } })}>← MCQ</button>}
          {isCode && mcqQ.length > 0 && <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'mcq' } })}>← MCQ</button>}
          {isSQL && codingP.length > 0 && <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'coding' } })}>← Coding</button>}
          {isWeb && sqlP.length > 0 && <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'sql' } })}>← SQL</button>}
        </div>
        <div className="flex items-center gap-2">
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: tabCount > 0 ? 'rgba(249,69,96,.1)' : 'var(--s2)', border: `1px solid ${tabCount > 0 ? 'rgba(249,69,96,.25)' : 'var(--b2)'}`, borderRadius: 8, padding: '5px 10px', fontSize: 11 }}>
            <span>{tabCount > 0 ? '⚠️' : '🛡️'}</span>
            <span className={`warn-pill-count font-bold ${tabCount > 0 ? 'text-danger' : 'text-muted'}`}>{wLeft} warning{wLeft !== 1 ? 's' : ''} left</span>
          </div>
          <div className="flex items-center gap-1.5 bg-surface-2 border border-line rounded-lg px-3 py-1.25">
            <i className="ti ti-clock text-[13px]" aria-hidden="true" />
            <span style={{ fontFamily: 'Plus Jakarta Sans,sans-serif', fontWeight: 800, fontSize: 15, letterSpacing: 1, color: timeLeft < 300 ? 'var(--danger)' : timeLeft < 600 ? 'var(--warn)' : 'var(--tx)' }}>{fmtTime(timeLeft)}</span>
          </div>
          {nextBtn()}
        </div>
      </div>
      <div className="flex-1 flex overflow-hidden">
        <div className="w-[256px] bg-surface border-r border-line p-3.25 flex flex-col gap-3 overflow-y-auto shrink-0">
          <WebcamMonitor examId={exam.id} onViolation={kind => { dispatch({ type: 'FACE_VIOLATION', kind }); }} disabled={exam.webcamEnabled === false} />
          <QNav state={state} dispatch={dispatch} mcqQ={mcqQ} codingP={codingP} sqlP={sqlP} webP={webP} />
          <div className="text-[10px] text-faint flex flex-col gap-0.75">
            {([['var(--ac)', 'Answered'], ['var(--warn)', 'Marked Review'], ['var(--s3)', 'Not Attempted'], ['var(--ac3)', 'Submitted']] as const).map(([c, l]) => (
              <div key={l} className="flex items-center gap-1.25"><div style={{ width: 8, height: 8, borderRadius: 2, background: c, flexShrink: 0 }} /><span>{l}</span></div>
            ))}
          </div>
          <div className="bg-[rgba(249,69,96,0.07)] border border-[rgba(249,69,96,0.14)] rounded-lg px-2.5 py-1.75 text-[11px] text-danger font-semibold flex items-center gap-1.25">
            <i className="ti ti-shield-off text-[13px]" aria-hidden="true" /> Tab + fullscreen monitored
          </div>
        </div>
        {isCodingIntro && (
          <div className="flex-1 bg-[linear-gradient(160deg,#eaf3fb,#dceaf6)] dark:bg-[linear-gradient(160deg,#0d121c,#121a28)] flex items-center justify-center p-6 overflow-hidden">
            <div className="bg-surface border border-line rounded-[22px] p-9.5 max-w-135 w-full text-center shadow-card-xl relative">
              <div className="text-[46px] mb-3.5">💻</div>
              <div className="font-display text-[22px] font-extrabold mb-1.25 text-foreground">MCQ Done! Coding Next</div>
              <p className="text-[13px] text-muted mb-4.5">Great work on MCQs. Now solve the coding problems.</p>
              <div className="grid gap-2.5 mb-5.5 grid-cols-3">
                <div className="bg-surface-2 rounded-xl p-3.5 border border-line"><div className="font-display text-[21px] font-extrabold text-primary">{codingP.length}</div><div className="text-[10px] text-muted mt-0.5">Problems</div></div>
                <div className="bg-surface-2 rounded-xl p-3.5 border border-line"><div className="font-display text-[21px] font-extrabold text-primary">{codingP.reduce((s, p) => s + p.marks, 0)}</div><div className="text-[10px] text-muted mt-0.5">Marks</div></div>
                <div className="bg-surface-2 rounded-xl p-3.5 border border-line"><div className="font-display text-[21px] font-extrabold text-primary">{fmtTime(timeLeft)}</div><div className="text-[10px] text-muted mt-0.5">Time Left</div></div>
              </div>
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center p-3 disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'coding' } })}>Start Coding →</button>
            </div>
          </div>
        )}
        {isMCQ && <MCQSection state={state} dispatch={dispatch} />}
        {isCode && <CodingSection state={state} dispatch={dispatch} />}
        {isSQL && <SQLSection state={state} dispatch={dispatch} />}
        {isWeb && <WebDevSection state={state} dispatch={dispatch} />}
      </div>
    </div>
  );
}

interface QNavProps {
  state: AppState; dispatch: Dispatch;
  mcqQ: MCQQuestion[]; codingP: CodingQuestion[]; sqlP: SqlQuestion[]; webP: WebDevQuestion[];
}

function QNav({ state, dispatch, mcqQ, codingP, sqlP, webP }: QNavProps) {
  const { examPhase, mcqCur, mcqAnswers, reviews, cIdx, sIdx, wIdx, codeState, sqlSubmitted, webCode } = state;
  const isMCQ = examPhase === 'mcq', isCode = examPhase === 'coding', isSQL = examPhase === 'sql', isWeb = examPhase === 'webdev';
  return (
    <div className="bg-surface-2 rounded-xl p-3 border border-line">
      {mcqQ.length > 0 && <>
        <div className="text-[10px] text-muted font-bold uppercase tracking-[0.8px] mb-1.75">MCQ Nav</div>
        <div className={`grid grid-cols-5 gap-1.25 ${codingP.length > 0 || sqlP.length > 0 || webP.length > 0 ? 'mb-3' : 'mb-0'}`}>
          {mcqQ.map((q, i) => (
            <button key={i} className={`aspect-square rounded-lg bg-surface-3 text-muted cursor-pointer text-[11px] font-bold flex items-center justify-center border-none transition-all font-display hover:-translate-y-0.5 ${isMCQ && mcqCur === i ? 'bg-primary text-white' : reviews.includes(String(q.id)) ? 'bg-[rgba(224,144,42,.2)] text-warning' : mcqAnswers[q.id] !== undefined ? 'bg-[rgba(43,127,184,.18)] text-primary' : ''}`}
              onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'mcq', mcqCur: i } })}>{i + 1}</button>
          ))}
        </div>
      </>}
      {codingP.length > 0 && <>
        <div className="text-[10px] text-muted font-bold uppercase tracking-[0.8px] mb-1.75">Coding Nav</div>
        <div className={`grid grid-cols-5 gap-1.25 ${sqlP.length > 0 || webP.length > 0 ? 'mb-3' : 'mb-0'}`}>
          {codingP.map((p, i) => (
            <button key={i} className={`aspect-square rounded-lg bg-surface-3 text-muted cursor-pointer text-[11px] font-bold flex items-center justify-center border-none transition-all font-display hover:-translate-y-0.5 ${isCode && cIdx === i ? 'bg-accent text-white' : codeState[p.id]?.submitted ? 'bg-[rgba(26,166,194,.18)] text-accent' : ''}`}
              onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'coding', cIdx: i } })}>C{i + 1}</button>
          ))}
        </div>
      </>}
      {sqlP.length > 0 && <>
        <div className="text-[10px] text-muted font-bold uppercase tracking-[0.8px] mb-1.75">SQL Nav</div>
        <div className={`grid grid-cols-5 gap-1.25 ${webP.length > 0 ? 'mb-3' : 'mb-0'}`}>
          {sqlP.map((p, i) => (
            <button key={i} className={`aspect-square rounded-lg bg-surface-3 text-muted cursor-pointer text-[11px] font-bold flex items-center justify-center border-none transition-all font-display hover:-translate-y-0.5 ${isSQL && sIdx === i ? 'bg-accent text-white' : sqlSubmitted[p.id] ? 'bg-[rgba(26,166,194,.18)] text-accent' : ''}`}
              onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'sql', sIdx: i } })}>S{i + 1}</button>
          ))}
        </div>
      </>}
      {webP.length > 0 && <>
        <div className="text-[10px] text-muted font-bold uppercase tracking-[0.8px] mb-1.75">Web Nav</div>
        <div className="grid grid-cols-5 gap-1.25">
          {webP.map((p, i) => (
            <button key={i} className={`aspect-square rounded-lg bg-surface-3 text-muted cursor-pointer text-[11px] font-bold flex items-center justify-center border-none transition-all font-display hover:-translate-y-0.5 ${isWeb && wIdx === i ? 'bg-accent text-white' : webCode[p.id]?.submitted ? 'bg-[rgba(26,166,194,.18)] text-accent' : ''}`}
              onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'webdev', wIdx: i } })}>W{i + 1}</button>
          ))}
        </div>
      </>}
    </div>
  );
}

// ── MCQ ───────────────────────────────────────────────────────────────────────
function MCQSection({ state, dispatch }: PhaseProps) {
  const { activeExam: e, mcqCur, mcqAnswers, reviews } = state;
  const mcqQ = e!.mcqQ || [], q = mcqQ[mcqCur];
  if (!q) return null;
  const isRev = reviews.includes(String(q.id)), done = Object.keys(mcqAnswers).length;
  return (
    <div className="flex-1 p-5.5 overflow-y-auto">
      <div className="h-1.25 bg-surface-3 rounded-full overflow-hidden max-w-190 mx-auto mb-3.5">
        <div className="h-full rounded-full bg-(image:--grad-teal) transition-[width] duration-300" style={{ width: `${(done / mcqQ.length) * 100}%` }} />
      </div>
      <div className="bg-surface border border-line rounded-2xl p-6 max-w-190 mx-auto shadow-card">
        <div className="flex items-center gap-2 mb-2.5">
          <span className="text-[11px] text-muted font-semibold uppercase tracking-[0.8px]">Q {mcqCur + 1}/{mcqQ.length}</span>
          {isRev && <Badge cls="b-yellow">🚩 Marked</Badge>}
          <span className="ml-auto flex gap-1.5"><DiffBadge d={q.diff} /><Badge cls="b-blue">{q.marks}m</Badge></span>
        </div>
        <div className="font-display text-[17px] font-bold leading-[1.55] mb-5.5 text-secondary">{q.q}</div>
        <div>
          {q.opts.map((o, i) => (
            <div key={i} className={`flex items-center gap-3 p-3 px-3.75 bg-surface-2 border-[1.5px] border-line-strong rounded-[11px] cursor-pointer transition-all mb-2.5 hover:border-primary hover:bg-surface${mcqAnswers[q.id] === i ? ' border-primary bg-[rgba(43,127,184,.08)]' : ''}`} onClick={() => dispatch({ type: 'ANSWER_MCQ', qid: q.id, idx: i })}>
              <div className={`w-6.5 h-6.5 rounded-[7px] bg-surface-3 flex items-center justify-center text-[11px] font-extrabold shrink-0 font-display text-muted${mcqAnswers[q.id] === i ? ' bg-primary text-white' : ''}`}>{String.fromCharCode(65 + i)}</div>
              <span className='text-foreground'>{o}</span>
              {mcqAnswers[q.id] === i && <i className="ti ti-check ml-auto text-primary" aria-hidden="true" />}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between mt-4 pt-3.25 border-t border-line">
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={mcqCur === 0} onClick={() => dispatch({ type: 'SET', payload: { mcqCur: mcqCur - 1 } })}>← Prev</button>
          <div className={`flex items-center gap-1.25 px-3.25 py-1.75 bg-[rgba(224,144,42,.08)] border border-[rgba(224,144,42,.24)] rounded-[10px] text-[12px] text-warning font-semibold cursor-pointer transition-all${isRev ? ' bg-[rgba(224,144,42,.18)]' : ''}`} onClick={() => dispatch({ type: 'TOGGLE_REVIEW', id: String(q.id) })}>
            <i className="ti ti-flag text-[13px]" aria-hidden="true" /> {isRev ? 'Marked for Review' : 'Mark for Review'}
          </div>
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={mcqCur === mcqQ.length - 1} onClick={() => dispatch({ type: 'SET', payload: { mcqCur: mcqCur + 1 } })}>Next →</button>
        </div>
      </div>
    </div>
  );
}

// ── CODING ────────────────────────────────────────────────────────────────────
const LANGS = [{ id: 'python', c: '#3b82f6', lbl: 'Python' }, { id: 'javascript', c: '#f59e0b', lbl: 'JS' }, { id: 'java', c: '#ef4444', lbl: 'Java' }, { id: 'cpp', c: '#8b5cf6', lbl: 'C++' }];
const CODE_STARTERS: Record<string, string> = {
  python: '# Modify the function parameters or return type if needed.\ndef solution():\n   # Write your code here.\n\n   return "Hello World"',
  javascript: '/* #Modify the function parameters or return type if needed. */\nfunction solution() {\n  // Write your code here.\n\n  return "Hello World";\n}',
  java: '/* #Modify the method parameters or return type if needed. */\nclass Solution {\n    public static String solution() {\n        // Write your code here.\n\n        return "Hello World";\n    }\n}',
  cpp: '/* #Modify the function parameters or return type if needed. */\n#include <string>\nusing namespace std;\nclass Solution {\npublic:\n    string solution() {\n        // Write your code here.\n\n        return "Hello World";\n    }\n};',
};

function CodingSection({ state, dispatch }: PhaseProps) {
  const { activeExam: e, cIdx, codeState, codeTestResults, codeLang } = state;
  const lang = codeLang || 'python';
  const setLang = (l: string) => dispatch({ type: 'SET', payload: { codeLang: l } }); // was local-only useState before — must be global so submit() reports the language actually used
  const [runningId, setRunningId] = useState<number | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const probs = e!.codingP || [], prob = probs[cIdx];
  if (!prob) return null;
  const cs: CodeStateEntry = codeState[prob.id] || {};
  const starter = prob.starterCode?.[lang] ?? CODE_STARTERS[lang];
  const code = (cs[lang] as string | undefined) ?? starter;
  const trs = codeTestResults[prob.id] || [], allPass = trs.length > 0 && trs.every(t => t === 'pass');
  const runTests = async () => {
    setRunningId(prob.id); setRunError(null);
    const pending: string[] = new Array((prob.tests || []).length).fill(null);
    dispatch({ type: 'SET_TEST_RESULTS', probId: prob.id, results: pending });
    try {
      const res = await runCode(prob.id, code, lang);
      if (res.error) { setRunError(res.error); dispatch({ type: 'SET_TEST_RESULTS', probId: prob.id, results: pending }); return; }
      dispatch({ type: 'SET_TEST_RESULTS', probId: prob.id, results: res.results.map(r => r.passed ? 'pass' : 'fail') });
    } catch (err) {
      setRunError(getErrorMessage(err, 'Could not run your code — check your connection and try again.'));
      dispatch({ type: 'SET_TEST_RESULTS', probId: prob.id, results: pending });
    } finally {
      setRunningId(null);
    }
  };
  return (
    <div className="flex-1 p-5.5 overflow-y-auto pt-3.5">
      <div className="flex items-center gap-1.75 max-w-325 mx-auto mb-3">
        {probs.map((p, i) => <button key={p.id} className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-2.5 py-1.25 rounded-[7px] text-[11px] border border-line-strong ${cIdx === i ? 'bg-primary text-white border-primary' : 'bg-surface text-secondary hover:bg-surface-2 hover:border-primary'}`} onClick={() => dispatch({ type: 'SET', payload: { cIdx: i } })}>{codeState[p.id]?.submitted ? '✅' : '⬜'} {p.title}</button>)}
        <span className="ml-auto text-xs text-muted">{probs.filter(p => codeState[p.id]?.submitted).length}/{probs.length} submitted</span>
      </div>
      <div className="grid grid-cols-2 gap-4 max-w-325 mx-auto">
        <div className="bg-surface border border-line rounded-2xl p-5 overflow-y-auto max-h-[calc(100vh-160px)] shadow-card">
          <div className="flex items-center gap-1.75 mb-2"><div className="font-display text-sm font-bold text-foreground">{prob.title}</div><DiffBadge d={prob.diff} /><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[rgba(43,127,184,.13)] text-accent ml-auto">{prob.marks}m</span></div>
          <div className="flex gap-1.25 flex-wrap mb-2.5">{(prob.tags || []).map(t => <Badge key={t} cls="b-blue">{t}</Badge>)}</div>
          <div className="text-[12px] font-bold text-primary mb-1.5 mt-3 uppercase tracking-[.4px]">Problem</div><div className="text-[12.5px] text-muted leading-[1.7]">{prob.desc}</div>
          <div className="text-[12px] font-bold text-primary mb-1.5 mt-3 uppercase tracking-[.4px]">Examples</div>
          {(prob.examples || []).map((ex, i) => <div key={i} className="grid grid-cols-2 gap-1.75 my-1.75">
            <div className="bg-surface-2 border border-line rounded-[10px] p-2.5 text-foreground"><span className="text-[9.5px] text-faint uppercase font-bold block mb-0.75">Input</span><code className="font-mono text-[11px]">{ex.inp}</code></div>
            <div className="bg-surface-2 border border-line rounded-[10px] p-2.5 text-foreground"><span className="text-[9.5px] text-faint uppercase font-bold block mb-0.75">Output</span><code className="font-mono text-[11px]">{ex.out}</code></div></div>)}
          <div className="text-[12px] font-bold text-primary mb-1.5 mt-3 uppercase tracking-[.4px]">Constraints</div>{(prob.constraints || []).map(c => <div key={c} className="bg-[#0f2438] border border-[rgba(255,255,255,.07)] rounded-[9px] px-3.25 py-2 font-mono text-[11px] text-[#dbe7f2] leading-[1.6] my-1.25 whitespace-pre-wrap">{c}</div>)}
          <div className="text-[12px] font-bold text-primary mb-1.5 mt-3 uppercase tracking-[.4px]">Test Cases</div>
          {(prob.tests || []).map((t, i) => <div key={i} className={`flex items-center gap-1.5 px-2.5 py-1.75 rounded-lg text-[11px] font-mono mb-1.25 ${!trs[i] ? 'bg-surface-2 text-muted border border-line' : trs[i] === 'pass' ? 'bg-[rgba(26,166,194,.1)] border border-[rgba(26,166,194,.24)] text-accent' : 'bg-[rgba(224,69,94,.1)] border border-[rgba(224,69,94,.24)] text-danger'}`}><span>{!trs[i] ? '◦' : trs[i] === 'pass' ? '✓' : '✗'}</span><span>Test {i + 1}: {t.inp} → {t.exp}</span></div>)}
        </div>
        <div className="bg-surface border border-line rounded-2xl flex flex-col overflow-hidden shadow-card">
          <div className="flex items-center justify-between p-2.5 px-3.5 bg-surface-2 border-b border-line">
            <div className="flex gap-1.25">{LANGS.map(l => <button key={l.id} className={`px-2.5 py-1.25 rounded-[7px] border border-line-strong bg-surface text-muted text-[11px] font-semibold cursor-pointer font-sans inline-flex items-center gap-1 transition-all${lang === l.id ? ' bg-primary text-primary border-primary' : ''}`} onClick={() => setLang(l.id)}><div className="w-1.5 h-1.5 rounded-full" style={{ background: l.c }} />{l.lbl}</button>)}</div>
            <div className="flex gap-1.25">
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-foreground border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET_CODE', probId: prob.id, lang, val: prob.starterCode?.[lang] ?? CODE_STARTERS[lang] })}>↺</button>
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={runningId === prob.id} onClick={runTests}>{runningId === prob.id ? '⟳ Running…' : '▶ Run Tests'}</button>
              <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg border disabled:opacity-45 disabled:cursor-not-allowed ${cs.submitted ? 'bg-[rgba(26,166,194,.08)] text-accent border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]' : 'bg-(image:--grad) text-white border-transparent shadow-card-lg hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5'}`} disabled={!!cs.submitted} onClick={() => dispatch({ type: 'SUBMIT_CODE', probId: prob.id })}>{cs.submitted ? '✅ Submitted' : '⬆ Submit'}</button>
            </div>
          </div>
          <textarea className="flex-1 bg-[#0f2438] font-mono text-[12.5px] leading-[1.75] text-[#dbe7f2] border-none outline-none p-3.75 px-4.25 resize-none min-h-65 tab-2" value={code} onChange={ev => dispatch({ type: 'SET_CODE', probId: prob.id, lang, val: ev.target.value })} spellCheck={false} />
          <div className={`bg-[#0f2438] border-t border-[rgba(255,255,255,.07)] px-3.75 py-2.75 font-mono text-[11px] leading-[1.6] min-h-22.5 max-h-37.5 overflow-y-auto text-[#8aa3bd] italic ${runError ? 'text-[#ff8095] not-italic' : trs.length === 0 ? '' : allPass ? 'text-[#5ce0a0] not-italic' : 'text-[#ff8095] not-italic'}`}>
            {runError
              ? `⚠️ ${runError}`
              : trs.length === 0 ? 'Run tests to see output…' : trs.map((r, i) => `${r === 'pass' ? '✓ ' : r === 'fail' ? '✗ ' : '• '}Test ${i + 1}: ${r === 'pass' ? 'PASSED' : r === null ? 'Pending…' : 'FAILED'}`).join('\n') + '\n' + (trs.every(t => t !== null) ? (allPass ? '🎉 All passed!' : trs.filter(r => r === 'pass').length + '/' + trs.length + ' passed.') : 'Running…')}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── SQL ───────────────────────────────────────────────────────────────────────
function SQLSection({ state, dispatch }: PhaseProps) {
  const { activeExam: e, sIdx, sqlAnswers, sqlSubmitted, sqlResults } = state;
  const probs = e!.sqlP || [], prob = probs[sIdx];
  const [running, setRunning] = useState(false);
  if (!prob) return null;
  const sql = sqlAnswers[prob.id] || '-- Write your SQL query here\n-- Check the schema panel for table/column names.';
  const res = sqlResults[prob.id], subm = sqlSubmitted[prob.id] || false;
  const runSQL = async () => {
    setRunning(true);
    try {
      const { rows, error } = await runSqlQuery(prob.id, sql);
      dispatch({ type: 'SET_SQL_RESULT', probId: prob.id, result: { rows: rows || [], error: error || null } });
    } catch (err) {
      dispatch({ type: 'SET_SQL_RESULT', probId: prob.id, result: { rows: [], error: getErrorMessage(err, 'Could not run this query.') } });
    } finally {
      setRunning(false);
    }
  };
  return (
    <div className="flex-1 p-5.5 overflow-y-auto pt-3.5">
      <div className="flex items-center gap-1.75 max-w-325 mx-auto mb-3">
        {probs.map((p, i) => <button key={p.id} className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-2.5 py-1.25 rounded-[7px] text-[11px] border border-line-strong ${sIdx === i ? 'bg-primary text-white border-primary' : 'bg-surface text-secondary hover:bg-surface-2 hover:border-primary'}`} onClick={() => dispatch({ type: 'SET', payload: { sIdx: i } })}>{sqlSubmitted[p.id] ? '✅' : '⬜'} {p.title}</button>)}
      </div>
      <div className="grid grid-cols-[230px_1fr] gap-4 max-w-325 mx-auto">
        <div className="bg-surface border border-line rounded-2xl p-4 overflow-y-auto shadow-card">
          <div className="font-display text-[13px] font-bold text-foreground mb-2.5">📋 Schema</div>
          {Object.keys(prob.schema || {}).map(t => <div key={t} className="mb-2.5"><div className="font-bold text-[12px] text-primary py-1 flex items-center gap-1.25"><i className="ti ti-database" aria-hidden="true" />{t}</div>{(prob.schema[t] || []).map(c => <div key={c.col} className="py-0.5 pl-4 text-[11px] text-muted flex items-center gap-1.75 font-mono"><span>{c.col}</span><span className="text-[10px] text-faint">{c.type}</span></div>)}</div>)}
          <div className="h-px bg-line my-2.5" />
          <div className="font-display text-[13px] font-bold text-foreground mb-2">📝 Problem</div>
          <div className="text-[12.5px] text-muted leading-[1.7]">{prob.desc}</div>
          <div className="flex gap-1.5 mt-2.25"><DiffBadge d={prob.diff} /><Badge cls="b-blue">{prob.marks}m</Badge></div>
        </div>
        <div className="bg-surface border border-line rounded-2xl flex flex-col overflow-hidden shadow-card">
          <div className="flex items-center justify-between p-2.5 px-3.5 bg-surface-2 border-b border-line">
            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" /><span className="text-xs font-bold text-foreground">SQL Editor</span></div>
            <div className="flex gap-1.25">
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET_SQL', probId: prob.id, val: '-- Write your SQL query here\nSELECT * FROM employees;' })}>↺ Reset</button>
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={running} onClick={runSQL}>{running ? '⏳ Running…' : '▶ Run Query'}</button>
              <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg border disabled:opacity-45 disabled:cursor-not-allowed ${subm ? 'bg-[rgba(26,166,194,.08)] text-accent border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]' : 'bg-(image:--grad) text-white border-transparent shadow-card-lg hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5'}`} disabled={subm} onClick={() => dispatch({ type: 'SUBMIT_SQL', probId: prob.id })}>{subm ? '✅ Submitted' : '⬆ Submit'}</button>
            </div>
          </div>
          <textarea className="flex-1 bg-[#0f2438] font-mono text-[12.5px] leading-[1.75] text-[#dbe7f2] border-none outline-none p-3.75 px-4.25 resize-none min-h-50 tab-2" value={sql} onChange={ev => dispatch({ type: 'SET_SQL', probId: prob.id, val: ev.target.value })} spellCheck={false} />
          {res ? <div className="p-2.75 border-t border-line">{res.error ? <div className="text-danger font-mono text-[11px]">{res.error}</div> : <><div className="text-xs text-muted mb-2">✓ {res.rows.length} row(s)</div>{res.rows.length > 0 && <div className="overflow-x-auto border border-line rounded-[9px]">
            <table className="w-full border-collapse font-mono text-[11.5px]">
              <thead>
                <tr>{Object.keys(res.rows[0]).map(k =>
                  <th key={k} className="bg-surface-2 px-2.5 py-2 text-left text-[10px] text-muted border border-line font-sans">{k}</th>)}
                </tr>
              </thead>
              <tbody>
                {res.rows.map((row, i) =>
                  <tr key={i}>{Object.values(row).map((v, j) =>
                    <td key={j} className="px-2.5 py-1.75 border border-line text-foreground">{String(v)}</td>)}
                  </tr>)}
              </tbody>
            </table>
          </div>}
          </>}
          </div>
            :
            <div className="bg-[#0f2438] border-t border-[rgba(255,255,255,.07)] px-3.75 py-2.75 font-mono text-[11px] leading-[1.6] min-h-22.5 max-h-37.5 overflow-y-auto text-[#8aa3bd] italic">Run your SQL query to see results…</div>
          }
        </div>
      </div>
    </div>
  );
}

// ── WEBDEV ────────────────────────────────────────────────────────────────────
function WebDevSection({ state, dispatch }: PhaseProps) {
  const { activeExam: e, wIdx, webCode } = state;
  const [activeTab, setActiveTab] = useState<'html' | 'css' | 'js'>('html');
  const probs = e!.webP || [], prob = probs[wIdx];
  if (!prob) return null;
  const def: WebCodeEntry = { html: prob.starterHtml || '', css: '', js: '' };
  const wc = webCode[prob.id] || def, subm = wc.submitted || false;
  const TABS = [{ id: 'html' as const, lbl: 'HTML', c: '#f59e0b' }, { id: 'css' as const, lbl: 'CSS', c: '#3b82f6' }, { id: 'js' as const, lbl: 'JS', c: '#10d9a0' }];

  const previewHtml = useMemo(() => {
    let html = wc.html || "";
    html = html.replace(
      "</head>",
      `<style>${wc.css || ""}</style></head>`
    );
    html = html.replace(
      "</body>",
      `<script>
            try{
                ${wc.js || ""}
            }catch(e){
                document.body.insertAdjacentHTML(
                    "beforeend",
                    "<pre style='color:red'>"+e+"</pre>"
                );
            }
        </script></body>`
    );
    return html;
  }, [wc]);

  return (
    <div className="flex-1 p-5.5 overflow-y-auto pt-3.5">
      <div className="flex items-center gap-1.75 max-w-325 mx-auto mb-3">
        {probs.map((p, i) => <button key={p.id} className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-2.5 py-1.25 rounded-[7px] text-[11px] border border-line-strong ${wIdx === i ? 'bg-primary text-white border-primary' : 'bg-surface text-secondary hover:bg-surface-2 hover:border-primary'}`} onClick={() => dispatch({ type: 'SET', payload: { wIdx: i } })}>{webCode[p.id]?.submitted ? '✅' : '⬜'} {p.title}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-4 max-w-325 mx-auto">
        <div className="flex flex-col gap-2.25">
          <div className="bg-surface border border-line rounded-2xl p-5 mb-0 shadow-card">
            <div className="font-display text-[13.5px] font-bold text-foreground mb-1">{prob.title}</div>
            <div className="text-[12.5px] text-muted leading-[1.6]">{prob.desc}</div>
            {prob.criteria && <div className="mt-2.25"><div className="text-xs font-semibold text-foreground mb-1.25">Criteria:</div>{prob.criteria.map(c => <div key={c} className="text-xs text-muted py-0.5">• {c}</div>)}</div>}
            <div className="flex gap-1.5 mt-2.25"><DiffBadge d={prob.diff} /><Badge cls="b-blue">{prob.marks}m</Badge></div>
          </div>
          <div className="flex gap-1.25 mb-2">
            {TABS.map(t => <button key={t.id} className={`px-3 py-1.5 rounded-[7px] border border-line-strong bg-surface text-muted text-[11.5px] font-semibold cursor-pointer flex items-center gap-1 transition-all font-sans${activeTab === t.id ? ' bg-primary text-white border-primary' : ''}`} onClick={() => setActiveTab(t.id)}><div className="w-1.5 h-1.5 rounded-full" style={{ background: t.c }} />{t.lbl}</button>)}
            <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed ml-auto ${subm ? 'bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]' : 'text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5'}`} disabled={subm} onClick={() => dispatch({ type: 'SUBMIT_WEB', probId: prob.id })}>{subm ? '✅ Submitted' : '⬆ Submit'}</button>
          </div>
          <div className="bg-surface border border-line rounded-2xl flex flex-col overflow-hidden shadow-card flex-1">
            <textarea className="flex-1 bg-[#0f2438] font-mono text-[12.5px] leading-[1.75] text-[#dbe7f2] border-none outline-none p-3.75 px-4.25 resize-none min-h-80 tab-2" value={wc[activeTab] || ''} onChange={ev => dispatch({ type: 'SET_WEB_CODE', probId: prob.id, tab: activeTab, val: ev.target.value })} spellCheck={false} />
          </div>
        </div>
        <div className="flex flex-col gap-2.25">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-bold text-foreground">👁 Live Preview</div>
            <div className="flex gap-1.25">
              {/* Auto Refresh */}
              {/* <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed border-[rgba(16,217,160,.24)] bg-surface text-secondary border hover:bg-surface-2 hover:border-primary" onClick={() => setAutoRefresh(!autoRefresh)}>{autoRefresh ? '⟳ Auto' : '↺ Refresh'}</button> */}
            </div>
          </div>
          <div className="flex-1 bg-white rounded-[10px] overflow-hidden border border-line min-h-105">
            <iframe
              title="preview"
              srcDoc={previewHtml}
              sandbox="allow-scripts"
              className="w-full h-full border-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── RESULT ────────────────────────────────────────────────────────────────────
function ExamResult({ state, dispatch }: PhaseProps) {
  const { activeExam: e, tabCount, faceViolations, submitReason, lastResult: r, lastAnalysis: an } = state;
  const exam = e!;
  const maxTabs = exam.maxTabSwitches || MAX_TABS;

  // Fallback for reaching this phase without a submitted result.
  if (!r) {
    return (
      <div className="min-h-screen bg-[linear-gradient(160deg,#eaf3fb,#dceaf6)] dark:bg-[linear-gradient(160deg,#0d121c,#121a28)] flex items-center justify-center p-6"><div className="bg-surface border border-line rounded-[22px] p-8.5 max-w-150 w-full shadow-card-xl">
        <div className="text-center px-5 py-9">
          <div className="text-[44px] mb-2.5">✅</div>
          <div className="font-display text-lg font-extrabold mb-1.75">Exam Submitted</div>
          <div className="text-[13px] text-muted">Check My Results for your score.</div>
        </div>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary w-full justify-center p-2.75 mt-3.5 disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { screen: 'app', page: 'dashboard', activeExam: null } })}>← Back to Dashboard</button>
      </div></div>
    );
  }

  const { pct, grade, mcqScore, codeScore, sqlScore, webScore } = r;
  const showResult = r.showResult !== false;
  // MCQ-shaped rows only (options present).
  const questionReview = (an?.questionReview || []).filter(q => q.options && q.options.length > 0);

  return (
    <div className="min-h-screen bg-[linear-gradient(160deg,#eaf3fb,#dceaf6)] dark:bg-[linear-gradient(160deg,#0d121c,#121a28)] flex items-center justify-center p-6"><div className="bg-surface border border-line rounded-[22px] p-8.5 max-w-150 w-full shadow-card-xl">
      {submitReason === 'tabLimit' && <div className="bg-[rgba(249,69,96,0.08)] border border-[rgba(249,69,96,0.2)] rounded-lg px-3.25 py-2 mb-3.5 text-xs text-danger">⚠️ Auto-submitted: {maxTabs} tab switches exceeded.</div>}
      {submitReason === 'time' && <div className="bg-[rgba(245,158,11,0.08)] border border-[rgba(245,158,11,0.2)] rounded-lg px-3.25 py-2 mb-3.5 text-xs text-warning">⏰ Auto-submitted: time ran out.</div>}
      {/* {(faceViolations.noFace > 0 || faceViolations.multi > 0) && <div className="bg-[rgba(245,158,11,0.08)] border border-[rgba(245,158,11,0.2)] rounded-lg px-3.25 py-2 mb-3 text-xs text-warning">👁 {faceViolations.noFace}× face absent · {faceViolations.multi}× multiple faces</div>} */}
      {!showResult
        ? <div className="text-center px-5 py-9"><div className="text-[44px] mb-2.5">🔒</div><div className="font-display text-lg font-extrabold mb-1.75">Results Not Released Yet</div><div className="text-[13px] text-muted">Your instructor has not released results.</div></div>
        : <>
          <div className="text-center mb-4">
            <div className="text-[38px] mb-1.75">{pct >= 80 ? '🏆' : pct >= 60 ? '🎯' : '📚'}</div>
            <div className="font-display text-xl text-foreground font-extrabold mb-0.5">{pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good Job!' : 'Keep Practicing!'}</div>
            <div className="text-[12.5px] text-muted">{exam.title} · Grade: <strong>{grade}</strong></div>
            <div className="flex justify-center my-3"><ScoreRing pct={pct} /></div>
          </div>
          <div className="grid gap-2.5 mb-4.5" style={{ gridTemplateColumns: `repeat(${[mcqScore > 0 || (exam.mcqQ || []).length > 0, (exam.codingP || []).length > 0, (exam.sqlP || []).length > 0, (exam.webP || []).length > 0, true, true].filter(Boolean).length},1fr)` }}>
            {(exam.mcqQ || []).length > 0 && <div className="bg-surface-2 border border-line rounded-[11px] p-3.25 text-center"><div className="font-display text-[18px] font-extrabold mb-px text-primary">{mcqScore}</div><div className="text-[9px] text-muted uppercase font-bold">MCQ pts</div></div>}
            {(exam.codingP || []).length > 0 && <div className="bg-surface-2 border border-line rounded-[11px] p-3.25 text-center"><div className="font-display text-[18px] font-extrabold mb-px text-accent">{codeScore}</div><div className="text-[9px] text-muted uppercase font-bold">Coding pts</div></div>}
            {(exam.sqlP || []).length > 0 && <div className="bg-surface-2 border border-line rounded-[11px] p-3.25 text-center"><div className="font-display text-[18px] font-extrabold mb-px text-warning">{sqlScore}</div><div className="text-[9px] text-muted uppercase font-bold">SQL pts</div></div>}
            {(exam.webP || []).length > 0 && <div className="bg-surface-2 border border-line rounded-[11px] p-3.25 text-center"><div className="font-display text-[18px] font-extrabold mb-px text-secondary">{webScore}</div><div className="text-[9px] text-muted uppercase font-bold">WebDev pts</div></div>}
            <div className="bg-surface-2 border border-line rounded-[11px] p-3.25 text-center"><div className="font-display text-[18px] font-extrabold mb-px text-warning">{maxTabs - tabCount}</div><div className="text-[9px] text-muted uppercase font-bold">Warnings Left</div></div>
            <div className="bg-surface-2 border border-line rounded-[11px] p-3.25 text-center"><div className={`font-display text-[18px] font-extrabold mb-px ${r.pass ? 'text-accent' : 'text-danger'}`}>{r.pass ? 'PASS' : 'FAIL'}</div><div className="text-[9px] text-muted uppercase font-bold">Result</div></div>
          </div>
          {questionReview.length > 0 && <>
            <div className="h-px bg-line my-3.5" />
            <div className="font-display text-[13px] font-bold text-foreground mb-2.5">MCQ Review</div>
            {questionReview.map(q => (
              <div key={q.questionId} style={{ padding: '10px 12px', borderRadius: 8, marginBottom: 6, border: `1px solid ${q.status === 'correct' ? 'rgba(16,217,160,.18)' : 'rgba(249,69,96,.18)'}`, background: q.status === 'correct' ? 'rgba(16,217,160,.06)' : 'rgba(249,69,96,.06)' }}>
                <div className="flex items-center gap-1.75 mb-0.75 text-[13px] font-semibold text-foreground">
                  <span>{q.status === 'correct' ? '✅' : q.status === 'skipped' ? '⬜' : '❌'}</span><span>{q.questionText}</span>
                </div>
                <div className="flex gap-3 text-xs">
                  {q.status === 'wrong' && q.selectedIndex != null && <span className="text-danger">Yours: {q.options[q.selectedIndex]}</span>}
                  {q.correctIndex != null && <span className="text-accent">✓ {q.options[q.correctIndex]}</span>}
                </div>
              </div>
            ))}
          </>}
          {!an && <div className="text-[11.5px] text-muted text-center mt-2.5">Loading detailed review…</div>}
        </>}
      <div className="h-px bg-line my-3.5" />
      <div className="flex gap-2">
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center p-2.75 disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { examPhase: 'feedback' } })}>📋 Give Feedback →</button>
        {showResult && <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary w-full justify-center p-2.75 disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { screen: 'app', page: 'examanalysis', activeExam: null, selectedResultId: r.id } })}>📊 View Analysis</button>}
      </div>
      {showResult && r.pass && (
        <div className="mt-3 text-xs text-muted text-center">
          🏆 You passed! Your Head Admin will issue your certificate after reviewing your exam record — check My Results later.
        </div>
      )}
    </div></div>
  );
}

// ── FEEDBACK ──────────────────────────────────────────────────────────────────
function ExamFeedback({ state, dispatch }: PhaseProps) {
  const { activeExam: e, fbRatings, fbChecks, fbComment, fbDone } = state;
  const exam = e!;
  const SL = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];
  if (fbDone) return <div className="min-h-screen bg-[linear-gradient(160deg,#eaf3fb,#dceaf6)] dark:bg-[linear-gradient(160deg,#0d121c,#121a28)] flex items-center justify-center p-6">
    <div className="bg-surface border border-line rounded-[22px] p-8.5 max-w-2xl w-full shadow-card-xl text-center"><div className="text-[52px] mb-3">🙏</div><div className="font-display text-xl font-extrabold mb-1.5 text-amber-400">Thank You!</div><div className="text-[13px] text-muted mb-4.5">Feedback submitted for <strong>{exam.title}</strong>.</div><button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3.5 py-2.5 text-[13px] rounded-[10px] disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { screen: 'app', page: 'dashboard', activeExam: null } })}>← Dashboard</button></div></div>;
  const secs: Array<{ key: string; label: string; q: string; type: 'stars' | 'check'; opts?: string[] }> = [
    { key: 'overall', label: 'Overall Experience', q: 'How was the overall exam?', type: 'stars' },
    ...((exam.mcqQ || []).length > 0 ? [{ key: 'mcq', label: 'MCQ Section', q: 'Rate the MCQ questions', type: 'stars' as const }] : []),
    ...((exam.codingP || []).length > 0 ? [{ key: 'coding', label: 'Coding Section', q: 'Rate the coding problems', type: 'stars' as const }] : []),
    ...((exam.sqlP || []).length > 0 ? [{ key: 'sql', label: 'SQL Section', q: 'Rate the SQL problems', type: 'stars' as const }] : []),
    ...((exam.webP || []).length > 0 ? [{ key: 'webdev', label: 'Web Dev Section', q: 'Rate the web dev problems', type: 'stars' as const }] : []),
    { key: 'diff', label: 'Difficulty', q: 'Was difficulty appropriate?', type: 'stars' },
    { key: 'interface', label: 'Platform Interface', q: 'Rate the interface', type: 'stars' },
    { key: 'issues', label: 'Issues Faced', q: 'Select all that apply', type: 'check', opts: ['Questions unclear', 'Timer too short', 'Platform slow', 'Webcam issues', 'Fullscreen problems', 'No issues at all'] },
  ];
  return <div className="min-h-screen bg-[linear-gradient(160deg,#eaf3fb,#dceaf6)] dark:bg-[linear-gradient(160deg,#0d121c,#121a28)] flex items-center justify-center p-6">
    <div className="bg-surface border border-line rounded-[22px] p-8.5 max-w-2xl w-full shadow-card-xl">
      <div className="text-[28px] mb-2.25">📋</div>
      <div className="font-display text-xl font-extrabold text-foreground mb-1">Post-Exam Feedback</div>
      <div className="text-[13px] text-muted mb-5.5">Rate your experience with <strong>{exam.title}</strong>.</div>
      {secs.map(sec => <div key={sec.key} className="mb-4.5 pb-4.5 border-b border-line">
        <label className="text-[13px] font-semibold text-accent block mb-1.25">{sec.label}</label>
        <div className="text-xs text-muted mb-1.75">{sec.q}</div>
        {sec.type === 'stars' && <><div className="flex gap-1 mt-1.25">{[1, 2, 3, 4, 5].map(s => <span key={s} className={`text-[22px] cursor-pointer filter-[grayscale(1)_opacity(.3)] transition-all ${(fbRatings[sec.key] || 0) >= s ? ' fill-none' : ''}`} onClick={() => dispatch({ type: 'SET', payload: { fbRatings: { ...fbRatings, [sec.key]: s } } })}>⭐</span>)}</div>{fbRatings[sec.key] && <div className="text-xs text-muted">{SL[fbRatings[sec.key]]}</div>}</>}
        {sec.type === 'check' && <div className="grid grid-cols-2 gap-1.75 mt-1.75">{(sec.opts || []).map(opt => <div key={opt} className={`flex items-center gap-1.5 px-2.5 py-2 bg-surface-2 border border-line-strong rounded-[10px] cursor-pointer text-[12px] transition-all text-muted${(fbChecks[sec.key] || []).includes(opt) ? ' border-primary bg-[rgba(43,127,184,.08)] text-primary' : ''}`} onClick={() => dispatch({ type: 'TOGGLE_FB_CHECK', key: sec.key, opt })}><span>{(fbChecks[sec.key] || []).includes(opt) ? '✓' : '○'}</span><span className="flex-1">{opt}</span></div>)}</div>}
      </div>)}
      <div className="mb-4.5 pb-4.5 border-b border-line text-foreground"><label className="text-[13px] font-semibold block mb-1.25">Additional Comments</label><div className="mb-3.5 mt-1.5"><textarea rows={4} placeholder="Specific feedback…" className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={fbComment || ''} onChange={ev => dispatch({ type: 'SET', payload: { fbComment: ev.target.value } })} /></div></div>
      <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center p-2.75 cursor-pointer px-3 py-1.5 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { fbDone: true } })}>Submit Feedback 📤</button>
    </div></div>;
}

// ── CERTIFICATE ───────────────────────────────────────────────────────────────
function ExamCert({ state, dispatch }: PhaseProps) {
  const { certData, activeExam: e, userName } = state;
  const cert = certData as { pct: number; grade: string } | null;
  if (!cert) return null;
  return <Certificate userName={userName} examTitle={e!.title} pct={cert.pct} grade={cert.grade}
    onPrint={() => window.print()}
    onBack={() => dispatch({ type: 'SET', payload: { screen: 'app', page: 'dashboard', activeExam: null } })} />;
}
