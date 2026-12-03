import React, { createContext, useContext, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import type { AppState, Action } from '../store/reducer';

type ExamSlice = Pick<AppState,
  | 'activeExam' | 'examPhase' | 'mcqAnswers' | 'reviews' | 'mcqCur'
  | 'codeState' | 'sqlAnswers' | 'sqlSubmitted' | 'sqlResults'
  | 'webCode' | 'webTab' | 'cIdx' | 'sIdx' | 'wIdx' | 'codeLang'
  | 'codeTestResults' | 'timeLeft' | 'tabCount' | 'submitReason'
  | 'faceViolations' | 'pendingStripMsg' | 'certData'
  | 'fbRatings' | 'fbChecks' | 'fbComment' | 'fbDone'
>;

interface ExamContextValue {
  examState: ExamSlice;
  dispatch: React.Dispatch<Action>;
}

const ExamContext = createContext<ExamContextValue | null>(null);

export function ExamProvider({ children }: { children: ReactNode }) {
  const { state, dispatch } = useAuth();
  const examState: ExamSlice = {
    activeExam: state.activeExam,
    examPhase: state.examPhase,
    mcqAnswers: state.mcqAnswers,
    reviews: state.reviews,
    mcqCur: state.mcqCur,
    codeState: state.codeState,
    sqlAnswers: state.sqlAnswers,
    sqlSubmitted: state.sqlSubmitted,
    sqlResults: state.sqlResults,
    webCode: state.webCode,
    webTab: state.webTab,
    cIdx: state.cIdx,
    sIdx: state.sIdx,
    wIdx: state.wIdx,
    codeLang: state.codeLang,
    codeTestResults: state.codeTestResults,
    timeLeft: state.timeLeft,
    tabCount: state.tabCount,
    submitReason: state.submitReason,
    faceViolations: state.faceViolations,
    pendingStripMsg: state.pendingStripMsg,
    certData: state.certData,
    fbRatings: state.fbRatings,
    fbChecks: state.fbChecks,
    fbComment: state.fbComment,
    fbDone: state.fbDone,
  };
  return (
    <ExamContext.Provider value={{ examState, dispatch }}>
      {children}
    </ExamContext.Provider>
  );
}

export const useExam = (): ExamContextValue => {
  const ctx = useContext(ExamContext);
  if (!ctx) throw new Error('useExam must be used within ExamProvider');
  return ctx;
};
