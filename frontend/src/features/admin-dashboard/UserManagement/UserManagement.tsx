import React, { useRef, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import Modal from '../../../components/Modal/Modal';
import Register, { type RegisterFormValues } from '../../auth/Register/Register';
import { downloadUserTemplate, parseUserWorkbook, type ParsedUsersResult, type ParsedUserRow } from '../../../utils/bulkUsers';
import { createUser, bulkCreateUsers, updateUser, deleteUser, setEditPermission, setUserStatus, fetchStudents, fetchFaculty } from '../../../services/userService';
import type { User, ApiResult } from '../../../types';

interface UserManagementProps {
  role: 'student' | 'faculty';
}

/**
 * Head Admin → Manage Faculty / Manage Students. Registration happens here (or via bulk Excel) — no public sign-up elsewhere in the app. Credentials
 * emails are sent server-side on account creation.
 */
export default function UserManagement({ role }: UserManagementProps) {
  const { state, dispatch } = useAuth();
  const { users, deleteUserId, addUserModal, bulkUserRole, bulkUserResult } = state;
  const [search, setSearch] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', roll: '', branch: '', dept: '', subject: '' });
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [permBusy, setPermBusy] = useState(false);
  const [statusBusyId, setStatusBusyId] = useState<number | null>(null);

  const isStudent = role === 'student';
  const allOfRole = users.filter(u => u.role === role);
  const list = allOfRole.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()),
  );
  const enabledCount = allOfRole.filter(u => u.canEditProfile).length;

  const replaceUser = (updated: User) => dispatch({ type: 'SET', payload: { users: users.map(u => u.id === updated.id ? updated : u) } });

  const createOne = async (user: RegisterFormValues) => {
    const res = await createUser(user);
    if (!res.success) return res;
    dispatch({ type: 'SET', payload: { users: [...users, res.user], addUserModal: null } });
    return res;
  };

  const startEdit = (u: User) => {
    setEditError('');
    setEditingUser(u);
    setEditForm({ name: u.name, email: u.email, roll: u.roll || '', branch: u.branch || '', dept: u.dept || '', subject: u.subject || '' });
  };

  const saveEdit = async () => {
    if (!editingUser) return;
    const name = editForm.name.trim();
    const email = editForm.email.trim().toLowerCase();
    if (!name || !email) { setEditError('Name and email are required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEditError('Enter a valid email address.'); return; }
    if (users.some(u => u.id !== editingUser.id && u.email.toLowerCase() === email)) { setEditError('That email is already used by another account.'); return; }
    setEditSaving(true); setEditError('');
    const res = await updateUser(editingUser.id, {
      name, email, ...(isStudent ? { roll: editForm.roll.trim(), branch: editForm.branch.trim() } : { dept: editForm.dept.trim(), subject: editForm.subject.trim() }),
    });
    setEditSaving(false);
    if (!res.success) { setEditError(res.error || 'Could not save changes.'); return; }
    replaceUser(res.user);
    setEditingUser(null);
  };

  const toggleSelect = (id: number) => setSelectedIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);
  const allVisibleSelected = list.length > 0 && list.every(u => selectedIds.includes(u.id));
  const toggleSelectAllVisible = () => setSelectedIds(allVisibleSelected ? selectedIds.filter(id => !list.some(u => u.id === id)) : [...new Set([...selectedIds, ...list.map(u => u.id)])]);

  const setPermission = async (ids: number[] | null, canEdit: boolean) => {
    const targetIds = ids || allOfRole.map(u => u.id);
    setPermBusy(true);
    const results = await Promise.all(targetIds.map(id => setEditPermission(id, canEdit)));
    setPermBusy(false);
    const failed = results.filter(r => !r.success).length;
    if (failed > 0) alert(`${failed} update(s) failed — please retry.`);
    const updatedById = new Map(results.filter((r): r is { success: true; user: User } => r.success).map(r => [r.user.id, r.user]));
    dispatch({ type: 'SET', payload: { users: users.map(u => updatedById.get(u.id) || u) } });
  };
  const setPermissionForOne = (id: number, canEdit: boolean) => setPermission([id], canEdit);
  const setPermissionForSelected = (canEdit: boolean) => { setPermission(selectedIds, canEdit); setSelectedIds([]); };
  const setPermissionForAll = (canEdit: boolean) => setPermission(null, canEdit);

  // Deactivates/reactivates an account — blocks sign-in without deleting any records.
  const toggleStatus = async (u: User) => {
    setStatusBusyId(u.id);
    const res = await setUserStatus(u.id, u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
    setStatusBusyId(null);
    if (!res.success) { alert(res.error || 'Could not update account status.'); return; }
    replaceUser(res.user);
  };

  const confirmDelete = async () => {
    if (deleteUserId === null) return;
    setDeleting(true); setDeleteError('');
    const res = await deleteUser(deleteUserId);
    setDeleting(false);
    if (!res.success) { setDeleteError(res.error || 'Could not delete this account.'); return; }
    dispatch({ type: 'SET', payload: { users: users.filter(u => u.id !== deleteUserId), deleteUserId: null } });
  };

  return (
    <div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-display text-[15px] font-bold text-secondary">{isStudent ? 'Manage Students' : 'Manage Faculty'}</div>
            <div className="text-[11.5px] text-muted mt-0.5">{list.length} registered · {enabledCount} can edit their own profile · {allOfRole.length - enabledCount} locked</div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { bulkUserRole: role } })}>
              <i className="ti ti-table-import" aria-hidden="true" /> Bulk Upload (Excel)
            </button>
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { addUserModal: role } })}>+ Add {isStudent ? 'Student' : 'Faculty'}</button>
          </div>
        </div>

        <div className="bg-surface-2 border border-line rounded-[10px] px-3.25 py-2.5 mb-3.5 flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs text-muted">
            🔓 Editing permission decides whether a {isStudent ? 'student' : 'faculty member'} can edit their own profile details. Locked by default.
          </div>
          <div className="flex gap-1.5">
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={permBusy} onClick={() => setPermissionForAll(true)}>🔓 Enable for All</button>
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={permBusy} onClick={() => setPermissionForAll(false)}>🔒 Lock All</button>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="bg-[rgba(43,127,184,0.08)] border border-[rgba(43,127,184,0.25)] rounded-[10px] px-3.25 py-2 mb-3.5 flex items-center justify-between flex-wrap gap-2">
            <div className="text-[12.5px] font-semibold text-secondary">{selectedIds.length} selected</div>
            <div className="flex gap-1.5">
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={permBusy} onClick={() => setPermissionForSelected(true)}>🔓 Enable for Selected</button>
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={permBusy} onClick={() => setPermissionForSelected(false)}>🔒 Lock Selected</button>
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => setSelectedIds([])}>Clear</button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 bg-surface-2 border border-line-strong rounded-[10px] px-3 py-2 min-w-50 transition-all focus-within:border-primary focus-within:bg-surface mb-3.5">
          <i className="ti ti-search text-faint text-sm" aria-hidden="true" />
          <input className="bg-transparent border-none outline-none text-foreground text-[13px] flex-1 font-sans placeholder:text-faint" placeholder="Search by name or email…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {list.length === 0 ? (
          <div className="text-center p-7.5 text-[13px] text-muted">
            No {isStudent ? 'students' : 'faculty'} registered yet. Use "+ Add" or "Bulk Upload" above.
          </div>
        ) : (
          <div className="overflow-x-auto border border-line rounded-[10px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-surface-2">
                  <th className="w-7 px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">
                    <input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectAllVisible} className="w-auto" />
                  </th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Name</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Email (Username)</th>
                  {isStudent ?
                    <>
                      <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Roll No.</th>
                      <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Branch</th>
                    </> : <>
                      <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Department</th>
                      <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Subject</th>
                    </>
                  }
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Password</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Edit Permission</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Actions</th>
                  </tr>
                </thead>
              <tbody>{list.map(u => (
                <tr key={u.id} className="hover:bg-[rgba(43,127,184,.03)]">
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground"><input type="checkbox" checked={selectedIds.includes(u.id)} onChange={() => toggleSelect(u.id)} className="w-auto" /></td>
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground font-semibold">{u.name} {u.status !== 'ACTIVE' && <Badge cls="b-red">Inactive</Badge>}</td>
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground font-mono text-xs">{u.email}</td>
                  {isStudent ? <><td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{u.roll || '—'}</td><td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{u.branch ? <Badge cls="b-purple">{u.branch}</Badge> : '—'}</td></>
                    : <><td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{u.dept || '—'}</td><td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{u.subject || '—'}</td></>}
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{u.mustChangePassword ? <Badge cls="b-yellow">Default — not changed</Badge> : <Badge cls="b-green">Changed</Badge>}</td>
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">
                    <button
                      className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed ${u.canEditProfile ? 'bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]' : 'bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)]'}`}
                      disabled={permBusy}
                      title={u.canEditProfile ? 'Click to lock this account\u2019s profile editing' : 'Click to allow this person to edit their own profile'}
                      onClick={() => setPermissionForOne(u.id, !u.canEditProfile)}
                    >
                      {u.canEditProfile ? '🔓 Enabled' : '🔒 Locked'}
                    </button>
                  </td>
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground"><div className="flex gap-1 flex-wrap">
                    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => startEdit(u)}>✏️ Edit</button>
                    <button
                      className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed ${u.status === 'ACTIVE' ? 'bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)]' : 'bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]'}`}
                      disabled={statusBusyId === u.id}
                      title={u.status === 'ACTIVE' ? 'Deactivate — blocks sign-in without deleting any records' : 'Reactivate this account'}
                      onClick={() => toggleStatus(u)}
                    >
                      {statusBusyId === u.id ? '…' : u.status === 'ACTIVE' ? '⏸ Deactivate' : '▶ Activate'}
                    </button>
                    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => { setDeleteError(''); dispatch({ type: 'SET', payload: { deleteUserId: u.id } }); }}>🗑 Delete</button>
                  </div></td>
                </tr>
              ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {addUserModal === role && (
        <Modal title={isStudent ? '+ Add Student' : '+ Add Faculty'} onClose={() => dispatch({ type: 'SET', payload: { addUserModal: null } })} width={480}>
          <Register role={role} existingUsers={users} onCreate={createOne} onCancel={() => dispatch({ type: 'SET', payload: { addUserModal: null } })} />
        </Modal>
      )}

      {bulkUserRole === role && (
        <BulkUserModal
          role={role}
          users={users}
          result={bulkUserResult as ParsedUsersResult | null}
          onResult={r => dispatch({ type: 'SET', payload: { bulkUserResult: r } })}
          onApply={async (newUsers: ParsedUserRow[]) => {
            const res = await bulkCreateUsers(newUsers);
            if (!res.success) return res;
            // Re-fetch so new accounts come back with their real backend IDs.
            const [students, faculty] = await Promise.all([fetchStudents(), fetchFaculty()]);
            dispatch({ type: 'SET', payload: { users: [...students, ...faculty] } });
            return res;
          }}
          onClose={() => dispatch({ type: 'SET', payload: { bulkUserRole: null, bulkUserResult: null } })}
        />
      )}

      {editingUser && (
        <Modal title={isStudent ? '✏️ Edit Student Details' : '✏️ Edit Faculty Details'} onClose={() => setEditingUser(null)} width={480}>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Full name</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
          <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Email (username)</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" type="email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
          {isStudent ? (
            <div className="grid grid-cols-2 gap-2.75">
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Roll No.</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={editForm.roll} onChange={e => setEditForm({ ...editForm, roll: e.target.value })} /></div>
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Branch</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={editForm.branch} onChange={e => setEditForm({ ...editForm, branch: e.target.value })} /></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.75">
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Department</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={editForm.dept} onChange={e => setEditForm({ ...editForm, dept: e.target.value })} /></div>
              <div className="mb-3.5"><label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Subject</label><input className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" value={editForm.subject} onChange={e => setEditForm({ ...editForm, subject: e.target.value })} /></div>
            </div>
          )}
          {editError && (
            <div className="bg-[rgba(224,69,94,0.08)] border border-[rgba(224,69,94,0.22)] rounded-[10px] px-3.25 py-2 mb-3.25 text-[12.5px] text-danger">
              {editError}
            </div>
          )}
          <div className="flex gap-2">
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={editSaving} onClick={saveEdit}>{editSaving ? 'Saving…' : '💾 Save Changes'}</button>
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => setEditingUser(null)}>Cancel</button>
          </div>
        </Modal>
      )}

      {deleteUserId && (
        <div className="fixed inset-0 bg-[rgba(22,58,94,.32)] backdrop-blur-[5px] z-500 flex items-center justify-center p-4.5"><div className="bg-surface border border-line-strong rounded-[18px] p-7 max-h-[88vh] overflow-y-auto shadow-card-xl w-96 text-center">
          <div className="text-[44px] mb-3">⚠️</div>
          <div className="font-display text-[17px] font-bold text-danger mb-2">Delete this account?</div>
          <div className="text-[13px] text-muted mb-5">This cannot be undone — they will no longer be able to sign in.</div>
          {deleteError && (
            <div className="bg-[rgba(224,69,94,0.08)] border border-[rgba(224,69,94,0.22)] rounded-[10px] px-3.25 py-2 mb-4 text-[12.5px] text-danger text-left">
              {deleteError}
            </div>
          )}
          <div className="flex gap-2 justify-center">
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={deleting} onClick={confirmDelete}>{deleting ? 'Deleting…' : 'Yes, Delete'}</button>
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => dispatch({ type: 'SET', payload: { deleteUserId: null } })}>Cancel</button>
          </div>
        </div></div>
      )}
    </div>
  );
}

