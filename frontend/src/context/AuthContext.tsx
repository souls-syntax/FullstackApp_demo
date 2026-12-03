import React, { createContext, useContext, useReducer, useEffect, useRef, useState, type ReactNode } from 'react';
import { reducer, INIT_STATE, type AppState, type Action } from '../store/reducer';
// import data from '../data/data.json';
import { hasStoredSession, getStoredSessionUser, logout as authLogout } from '../services/authService';
import { fetchExams, fetchAllQuestions } from '../services/examService';
import { fetchMyResults } from '../services/resultService';
import { fetchStudents, fetchFaculty } from '../services/userService';
import type { Question, Exam } from '../types';
import type { ApiError } from '../services/apiClient';
import { getErrorMessage } from '../utils/helpers';

interface AuthContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  dataError: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Fallback content shown only until the first real fetch resolves (or if that
// fetch fails, e.g. backend not running) — never persisted, never authoritative.
// const sampleMCQ = [...data.initMCQ] as unknown as Question[];
// const sampleExam: Exam = {
//   id: 1001, title: 'Sample Aptitude Test', mode: 'mcq', duration: 30,
//   date: '', startTime: '', endTime: '',
//   showResult: true, isFinalExam: false, status: 'active', allResults: [],
//   webcamEnabled: true, maxTabSwitches: 5, randomizeQ: false, randomizeOpts: false,
//   mcqQ: sampleMCQ as never[], codingP: [], sqlP: [], webP: [],
// };

export function AuthProvider({ children }: { children: ReactNode }) {
  const storedSession = hasStoredSession() ? getStoredSessionUser() : null;

  const initState: AppState = {
    ...INIT_STATE,
    // allQ: [...data.initMCQ, ...data.initCoding, ...data.initSQL, ...data.initWebDev] as unknown as Question[],
    // exams: [sampleExam],
    users: [],
    theme: ((typeof localStorage !== 'undefined' && localStorage.getItem('testnexus_theme')) || 'light') as AppState['theme'],
    // Restore a previous session immediately (optimistic) — real data is fetched right after mount.
    ...(storedSession ? {
      screen: 'app' as const, page: 'dashboard', role: storedSession.role as AppState['role'],
      userName: storedSession.name, userEmail: storedSession.email, currentUser: storedSession.user,
      adminInfo: storedSession.user,
    } : {}),
  };
  const [state, dispatch] = useReducer(reducer, initState);
  const [dataError, setDataError] = useState<string | null>(null);
  const hydratedFor = useRef<number | null>(null); // tracks which user id we've already hydrated, so we don't re-fetch every render

  // Apply + persist the light/dark theme.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    try { localStorage.setItem('testnexus_theme', state.theme); } catch { /* ignore */ }
  }, [state.theme]);

  // Fetch real data from the backend right after login (or session restore on page refresh).
  useEffect(() => {
    const user = state.currentUser;
    if (!user) { hydratedFor.current = null; return; }

    if (hydratedFor.current === user.id) return; // already hydrated this session
    // hydratedFor.current = user.id; // moved this after the dispatch

    const role = state.role;

    let cancelled = false;
    (async () => {
      try {
        // Fetch users in parallel with exams/questions so an earlier throw can't
        // abort the user fetch — the previous sequential chain meant any
        // fetchExams/fetchAllQuestions error skipped fetchStudents/fetchFaculty
        // entirely, leaving the Head Admin dashboard's counts stale after refresh.
        const needUsers = role === 'superadmin' || role === 'faculty';
        
        const [exams, results, usersResult] = await Promise.all([
          fetchExams(),
          role === 'student' ? fetchMyResults() : Promise.resolve([]),
          role === 'superadmin'
            ? Promise.all([fetchStudents(), fetchFaculty()])
              .then(([s, f]) => [...s, ...f] as AppState['users'])
            : role === 'faculty'
              ? fetchStudents()
              : Promise.resolve([] as AppState['users']),
        ]);

        // Question bank is faculty/superadmin-only on the backend; students only ever see
        // questions embedded (and answer-stripped) inside an exam they're taking.
        const allQ = role !== 'student' ? await fetchAllQuestions() : [];
        
        if (cancelled) return;
        setDataError(null);

        dispatch({
          type: 'SET',
          payload: {
            exams, examHistory: results,
            ...(role !== 'student' ? { allQ } : {}),
            ...(needUsers ? { users: usersResult } : {}),
          },
        });

        hydratedFor.current = user.id;
      } catch (err) {
        if (cancelled) return;
        if ((err as ApiError).status === 401) { dispatch({ type: 'LOGOUT' }); return; }
        setDataError(getErrorMessage(err, 'Could not load data from the TestNexus server.'));
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentUser?.id, state.role]);

  // Clear the stored session the moment we land back on the auth screen (covers LOGOUT and the 401-triggered forced-logout path alike).
  // useEffect(() => {
  //   if (!state.currentUser) authLogout();
  // }, [state.currentUser]);

  return (
    <AuthContext.Provider value={{ state, dispatch, dataError }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
