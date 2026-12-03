/**
 * User Service — real backend calls for the Head Admin's user directory
 * (student/faculty listing, single + bulk account creation, permission and
 * status toggles). Students/Faculty use ./authService for their own profile.
 */
import { apiGet, apiPost, apiPatch, apiPut, apiDelete } from './apiClient';
import type { ApiResult, User, AccountStatus } from '../types';
import { getErrorMessage } from '../utils/helpers';

interface UserDto {
  id: number; name: string; email: string; role: string;
  branch?: string; year?: string; roll?: string; dept?: string; subject?: string;
  institute?: string; phone?: string; status: AccountStatus;
  canEditProfile: boolean; mustChangePassword: boolean;
}

const mapUser = (dto: UserDto): User => ({
  id: dto.id, name: dto.name, email: dto.email, role: dto.role as User['role'],
  branch: dto.branch, year: dto.year, roll: dto.roll, dept: dto.dept, subject: dto.subject,
  institute: dto.institute, phone: dto.phone, status: dto.status,
  canEditProfile: dto.canEditProfile, mustChangePassword: dto.mustChangePassword,
});

export const fetchStudents = async (): Promise<User[]> => (await apiGet<UserDto[]>('/users/students')).map(mapUser);
export const fetchFaculty = async (): Promise<User[]> => (await apiGet<UserDto[]>('/users/faculty')).map(mapUser);

export interface CreateUserInput {
  name: string; email: string; role: string; roll?: string; branch?: string;
  dept?: string; subject?: string; password?: string;
}

export const createUser = async (input: CreateUserInput): Promise<ApiResult<{ user: User }>> => {
  try {
    const dto = await apiPost<UserDto>('/users/create', input);
    return { success: true, user: mapUser(dto) };
  } catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export interface BulkUploadResult {
  successCount: number;
  failCount: number;
  errors: Array<{ row: number; message: string }>;
}

/** rows: parsed straight from the uploaded .xlsx via utils/bulkUsers.js — never touches Excel server-side. */
export const bulkCreateUsers = async <T extends object>(rows: T[]): Promise<ApiResult<{ result: BulkUploadResult }>> => {
  try { return { success: true, result: await apiPost<BulkUploadResult>('/users/bulk-upload', { users: rows }) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const setEditPermission = async (userId: number, canEditProfile: boolean): Promise<ApiResult<{ user: User }>> => {
  try { return { success: true, user: mapUser(await apiPatch<UserDto>(`/users/${userId}/edit-permission`, { canEditProfile })) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const setUserStatus = async (userId: number, status: AccountStatus): Promise<ApiResult<{ user: User }>> => {
  try { return { success: true, user: mapUser(await apiPatch<UserDto>(`/users/${userId}/status`, { status })) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export interface UpdateUserInput {
  name?: string; email?: string; roll?: string; branch?: string; dept?: string; subject?: string;
}

export const updateUser = async (userId: number, fields: UpdateUserInput): Promise<ApiResult<{ user: User }>> => {
  try { return { success: true, user: mapUser(await apiPut<UserDto>(`/users/${userId}`, fields)) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const deleteUser = async (userId: number): Promise<ApiResult> => {
  try { await apiDelete(`/users/${userId}`); return { success: true }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};
