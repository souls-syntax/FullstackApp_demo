import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { checkAccess, getErrorMessage } from '../utils/helpers';
import { Badge } from '../components/Badge/Badge';
import { startExamAttempt } from '../services/examService';
import { fetchMyResults } from '../services/resultService';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import type { Exam } from '../types';
import type { Action, CodeStateEntry, WebCodeEntry } from '../store/reducer';

import Login from '../features/auth/Login/Login';
import Sidebar from '../components/Sidebar/Sidebar';
import Navbar from '../components/Navbar/Navbar';
import AdminDashboard from '../features/faculty-dashboard/AdminDashboard/AdminDashboard';
import StudentDashboard from '../features/student-dashboard/StudentDashboard/StudentDashboard';
import SuperAdminDashboard from '../features/admin-dashboard/SuperAdminDashboard/SuperAdminDashboard';
import UserManagement from '../features/admin-dashboard/UserManagement/UserManagement';
import ExamApprovals from '../features/admin-dashboard/ExamApprovals/ExamApprovals';
import Certificates from '../features/admin-dashboard/Certificates/Certificates';
import QuestionBank from '../features/shared/QuestionBank/QuestionBank';
import ExamConfig from '../features/faculty-dashboard/ExamConfig/ExamConfig';
import ResultPage from '../features/shared/ResultPage/ResultPage';
import StudentList from '../features/faculty-dashboard/StudentList/StudentList';
import Analytics from '../features/shared/Analytics/Analytics';
import ExamAnalysis from '../features/student-dashboard/ExamAnalysis/ExamAnalysis';
import Profile from '../features/shared/Profile/Profile';
import ChangePw from '../features/shared/ChangePw/ChangePw';
import MyResults from '../features/student-dashboard/MyResults/MyResults';
import ExamPage from '../features/student-dashboard/ExamPage/ExamPage';
import ExamManagement from '../features/admin-dashboard/ExamManagement/ExamManagement';
import MyCertificates from '../features/student-dashboard/MyCertificates/MyCertificates';
import FacultyApprovalCenter from '../features/faculty-dashboard/FacultyApprovalCenter/FacultyApprovalCenter';
import LiveMonitor from '../features/shared/LiveMonitor/LiveMonitor';

