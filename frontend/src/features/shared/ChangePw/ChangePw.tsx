import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { changePassword } from '../../../services/authService';

export default function ChangePw() {
  const { state, dispatch } = useAuth();
  const [pw, setPw] = useState({ cur: '', nw: '', cf: '' });
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => {
    if (!pw.cur) { setErr('Enter your current password'); return; }
    if (pw.nw.length < 6) { setErr('New password must be at least 6 characters'); return; }
    if (pw.nw !== pw.cf) { setErr('Passwords do not match'); return; }
    const res = await changePassword(pw.cur, pw.nw);
    if (!res.success) { setErr(res.error); return; }
    dispatch({ type: 'SET', payload: { currentUser: state.currentUser ? { ...state.currentUser, mustChangePassword: false } : null } });
    setErr(''); setOk(true);
    setTimeout(() => { setOk(false); setPw({ cur: '', nw: '', cf: '' }); }, 3000);
  };

  return (
    <div className="max-w-120">
      {state.currentUser?.mustChangePassword && (
        <div className="bg-[rgba(224,144,42,0.08)] border border-[rgba(224,144,42,0.24)] rounded-lg px-3.25 py-2.5 mb-3.5 text-[12.5px] text-warning">
          ⚠️ You're still using the default password your Head Admin emailed you. Please set your own password below.
        </div>
      )}
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="font-display text-[15px] font-bold text-secondary mb-3.5">🔐 Change Password</div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Current Password</label><input type="password" className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={pw.cur} onChange={e => setPw({ ...pw, cur: e.target.value })} placeholder="••••••••" /></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">New Password</label><input type="password" className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={pw.nw} onChange={e => setPw({ ...pw, nw: e.target.value })} placeholder="••••••••" /></div>
        <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Confirm New Password</label><input type="password" className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={pw.cf} onChange={e => setPw({ ...pw, cf: e.target.value })} placeholder="••••••••" /></div>
        {ok && <div className="bg-[rgba(16,217,160,0.1)] border border-[rgba(16,217,160,0.25)] rounded-lg px-3.25 py-2 mb-3 text-[12.5px] text-accent">✅ Password updated successfully!</div>}
        {err && <div className="bg-[rgba(249,69,96,0.08)] border border-[rgba(249,69,96,0.2)] rounded-lg px-3.25 py-2 mb-3 text-[12.5px] text-danger">⚠️ {err}</div>}
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-4 py-2 text-[13px] rounded-[10px] text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" onClick={save}>Update Password</button>
      </div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card mt-3.5">
        <div className="font-display text-[15px] font-bold text-secondary mb-2.5">Password Requirements</div>
        {['At least 6 characters long', 'Use a mix of letters and numbers', 'Avoid common passwords', 'Do not share your password with anyone'].map(r => (
          <div key={r} className="flex items-center gap-1.75 py-1.5 text-sm text-muted">
            <span className="text-primary shrink-0">▸</span>{r}
          </div>
        ))}
      </div>
    </div>
  );
}
