import React from 'react';
import { useAuth } from '../../context/AuthContext';

const PAGE_TITLES: Record<string, string> = {
  dashboard: 'Dashboard', questions: 'Question Bank', exams: 'Exam Config',
  results: 'Results', students: 'Manage Students', faculty: 'Manage Faculty',
  examapprovals: 'Exam Approvals', certificates: 'Certificates',
  exam: 'Take Exam', myresults: 'My Results', profile: 'Profile',
  chpw: 'Change Password', analytics: 'Analytics',
};

export default function Navbar() {
  const { state, dispatch } = useAuth();
  const isDark = state.theme === 'dark';

  const toggleTheme = () => dispatch({ type: 'SET', payload: { theme: isDark ? 'light' : 'dark' } });

  return (
    <header className="bg-surface border-b border-line h-14 px-6 flex items-center justify-between shrink-0 shadow-card">
      <div className="font-display text-[17px] font-bold text-secondary">{PAGE_TITLES[state.page] || 'Portal'}</div>
      <div className="flex items-center gap-3">
        <button
          className="w-9 h-9 rounded-full border border-line-strong bg-surface-2 text-foreground cursor-pointer flex items-center justify-center text-[15px] transition-all duration-150 hover:bg-surface-3 hover:border-primary"
          onClick={toggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle light/dark theme"
        >
          <span className="leading-none">{isDark ? '🌙' : '☀️'}</span>
        </button>
        <div className="w-7.5 h-7.5 rounded-full bg-(image:--grad) flex items-center justify-center text-xs font-extrabold text-white font-display">{(state.userName || 'U')[0]}</div>
      </div>
    </header>
  );
}
