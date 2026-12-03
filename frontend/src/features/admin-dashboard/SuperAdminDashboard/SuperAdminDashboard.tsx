import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { StatCard } from '../../../components/ui/StatCard';
import { Button, Card, CardHead, Spinner } from '../../../components/ui';
import { fetchExamResults } from '../../../services/resultService';
import { fetchStudents, fetchFaculty } from '../../../services/userService';
import type { User } from '../../../types';
import { Badge } from '@/components/Badge/Badge';

type Counts = { faculty: number; students: number; pending: number; certs: number | null };
const ZERO: Counts = { faculty: 0, students: 0, pending: 0, certs: null };

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value?: string | null) => {
  if (!value) return "--:--";
  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getTotalQuestions = (e: any) =>
  (e.mcqQ?.length || 0) +
  (e.codingP?.length || 0) +
  (e.sqlP?.length || 0) +
  (e.webP?.length || 0);

const getTotalMarks = (e: any) => {
  const sum = (arr?: { marks?: number }[]) =>
    (arr || []).reduce((t, q) => t + (q.marks || 0), 0);
  return (
    sum(e.mcqQ) +
    sum(e.codingP) +
    sum(e.sqlP) +
    sum(e.webP)
  );
};

export default function SuperAdminDashboard() {
  const { state, dispatch } = useAuth();
  const { exams, users } = state;
  const [counts, setCounts] = useState<Counts>(ZERO);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const [students, faculty] = await Promise.all([fetchStudents(), fetchFaculty()]);
        const freshUsers: User[] = [...students, ...faculty];
        if (cancelled) return;
        const facultyCount = faculty.length;
        const studentCount = students.length;
        const pendingExams = exams.filter(e => e.status === 'pending_approval').length;
        const finalExams = exams.filter(e => e.isFinalExam);
        let certsIssued: number | null = 0;
        if (finalExams.length > 0) {
          try {
            const lists = await Promise.all(finalExams.map(e => fetchExamResults(e.id)));
            if (!cancelled) certsIssued = lists.flat().filter(r => r.certificateIssued).length;
          } catch {
            if (!cancelled) certsIssued = null;
          }
        }
        if (cancelled) return;
        setCounts({ faculty: facultyCount, students: studentCount, pending: pendingExams, certs: certsIssued });
        dispatch({ type: 'SET', payload: { users: freshUsers } });
        setLoading(false);
      } catch {
        if (cancelled) return;
        setCounts(users.length > 0 ? {
          faculty: users.filter(u => u.role === 'faculty').length,
          students: users.filter(u => u.role === 'student').length,
          pending: exams.filter(e => e.status === 'pending_approval').length,
          certs: null,
        } : ZERO);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [exams, users.length]);

  const pendingExams = React.useMemo(() => exams.filter(e => e.status === "pending_approval"), [exams]);

  return (
    <div>
      <div className="grid gap-3.5 mb-5 grid-cols-4">
        <StatCard icon="🧑‍🏫" label="Faculty" value={loading ? <Spinner size={20} /> : counts.faculty} accent="var(--ac)" />
        <StatCard icon="🎓" label="Students" value={loading ? <Spinner size={20} /> : counts.students} accent="var(--ac3)" />
        <StatCard icon="⏳" label="Exams Awaiting Approval" value={counts.pending} accent="var(--warn)" />
        <StatCard icon="🏆" label="Certificates Issued" value={counts.certs ?? '—'} accent="var(--ac2)" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHead title="Exams Needing Your Approval" />
          {pendingExams.length === 0 ? (
            <div className="text-[13px] text-muted">Nothing waiting — you're all caught up. 🎉</div>
          ) : pendingExams.slice(0, 5).map(e => {
            const totalQuestions = getTotalQuestions(e);
            const totalMarks = getTotalMarks(e);
            return (
              <div key={e.id} className="py-3 border-t border-line">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="font-bold text-[14px] text-foreground">{e.title}</div>
                    <div className="text-[11px] text-muted mt-1">Faculty: <strong className="text-foreground">{" "}{e.createdBy || "Faculty"}</strong></div>
                    <div className="text-[11px] text-muted mt-1">📅 {formatDate(e.startTime)} {" • "} 🕒 {formatTime(e.startTime)} {" - "} {formatTime(e.endTime)}</div>
                    <div className="text-[11px] text-muted mt-1">{e.mode.toUpperCase()}{" • "}{e.duration} min{" • "}{totalQuestions} Questions{" • "}{totalMarks} Marks</div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {(e.mcqQ?.length || 0) > 0 && <Badge cls="b-blue"> {e.mcqQ.length} MCQ </Badge>}
                      {(e.codingP?.length || 0) > 0 && <Badge cls="b-green"> {e.codingP.length} Coding </Badge>}
                      {(e.sqlP?.length || 0) > 0 && <Badge cls="b-yellow"> {e.sqlP.length} SQL </Badge>}
                      {(e.webP?.length || 0) > 0 && <Badge cls="b-purple"> {e.webP.length} Web </Badge>}
                      {e.webcamEnabled && <Badge cls="b-blue"> 📷 Webcam </Badge>}
                      {e.randomizeQ && <Badge cls="b-blue"> 🔀 Random Q </Badge>}
                      {e.randomizeOpts && <Badge cls="b-blue"> 🔀 Random Opt </Badge>}
                      {e.isFinalExam && <Badge cls="b-red"> 🏁 Final </Badge>}
                    </div>
                  </div>
                  <Button variant="primary" size="sm" onClick={() => dispatch({ type: "SET", payload: { page: "examapprovals", }, })}>
                    Review →
                  </Button>
                </div>
              </div>
            );
          })}
        </Card>
        <Card>
          <CardHead title="Quick Actions" />
          <div className="flex flex-col gap-2 pt-4 border-t border-line">
            <Button variant="secondary" fullWidth onClick={() => dispatch({ type: 'SET', payload: { page: 'faculty' } })}>🧑‍🏫 Manage Faculty</Button>
            <Button variant="secondary" fullWidth onClick={() => dispatch({ type: 'SET', payload: { page: 'students' } })}>🎓 Manage Students</Button>
            <Button variant="secondary" fullWidth onClick={() => dispatch({ type: 'SET', payload: { page: 'examapprovals' } })}>📋 Exam Approvals</Button>
            <Button variant="secondary" fullWidth onClick={() => dispatch({ type: 'SET', payload: { page: 'exammanagement' } })}>🗂 Manage All Exams</Button>
            <Button variant="secondary" fullWidth onClick={() => dispatch({ type: 'SET', payload: { page: 'certificates' } })}>🏆 Issue Certificates</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