interface BulkUserModalProps {
  role: 'student' | 'faculty';
  users: User[];
  result: ParsedUsersResult | null;
  onResult: (r: ParsedUsersResult | null) => void;
  onApply: (newUsers: ParsedUserRow[]) => Promise<ApiResult<Record<string, unknown>>>;
  onClose: () => void;
}

function BulkUserModal({ role, users, result, onResult, onApply, onClose }: BulkUserModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const isStudent = role === 'student';

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(''); onResult(null); setBusy(true); setFileName(file.name);
    try {
      const res = await parseUserWorkbook(file, role, users);
      onResult(res);
    } catch {
      setError('Could not read that file. Make sure it is the .xlsx template downloaded from here.');
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    if (!result?.users?.length) return;
    setBusy(true); setError('');
    const res = await onApply(result.users);
    setBusy(false);
    if (res && !res.success) { setError(res.error || 'Could not create these accounts.'); return; }
    onClose();
  };

  return (
    <Modal title={`Bulk ${isStudent ? 'Student' : 'Faculty'} Registration`} onClose={onClose} width={540}>
      <div className="text-[12.5px] text-muted mb-4 leading-[1.6]">
        Download the sheet, add new {isStudent ? 'students' : 'faculty'} on fresh rows (Name + Email — the email becomes
        their login username), then upload it back. Every new account is created with the default password and an
        automatic credentials email — existing accounts are kept and never duplicated.
      </div>

      <div className="font-bold text-xs mb-2 text-secondary">1. Download the sheet</div>
      <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary w-full justify-center mb-4.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => downloadUserTemplate(role, users)}>
        <i className="ti ti-download" aria-hidden="true" /> Download Excel template
      </button>

      <div className="font-bold text-xs mb-2 text-secondary">2. Upload the filled sheet</div>
      <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => handleFile(e.target.files?.[0])} />
      <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busy} onClick={() => fileRef.current?.click()}>
        <i className="ti ti-upload" aria-hidden="true" /> {busy ? 'Reading…' : fileName ? 'Choose a different file' : 'Choose Excel file'}
      </button>
      {fileName && <div className="text-[11.5px] text-muted mt-1.75 text-center">{fileName}</div>}

      {error && (
        <div className="bg-[rgba(224,69,94,0.08)] border border-[rgba(224,69,94,0.22)] rounded-[10px] px-3.25 py-2.5 mt-3.5 text-[12.5px] text-danger">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-4">
          <div className="flex gap-2 mb-2.5 flex-wrap">
            <Badge cls="b-green">{result.added} new account{result.added !== 1 ? 's' : ''}</Badge>
            {result.skipped > 0 && <Badge cls="b-blue">{result.skipped} existing skipped</Badge>}
            {result.errors.length > 0 && <Badge cls="b-red">{result.errors.length} issue{result.errors.length !== 1 ? 's' : ''}</Badge>}
          </div>
          {result.errors.length > 0 && (
            <div className="bg-surface-2 border border-line rounded-[10px] px-3.25 py-2.5 mb-3 text-xs text-muted max-h-28 overflow-y-auto">
              {result.errors.map((er, i) => <div key={i} className="py-0.5">• {er}</div>)}
            </div>
          )}
          {result.added > 0 ? (
            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 w-full justify-center px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busy} onClick={apply}>
              {busy ? 'Creating…' : `Create ${result.added} account${result.added !== 1 ? 's' : ''} & email credentials`}
            </button>
          ) : (
            <div className="text-[12.5px] text-muted text-center py-1.5">
              No new accounts found. Add rows with a new email and upload again.
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
