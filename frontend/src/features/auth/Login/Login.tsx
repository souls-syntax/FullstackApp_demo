import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { LogoFull } from '../../../components/Logo/Logo';
import { login } from '../../../services/authService';
import { Button, Field, Input } from '../../../components/ui';

function AuthBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
      <span className="absolute rounded-full blur-[70px] mix-blend-multiply will-change-transform w-96 h-96 top-[6%] left-[4%] bg-[#9fcdf2] animate-mesh-1" />
      <span className="absolute rounded-full blur-[70px] mix-blend-multiply will-change-transform w-96 h-96 top-[46%] left-[58%] bg-[#a9ecdf] animate-mesh-2" />
      <span className="absolute rounded-full blur-[70px] mix-blend-multiply will-change-transform w-96 h-96 top-[58%] left-[12%] bg-[#d2c3fb] animate-mesh-3" />
    </div>
  );
}

export default function Login() {
  const { dispatch } = useAuth();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    if (!email.trim()) { setError('Enter your email address.'); return; }
    setBusy(true); setError('');
    const res = await login(email.trim(), pass);
    setBusy(false);
    if (!res.success) { setError(res.error); return; }
    dispatch({
      type: 'LOGIN',
      role: res.user.role,
      name: res.user.name,
      email: res.user.email,
      user: res.user
    });
  };

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') go(); };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[linear-gradient(160deg,#eaf3fb_0%,#dceaf6_55%,#e9f5f8_100%)] dark:bg-[linear-gradient(160deg,#0d121c_0%,#121a28_55%,#0f1c22_100%)] relative overflow-hidden p-6">
      <AuthBackground />
      <div className="bg-surface border border-line rounded-[22px] px-10 py-4 w-107 relative z-10 shadow-card-xl animate-card-glow">
        <LogoFull maxWidth={320} />
        <div className="font-display text-[22px] font-extrabold mb-1 text-center text-secondary">Welcome back</div>
        <div className="text-muted text-[13px] mb-5.5 text-center">
          Sign in to your account
        </div>
        <Field label="Email address">
          <Input type="email" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={handleKey}
            placeholder="Enter your email" />
        </Field>
        <Field label="Password">
          <Input type="password" value={pass} onChange={e => setPass(e.target.value)} onKeyDown={handleKey} placeholder="••••••••" />
        </Field>
        {error && (
          <div className="bg-[rgba(224,69,94,0.08)] border border-[rgba(224,69,94,0.22)] rounded-[10px] px-3 py-2 mb-3 text-[12.5px] text-danger">
            {error}
          </div>
        )}
        <Button variant="primary" fullWidth className="mt-1.5 py-2.5" disabled={busy} onClick={go}>{busy ? 'Signing in…' : 'Sign in'}</Button>

        <div className="h-px bg-line my-4" />
        <div className="text-center text-xs text-muted leading-[1.6]">
          Faculty and Student accounts are created by the Head Admin. Sign in using the credentials provided to you.
        </div>
      </div>
    </div>
  );
}
