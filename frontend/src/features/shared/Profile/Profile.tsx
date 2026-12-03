import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import { changePassword, updateMyProfile } from '../../../services/authService';
import type { User } from '../../../types';

const ROLE_LABEL: Record<string, string> = { superadmin: 'Head Admin', faculty: 'Faculty', student: 'Student' };

/** Unified Profile page — renders Head Admin / Faculty / Student variant based on role */
export default function Profile() {
  const { state } = useAuth();
  if (state.role === 'superadmin' || state.role === 'faculty') return <StaffProfile />;
  return <StudentProfile />;
}

function getHeadAdminEmail(users: User[]): string {
  return users.find(u => u.role === 'superadmin')?.email || 'headadmin@testnexus.com';
}

function LockedNotice({ users }: { users: User[] }) {
  const adminEmail = getHeadAdminEmail(users);
  return (
    <div className="bg-surface-2 border border-line rounded-[10px] px-3.5 py-2.75 mb-3.5 text-[12.5px] text-muted leading-[1.6]">
      🔒 Your profile details are managed by the Head Admin and can't be edited here.
      To request any changes, please email{' '}
      <a href={`mailto:${adminEmail}`} className="text-primary font-semibold">{adminEmail}</a>.
    </div>
  );
}

function StaffProfile() {
  const { state, dispatch } = useAuth();
  const { adminInfo, editAdmin, adminPwOk, userName, role, userEmail, users, currentUser } = state;
  const roleLabel = ROLE_LABEL[role] || 'Faculty';
  const p: Partial<User> = adminInfo || { name: userName, email: userEmail, phone: '', institute: 'TestNexus Institute' };
  const [form, setForm] = useState<Partial<User>>({ ...p });
  const [pw, setPw] = useState({ cur: '', nw: '', cf: '' });
  const [pwErr, setPwErr] = useState('');

  // Head Admin can always edit their own profile; Faculty only if the Head
  // Admin has granted them editing permission (see Manage Faculty).
  const canEdit = role === 'superadmin' || !!currentUser?.canEditProfile;

  const savePw = async () => {
    setPwErr('');
    if (!pw.cur) { setPwErr('Enter your current password.'); return; }
    if (pw.nw.length < 6) { setPwErr('New password must be at least 6 characters.'); return; }
    if (pw.nw !== pw.cf) { setPwErr('Passwords do not match.'); return; }
    const res = await changePassword(pw.cur, pw.nw);
    if (!res.success) { setPwErr(res.error); return; }
    dispatch({ type: 'SET', payload: { currentUser: currentUser ? { ...currentUser, mustChangePassword: false } : null, adminPwOk: true } });
    setPw({ cur: '', nw: '', cf: '' });
    setTimeout(() => dispatch({ type: 'SET', payload: { adminPwOk: false } }), 3000);
  };

  const [infoErr, setInfoErr] = useState('');
  const [infoSaving, setInfoSaving] = useState(false);

  const saveInfo = async () => {
    setInfoErr(''); setInfoSaving(true);
    const res = await updateMyProfile(
      role === 'superadmin' ? { name: form.name, phone: form.phone, institute: form.institute } : { name: form.name, dept: form.dept, subject: form.subject },
    );
    setInfoSaving(false);
    if (!res.success) { setInfoErr(res.error); return; }
    dispatch({ type: 'SET', payload: { adminInfo: res.user, editAdmin: false, userName: res.user.name, currentUser: currentUser ? { ...currentUser, ...res.user } : res.user } });
  };

  return (
    <div>
    <div className="bg-surface border border-line rounded-2xl p-6 flex items-center gap-4.5 mb-3.5 relative overflow-hidden shadow-card">
      <div className="w-16 h-16 rounded-full bg-(image:--grad) flex items-center justify-center text-[23px] font-extrabold text-white font-display shrink-0">{(userName || 'A')[0]}</div>
      <div className="flex-1">
          <div className="font-display text-lg font-extrabold text-foreground">{p.name}</div>
        <div className="text-[13px] text-muted mt-1">{p.email} · {roleLabel}</div>
        <div className="flex gap-1.75 mt-2"><Badge cls="b-purple">{roleLabel}</Badge>{p.institute && <Badge cls="b-blue">{p.institute}</Badge>}</div>
      </div>
      {canEdit ? (
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary" onClick={() => dispatch({ type: 'SET', payload: { editAdmin: !editAdmin } })}>{editAdmin ? '✕ Cancel' : '✏️ Edit'}</button>
      ) : null}
    </div>
      {!canEdit && <LockedNotice users={users} />}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="font-display text-[15px] font-bold text-secondary mb-3.25">{roleLabel} Information</div>
          {editAdmin && canEdit ? (<>
            <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Full Name</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Email</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={form.email || ''} disabled /></div>
            {role === 'superadmin' ? (<>
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Phone</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Institute</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={form.institute || ''} onChange={e => setForm({ ...form, institute: e.target.value })} /></div>
            </>) : (
              <div className="grid grid-cols-2 gap-2.75">
                <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Department</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={form.dept || ''} onChange={e => setForm({ ...form, dept: e.target.value })} /></div>
                <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Subject</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={form.subject || ''} onChange={e => setForm({ ...form, subject: e.target.value })} /></div>
              </div>
            )}
            {infoErr && <div className="bg-[rgba(224,69,94,0.08)] border border-[rgba(224,69,94,0.22)] rounded-lg px-3 py-1.75 mb-2.5 text-[12.5px] text-danger">{infoErr}</div>}
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" disabled={infoSaving} onClick={saveInfo}>{infoSaving ? 'Saving…' : '💾 Save'}</button>
          </>) : ([['Name', p.name], ['Email (Username)', p.email], ...(role === 'superadmin' ? [['Phone', p.phone || '—'], ['Institute', p.institute || '—']] : [['Department', currentUser?.dept || '—'], ['Subject', currentUser?.subject || '—']]), ['Role', roleLabel]] as Array<[string, string | undefined]>).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between py-2 border-b border-line">
              <span className="text-xs text-muted">{k}</span>
              <span className="text-[13px] font-semibold text-foreground">{v}</span></div>
          ))}
        </div>
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="font-display text-[15px] font-bold text-secondary mb-3.25">🔐 Change Password</div>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Current Password</label><input type="password" className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={pw.cur} onChange={e => setPw({ ...pw, cur: e.target.value })} placeholder="••••••••" /></div>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">New Password</label><input type="password" className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={pw.nw} onChange={e => setPw({ ...pw, nw: e.target.value })} placeholder="••••••••" /></div>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Confirm Password</label><input type="password" className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={pw.cf} onChange={e => setPw({ ...pw, cf: e.target.value })} placeholder="••••••••" /></div>
          {adminPwOk && <div className="bg-[rgba(16,217,160,0.1)] border border-[rgba(16,217,160,0.25)] rounded-lg px-3 py-1.75 mb-2.5 text-[12.5px] text-accent">✅ Password updated!</div>}
          {pwErr && <div className="bg-[rgba(224,69,94,0.08)] border border-[rgba(224,69,94,0.22)] rounded-lg px-3 py-1.75 mb-2.5 text-[12.5px] text-danger">{pwErr}</div>}
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" onClick={savePw}>Update Password</button>
        </div>
      </div>
    </div>
  );
}

