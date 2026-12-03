import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { logout as authLogout } from '../../services/authService';
import { checkAccess } from '../../utils/helpers';
import { LogoMark } from '../Logo/Logo';

const ROLE_LABEL: Record<string, string> = { superadmin: 'Head Admin', faculty: 'Faculty', student: 'Student' };
const PANEL_LABEL: Record<string, string> = { superadmin: 'Head Admin Panel', faculty: 'Faculty Panel', student: 'Student Portal' };

interface NavItem {
  id: string;
  ico: string;
  lbl: string;
  badge?: number | null;
  liveBadge?: boolean;
}

interface NavSection {
  sec: string;
  items: NavItem[];
}

export default function Sidebar() {
  const { state, dispatch } = useAuth();
  const { role, userName, page, exams, examHistory } = state;
  const isSuperAdmin = role === 'superadmin';
  const isFaculty = role === 'faculty';
  const liveCount = exams.filter(e => e.status === 'active' && checkAccess(e).ok).length;
  const pendingApprovals = exams.filter(e => e.status === 'pending_approval').length;
  const facultyDraftCount = exams.filter( e => e.status === "draft" || e.status === "rejected").length;

  const superAdminNav: NavSection[] = [
    { sec: 'Overview', items: [{ id: 'dashboard', ico: 'ti-dashboard', lbl: 'Dashboard' }, { id: 'examapprovals', ico: 'ti-clipboard-check', lbl: 'Exam Approvals', badge: pendingApprovals > 0 ? pendingApprovals : null }, { id: 'exammanagement', ico: 'ti-clipboard-list', lbl: 'Exam Management' }] },
    { sec: 'People', items: [{ id: 'faculty', ico: 'ti-user-star', lbl: 'Manage Faculty' }, { id: 'students', ico: 'ti-users', lbl: 'Manage Students' }] },
    { sec: 'Content', items: [{ id: 'questions', ico: 'ti-question-mark', lbl: 'Question Bank' }, { id: 'results', ico: 'ti-chart-bar', lbl: 'Results' }, { id: 'analytics', ico: 'ti-chart-line', lbl: 'Analytics' }, { id: 'certificates', ico: 'ti-certificate', lbl: 'Certificates' }] },
    { sec: 'Monitoring', items: [{ id: 'livemonitor', ico: 'ti-eye', lbl: 'Live Monitor', liveBadge: liveCount > 0 }] },
    { sec: 'Account', items: [{ id: 'profile', ico: 'ti-user', lbl: 'My Profile' }] },
  ];
  const facultyNav: NavSection[] = [
    { sec: 'Overview', items: [{ id: 'dashboard', ico: 'ti-dashboard', lbl: 'Dashboard' }] },
    { sec: 'Content', items: [{ id: 'questions', ico: 'ti-question-mark', lbl: 'Question Bank' }, { id: 'exams', ico: 'ti-clipboard-list', lbl: 'Exam Config' }, { id: 'peerapprovals', ico: 'ti-clipboard-check', lbl: 'Exam Approval Center', badge: facultyDraftCount || null }] },
    { sec: 'Monitoring', items: [{ id: 'livemonitor', ico: 'ti-eye', lbl: 'Live Monitor', liveBadge: liveCount > 0 }] },
    { sec: 'Academic', items: [{ id: 'students', ico: 'ti-users', lbl: 'Students' }, { id: 'results', ico: 'ti-chart-bar', lbl: 'Results' }, { id: 'analytics', ico: 'ti-chart-line', lbl: 'Analytics' }] },
    { sec: 'Account', items: [{ id: 'profile', ico: 'ti-user', lbl: 'My Profile' }] },
  ];
  const studentNav: NavSection[] = [
    { sec: 'Overview', items: [{ id: 'dashboard', ico: 'ti-dashboard', lbl: 'Dashboard' }, { id: 'profile', ico: 'ti-user', lbl: 'Profile' }] },
    { sec: 'Exam', items: [
        { id: 'exam', ico: 'ti-pencil', lbl: 'Take Exam', liveBadge: liveCount > 0 },
        { id: 'myresults', ico: 'ti-chart-bar', lbl: 'My Results', badge: examHistory.length > 0 ? examHistory.length : null },
        { id: 'examanalysis', ico: 'ti-chart-line', lbl: 'My Analysis', badge: null },
        { id: 'mycertificates', ico: 'ti-certificate', lbl: 'My Certificates', badge: examHistory.filter(h => h.certificateIssued).length > 0 ? examHistory.filter(h => h.certificateIssued).length : null },
      ]}, { sec: 'Account', items: [{ id: 'chpw', ico: 'ti-lock', lbl: 'Change Password' }] },
  ];
  const nav = isSuperAdmin ? superAdminNav : isFaculty ? facultyNav : studentNav;

  return (
    <nav className="w-60 bg-surface border-r border-line flex flex-col shrink-0 shadow-card">
      <div className="px-4 py-4.5 border-b border-line flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-[11px] bg-(image:--grad-teal) flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(43,127,184,.28)]">
          <LogoMark size={22} />
        </div>
        <div>
          <div className="font-display text-base font-extrabold text-secondary tracking-[-.3px]">Test<span className="text-primary">Nexus</span></div>
          <div className="text-[10px] text-primary font-bold tracking-[.8px] uppercase">{PANEL_LABEL[role] || 'Portal'}</div>
        </div>
      </div>
      <div className="flex-1 px-2.5 py-3 overflow-y-auto">
        {nav.map(s => (
          <div key={s.sec}>
            <div className="text-[10px] text-faint font-bold tracking-[1px] uppercase px-2.5 pt-2.25 pb-1">{s.sec}</div>
            {s.items.map(item => (
              <div
                key={item.id}
                className={['flex items-center gap-2.5 p-2.5 rounded-[10px] cursor-pointer text-muted text-[13px] font-semibold transition-all duration-150 relative mb-0.5 select-none',
                  page === item.id ? 'bg-[rgba(43,127,184,.1)] text-primary' : 'hover:bg-surface-2 hover:text-secondary'].join(' ')}
                onClick={() => dispatch({ type: 'GOTO_PAGE', page: item.id })}
              >
                {page === item.id && <span className="absolute left-0 top-[22%] h-[56%] w-1 bg-primary rounded-r-[3px]" aria-hidden="true" />}
                <i className={`ti ${item.ico} text-[15px]`} aria-hidden="true" />
                <span>{item.lbl}</span>
                {item.liveBadge && (
                  <span className="ml-auto inline-flex items-center gap-1 bg-[rgba(224,69,94,.14)] text-danger text-[9px] font-extrabold tracking-[.5px] px-2 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-danger animate-blink" />LIVE
                  </span>
                )}
                {item.badge && <span className="ml-auto bg-accent text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full">{item.badge}</span>}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="px-2.5 py-3 border-t border-line">
        <div
          className="flex items-center gap-2.5 px-2.5 py-2 bg-surface-2 rounded-[10px] cursor-pointer transition-colors duration-150 hover:bg-surface-3"
          onClick={async () => {
            await authLogout();
            dispatch({ type: 'LOGOUT' });
          }}
        >
          <div className="w-7.5 h-7.5 rounded-full bg-(image:--grad) flex items-center justify-center text-xs font-extrabold text-white font-display shrink-0">{(userName || 'U')[0]}</div>
          <div>
            <div className="text-[12.5px] font-semibold text-foreground">{userName}</div>
            <div className="text-[10.5px] text-muted">{ROLE_LABEL[role] || 'Student'}</div>
          </div>
          <i className="ti ti-logout ml-auto text-faint text-sm" aria-hidden="true" />
        </div>
      </div>
    </nav>
  );
}
