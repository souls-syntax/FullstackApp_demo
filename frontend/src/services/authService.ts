/** Auth Service — real backend-backed login/logout/password-change.
 *
 * Roles:
 *  - superadmin: the Head Admin. One seeded account; full control of the platform (manage faculty + students, approve exams, issue certificates).
 *  - faculty:    formerly called "administrator" in this app. Creates question banks & exams (which need approval before students can attempt them — by the Head Admin, or by any peer faculty).
 *  - student:    takes exams.
 *
 * There is no public sign-up for any role. 
 * Faculty and Student accounts are created exclusively by the Head Admin (singly or via bulk Excel upload —
 * see utils/bulkUsers.js) and the credentials are emailed to them.
 */
import { apiGet, apiPost, apiPut, setToken, clearToken, getToken, setRefreshToken } from './apiClient';
import type { ApiResult, User } from '../types';
import { getErrorMessage } from '../utils/helpers';

const SESSION_KEY = 'testnexus_session_user';

interface StoredSession {
  role: string;
  name: string;
  email: string;
  user: User;
}

interface AuthResponse {
  userId: number; name: string; email: string; role: string;
  branch?: string; year?: string; roll?: string; dept?: string; subject?: string;
  institute?: string; phone?: string;
  mustChangePassword?: boolean; canEditProfile?: boolean;
  token?: string;
  refreshToken?: string;
}

/** True if a JWT is stored — used to attempt a session restore on page load. */
export const hasStoredSession = (): boolean => !!getToken();

export const getStoredSessionUser = (): StoredSession | null => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
};

const mapAuthResponse = (res: AuthResponse): User => ({
  id: res.userId, name: res.name, email: res.email, role: res.role as User['role'],
  status: 'ACTIVE', // login only succeeds for active accounts — deactivated accounts are rejected server-side
  branch: res.branch, year: res.year, roll: res.roll, dept: res.dept, subject: res.subject,
  institute: res.institute, phone: res.phone,
  mustChangePassword: !!res.mustChangePassword, canEditProfile: !!res.canEditProfile,
});

export const login = async (email: string, password: string): Promise<ApiResult<{ user: User }>> => {
  try {
    const res = await apiPost<AuthResponse>('/auth/login', { email, password });
    const user = mapAuthResponse(res);
    setToken(res.token as string);
    if (res.refreshToken) setRefreshToken(res.refreshToken);
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ role: user.role, name: user.name, email: user.email, user })); } catch { /* ignore */ }
    return { success: true, user };
  } catch (err) {
    return { success: false, error: getErrorMessage(err, 'Sign-in failed. Please try again.') };
  }
};

export const changePassword = async (currentPassword: string, newPassword: string): Promise<ApiResult> => {
  try {
    await apiPost('/users/change-password', { currentPassword, newPassword });
    // Reflect locally so the "must change password" nag clears without a full re-fetch.
    const stored = getStoredSessionUser();
    if (stored?.user) {
      stored.user.mustChangePassword = false;
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(stored)); } catch { /* ignore */ }
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: getErrorMessage(err, 'Could not change password.') };
  }
};

/**
 * Ends the session server-side (deletes the active user_sessions row and revokes the
 * refresh token — see AuthService.logout on the backend) before clearing local state.
 * Previously this only cleared the local token, so a stolen or leaked JWT would keep
 * working server-side until it naturally expired.
 */
export const logout = async (): Promise<void> => {
  try { await apiPost('/auth/logout'); } catch { /* still clear local state below even if this fails */ }
  clearToken();
  try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
};

/** Fetches the signed-in user's own full profile (GET /users/profile). */
export const getMyProfile = async (): Promise<User> => {
  const res = await apiGet<AuthResponse & { id: number }>('/users/profile');
  return mapAuthResponse({ ...res, userId: res.id, token: undefined });
};

/**
 * Self-service profile update (name/branch/year/roll for students, name/dept/subject
 * for faculty, name/phone/institute for the Head Admin) — gated server-side by
 * canEditProfile (Head Admin toggles this per faculty/student in Manage Faculty/Students).
 */
export const updateMyProfile = async (fields: Partial<User>): Promise<ApiResult<{ user: User }>> => {
  try {
    const res = await apiPut<AuthResponse & { id: number }>('/users/profile', fields);
    const user = mapAuthResponse({ ...res, userId: res.id, token: undefined });
    const stored = getStoredSessionUser();
    if (stored) {
      stored.user = user; stored.name = user.name;
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(stored)); } catch { /* ignore */ }
    }
    return { success: true, user };
  } catch (err) {
    return { success: false, error: getErrorMessage(err, 'Could not save your profile.') };
  }
};