function StudentProfile() {
  const { state, dispatch } = useAuth();
  const { userName, userEmail, currentUser, examHistory, users } = state;
  const roll = currentUser?.roll || '—', branch = currentUser?.branch || '—';
  const avgScore = examHistory.length > 0 ? Math.round(examHistory.reduce((s, r) => s + r.pct, 0) / examHistory.length) : null;
  const passCount = examHistory.filter(r => r.pass).length;

  const canEdit = !!currentUser?.canEditProfile;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: userName, roll: currentUser?.roll || '', branch: currentUser?.branch || '' });

  const [saveErr, setSaveErr] = useState('');
  const [saving, setSaving] = useState(false);

  const startEdit = () => { setForm({ name: userName, roll: currentUser?.roll || '', branch: currentUser?.branch || '' }); setEditing(true); setSaveErr(''); };
  const save = async () => {
    setSaveErr(''); setSaving(true);
    const res = await updateMyProfile({ name: form.name.trim() || userName, roll: form.roll.trim(), branch: form.branch.trim() });
    setSaving(false);
    if (!res.success) { setSaveErr(res.error); return; }
    dispatch({ type: 'SET', payload: { userName: res.user.name, currentUser: currentUser ? { ...currentUser, ...res.user } : res.user } });
    setEditing(false);
  };

  return (
    <div>
    <div className="bg-surface border border-line rounded-2xl p-6 flex items-center gap-4.5 mb-3.5 relative overflow-hidden shadow-card">
      <div className="w-16 h-16 rounded-full bg-(image:--grad) flex items-center justify-center text-[23px] font-extrabold text-white font-display shrink-0">{(userName || 'S')[0]}</div>
      <div className="flex-1">
        <div className="font-display text-lg font-extrabold text-foreground">{userName}</div>
        <div className="text-[13px] text-muted mt-1">{userEmail} · {roll}</div>
        <div className="flex gap-1.75 mt-2"><Badge cls="b-blue">{branch}</Badge><Badge cls="b-purple">Student</Badge></div>
      </div>
      {canEdit ? (
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary" onClick={() => editing ? setEditing(false) : startEdit()}>{editing ? '✕ Cancel' : '✏️ Edit'}</button>
      ) : null}
    </div>
      {!canEdit && <LockedNotice users={users} />}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card"><div className="font-display text-[15px] font-bold text-secondary mb-3.25">Personal Info</div>
          {editing && canEdit ? (<>
            <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Full Name</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Email</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={userEmail} disabled /></div>
            <div className="grid grid-cols-2 gap-2.75">
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Roll No.</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={form.roll} onChange={e => setForm({ ...form, roll: e.target.value })} /></div>
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Branch</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} /></div>
            </div>
            {saveErr && <div className="bg-[rgba(224,69,94,0.08)] border border-[rgba(224,69,94,0.22)] rounded-lg px-3 py-1.75 mb-2.5 text-[12.5px] text-danger">{saveErr}</div>}
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" disabled={saving} onClick={save}>{saving ? 'Saving…' : '💾 Save'}</button>
          </>) : ([['Name', userName], ['Email (Username)', userEmail], ['Roll', roll], ['Branch', branch]] as Array<[string, string]>).map(([k, v]) => (
            <div key={k} className="flex justify-between py-2 border-b border-line">
              <span className="text-xs text-muted">{k}</span>
              <span className="text-[13px] font-semibold text-foreground">{v}</span>
            </div>
          ))}
        </div>
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card"><div className="font-display text-[15px] font-bold text-secondary mb-3.25">Exam Stats</div>
          {([['Exams Taken', examHistory.length], ['Avg Score', avgScore !== null ? avgScore + '%' : '—'], ['Passed', passCount]] as Array<[string, string | number]>).map(([k, v]) => (
            <div key={k} className="flex justify-between py-1.75 border-b border-line"><span className="text-xs text-muted">{k}</span><span className="text-[13px] font-bold text-primary">{v}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}