function StudentExamList() {
  const { state, dispatch } = useAuth();
  const { exams, examHistory } = state;
  const [startingId, setStartingId] = useState<number | null>(null);
  // Exams the student has already submitted — the backend refuses to re-start these.
  const submittedExamIds = new Set((examHistory || []).map(h => h.examId));

  const getPriority = (exam: Exam) => {
    const access = checkAccess(exam);
    const submitted = submittedExamIds.has(exam.id);
    if (access.ok && !submitted) return 0;
    if (access.status === "upcoming") return 1;
    if (submitted) return 2;
    return 3;
  };

  const active = exams.filter(e => e.status === "active").sort((a, b) => {
    const diff = getPriority(a) - getPriority(b);
    if (diff !== 0) return diff;
    return (
      new Date(a.startTime || a.date || 0).getTime() -
      new Date(b.startTime || b.date || 0).getTime()
    );
  });

  const formatDate = (value?: string | null) => {
    if (!value) return '--';
    const d = new Date(value);
    return isNaN(d.getTime())
      ? '--'
      : d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
  };
  const formatTime = (value?: string | null) => {
    if (!value) return '--:--';
    const d = new Date(value);
    return isNaN(d.getTime())
      ? '--:--'
      : d.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
  };

  const handleStart = async (exam: Exam) => {
    setStartingId(exam.id);
    try {
      const { exam: startedExam, remainingSeconds, lateJoin } = await startExamAttempt(exam.id);
      let restoredCodeState: Record<string, CodeStateEntry> = {};
      let restoredWebCode: Record<string, WebCodeEntry> = {};
      try { restoredCodeState = JSON.parse(localStorage.getItem('testnexus_codeState') || '{}'); } catch { /* ignore */ }
      try { restoredWebCode = JSON.parse(localStorage.getItem('testnexus_webCode') || '{}'); } catch { /* ignore */ }
      dispatch({
        type: 'SET', payload: {
          screen: 'exam', activeExam: startedExam, examPhase: 'instructions',
          mcqAnswers: {}, reviews: [], mcqCur: 0, codeState: restoredCodeState, sqlAnswers: {},
          sqlSubmitted: {}, sqlResults: {}, webCode: restoredWebCode, webTab: 'html',
          cIdx: 0, sIdx: 0, wIdx: 0, codeLang: 'python', codeTestResults: {},
          timeLeft: remainingSeconds, examStartRemaining: remainingSeconds, tabCount: 0, submitReason: null,
          faceViolations: { noFace: 0, multi: 0 }, certData: null, fbDone: false,
          fbRatings: {}, fbChecks: {}, fbComment: '', pendingStripMsg: null,
          lastResult: null, lastAnalysis: null,
          lateJoinNotice: lateJoin ? 'You joined after the exam started — your remaining time has been adjusted accordingly.' : null,
        },
      });
    } catch (err) {
      // Re-fetch results so the button reflects an already-submitted state on next render.
      const message = getErrorMessage(err, '');
      const alreadySubmitted = /already submitted/i.test(message);
      alert(alreadySubmitted
        ? 'You have already submitted this exam, so it can\'t be started again.'
        : (message || 'Could not start this exam.'));
      if (alreadySubmitted) {
        try { dispatch({ type: 'SET', payload: { examHistory: await fetchMyResults() } }); } catch { /* non-fatal */ }
      }
    } finally {
      setStartingId(null);
    }
  };

  if (!active.length) return (
    <div className="text-center px-5 py-15 text-muted">
      <div className="text-[44px] mb-2.5">📋</div>
      <div className="font-display text-[17px] text-foreground mb-1.5">No Exams Available</div>
      <div className="text-[13px]">No approved exams scheduled. Check back later.</div>
    </div>
  );

  return (
    <div>
      <div className="font-display text-[15px] font-bold mb-3.5 text-foreground">Available Exams</div>
      {active.map(e => {
        const a = checkAccess(e);
        const submitted = submittedExamIds.has(e.id);
        return (
          <Card key={e.id}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-display text-[15px] font-bold text-foreground">{e.title}</div>
                <div className="text-[11px] text-muted mt-0.75">{formatDate(e.date) || "Any time"} · {e.duration} min · {e.mode}</div>
              </div>
              <Badge cls={submitted ? 'b-blue' : a.ok ? 'b-green' : a.status === 'upcoming' ? 'b-blue' : 'b-red'}>
                {submitted ? '✅ Submitted' : a.ok ? '🟢 Open' : a.status === 'upcoming' ? '🕐 ' + a.msg : '🔴 ' + a.msg}
              </Badge>
            </div>
            <div className="flex gap-1.5 flex-wrap mb-2.25">
              <Badge cls="b-purple">{e.mode.toUpperCase()}</Badge>
              {(e.mcqQ || []).length > 0 && <Badge cls="b-blue">{e.mcqQ.length} MCQ</Badge>}
              {(e.codingP || []).length > 0 && <Badge cls="b-green">{e.codingP.length} Coding</Badge>}
              {(e.sqlP || []).length > 0 && <Badge cls="b-yellow">{e.sqlP.length} SQL</Badge>}
              {(e.webP || []).length > 0 && <Badge cls="b-purple">{e.webP.length} Web Dev</Badge>}
              {e.isFinalExam && <Badge cls="b-red">🏁 Final Exam</Badge>}
              {!e.showResult && <Badge cls="b-red">🔒 Results Hidden</Badge>}
            </div>
            {(e.startTime || e.endTime) && (
              <div className={['rounded-[10px] px-3.5 py-2.5 flex items-center gap-2 text-[12px] mt-2.25',
                a.ok ? 'bg-[rgba(26,166,194,.08)] border border-[rgba(26,166,194,.28)] text-accent' :
                  a.status === 'closed' ? 'bg-[rgba(224,69,94,.08)] border border-[rgba(224,69,94,.28)] text-danger' :
                    'bg-[rgba(224,144,42,.08)] border border-[rgba(224,144,42,.24)] text-warning'].join(' ')}>
                <i className="ti ti-clock text-[13px]" aria-hidden="true" />
                {' '}Window: {formatTime(e.startTime)} – {formatTime(e.endTime)} on {formatDate(e.startTime)}
              </div>
            )}
            <div className="mt-3.25">
              <Button variant="primary" size="sm" disabled={submitted || !a.ok || startingId === e.id}
                onClick={() => handleStart(e)}>
                {submitted ? '✅ Submitted' : startingId === e.id ? 'Starting…' : a.ok ? '▶ Start Exam' : a.status === 'upcoming' ? 'Not Open Yet' : 'Exam Closed'}
              </Button>
              {!submitted && !a.ok && <span className="text-xs text-muted ml-2.75">{a.msg}</span>}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function PageContent() {
  const { state } = useAuth();
  const { role, page } = state;
  const isSuperAdmin = role === 'superadmin';
  const isFaculty = role === 'faculty';

  if (isSuperAdmin) {
    if (page === 'dashboard') return <SuperAdminDashboard />;
    if (page === 'faculty') return <UserManagement role="faculty" />;
    if (page === 'students') return <UserManagement role="student" />;
    if (page === 'examapprovals') return <ExamApprovals />;
    if (page === 'exammanagement') return <ExamManagement />;
    if (page === 'livemonitor') return <LiveMonitor />;
    if (page === 'certificates') return <Certificates />;
    if (page === 'questions') return <QuestionBank />;
    if (page === 'results') return <ResultPage />;
    if (page === 'analytics') return <Analytics />;
    if (page === 'profile') return <Profile />;
    if (page === 'chpw') return <ChangePw />;
  }
  if (isFaculty) {
    if (page === 'dashboard') return <AdminDashboard />;
    if (page === 'questions') return <QuestionBank />;
    if (page === 'exams') return <ExamConfig />;
    if (page === 'peerapprovals') return <FacultyApprovalCenter />;
    if (page === 'livemonitor') return <LiveMonitor />;
    if (page === 'results') return <ResultPage />;
    if (page === 'students') return <StudentList />;
    if (page === 'analytics') return <Analytics />;
    if (page === 'profile') return <Profile />;
    if (page === 'chpw') return <ChangePw />;
  }
  // Student
  if (page === 'dashboard') return <StudentDashboard />;
  if (page === 'exam') return <StudentExamList />;
  if (page === 'myresults') return <MyResults />;
  if (page === 'mycertificates') return <MyCertificates />;
  if (page === 'examanalysis') return <ExamAnalysis />;
  if (page === 'profile') return <Profile />;
  if (page === 'chpw') return <ChangePw />;

  return <div className="text-center p-15 text-muted">Page not found.</div>;
}

export default function AppRoutes() {
  const { state } = useAuth();
  const { screen } = state;

  if (screen === 'auth') return <Login />;

  if (screen === 'exam') return <ExamPage />;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="bg-surface flex-1 flex flex-col overflow-hidden">
        <Navbar />
        <div className="flex-1 p-6 overflow-y-auto">
          <PageContent />
        </div>
      </div>
    </div>
  );
}
