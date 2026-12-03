import React, { useState } from 'react';
import { DEFAULT_PASSWORD } from '../../../utils/helpers';
import { Button, Field, Input } from '../../../components/ui';
import type { User, ApiResult } from '../../../types';

/**
 * Account creation form used by the Head Admin (single-add flow; bulk-Excel
 * path lives in utils/bulkUsers.ts + UserManagement.tsx). No public sign-up —
 * Faculty and Student accounts are created exclusively by the Head Admin.
 */
export interface RegisterFormValues {
  name: string;
  email: string;
  role: string;
  roll?: string;
  branch?: string;
  dept?: string;
  subject?: string;
}

export interface RegisterProps {
  role?: 'student' | 'faculty';
  existingUsers?: User[];
  onCreate?: (user: RegisterFormValues) => Promise<ApiResult<Record<string, unknown>>> | Promise<void>;
  onCancel?: () => void;
}

export default function Register({ role = 'student', existingUsers = [], onCreate, onCancel }: RegisterProps) {
  const isStudent = role === 'student';
  const [form, setForm] = useState({ name: '', email: '', roll: '', branch: '', dept: '', subject: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.name.trim() || !form.email.trim()) { setError('Name and email are required.'); return; }
    const email = form.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Enter a valid email address.'); return; }
    if (existingUsers.some(u => u.email.toLowerCase() === email)) { setError('That email is already registered.'); return; }

    const user: RegisterFormValues = {
      name: form.name.trim(), email, role,
      ...(isStudent ? { roll: form.roll.trim(), branch: form.branch.trim() } : { dept: form.dept.trim(), subject: form.subject.trim() }),
    };
    setError(''); setSaving(true);
    const res = await onCreate?.(user);
    setSaving(false);
    if (res && 'success' in res && !res.success) setError(res.error || 'Could not create this account.');
  };

  return (
    <div>
      <Field label="Full name"><Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Jane Doe" /></Field>
      <Field label="Email (will be their username)"><Input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder={isStudent ? 'student@college.edu' : 'faculty@college.edu'} /></Field>
      {isStudent ? (
        <div className="grid grid-cols-2 gap-2.75">
          <Field label="Roll No."><Input value={form.roll} onChange={e => set('roll', e.target.value)} placeholder="CS2024001" /></Field>
          <Field label="Branch"><Input value={form.branch} onChange={e => set('branch', e.target.value)} placeholder="CSE" /></Field>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.75">
          <Field label="Department"><Input value={form.dept} onChange={e => set('dept', e.target.value)} placeholder="Computer Science" /></Field>
          <Field label="Subject"><Input value={form.subject} onChange={e => set('subject', e.target.value)} placeholder="Data Structures" /></Field>
        </div>
      )}
      <div className="bg-surface-2 border border-line rounded-lg px-3.25 py-2.5 mb-3.25 text-xs text-muted">
        Default password will be <strong className="text-secondary">{DEFAULT_PASSWORD}</strong> — they can change it after their first sign-in. A credentials email is sent automatically.
      </div>
      {error && (
        <div className="bg-[rgba(224,69,94,0.08)] border border-[rgba(224,69,94,0.22)] rounded-[10px] px-3.25 py-2 mb-3.25 text-[12.5px] text-danger">
          {error}
        </div>
      )}
      <div className="flex gap-2">
        <Button variant="primary" fullWidth disabled={saving} onClick={submit}>{saving ? 'Creating…' : `+ Create ${isStudent ? 'Student' : 'Faculty'} Account`}</Button>
        {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
      </div>
    </div>
  );
}
