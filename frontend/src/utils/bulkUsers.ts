/**
 * Bulk Faculty/Student registration via Excel (.xlsx), mirroring the
 * bulk-question-upload pattern used in Exam Config.
 *
 * The Head Admin downloads a template, fills rows with Name + Email
 * (becomes the username) + optional Roll/Branch (students) or
 * Department (faculty), leaves Password blank to auto-generate the
 * platform default, and re-uploads it. Every new row becomes a new
 * Faculty/Student account; existing emails are skipped (never duplicated).
 *
 * Column layout (row 1 = headers):
 *   Name | Email (Username) | Password (leave blank for default) | Roll/Dept | Branch
 */
import * as XLSX from 'xlsx';
import { DEFAULT_PASSWORD } from './helpers';
import type { User, Role } from '../types';

const HEADERS_STUDENT = ['Name', 'Email (Username)', 'Password (leave blank for default)', 'Roll No.', 'Branch'];
const HEADERS_FACULTY = ['Name', 'Email (Username)', 'Password (leave blank for default)', 'Department', 'Subject'];

const safeName = (s?: string): string => (s || 'users').replace(/[^\w\d-]+/g, '_').slice(0, 40);

export function downloadUserTemplate(role: Role, existingUsers: User[] = []): void {
  const isStudent = role === 'student';
  const headers = isStudent ? HEADERS_STUDENT : HEADERS_FACULTY;

  const existing = existingUsers
    .filter(u => u.role === role)
    .map(u => isStudent
      ? { 'Name': u.name, 'Email (Username)': u.email, 'Password (leave blank for default)': '', 'Roll No.': u.roll || '', 'Branch': u.branch || '' }
      : { 'Name': u.name, 'Email (Username)': u.email, 'Password (leave blank for default)': '', 'Department': u.dept || '', 'Subject': u.subject || '' });

  const example = isStudent
    ? [{ 'Name': 'Aditya Sharma', 'Email (Username)': 'aditya.sharma@college.edu', 'Password (leave blank for default)': '', 'Roll No.': 'CS2024001', 'Branch': 'CSE' }]
    : [{ 'Name': 'Dr. Meera Iyer', 'Email (Username)': 'meera.iyer@college.edu', 'Password (leave blank for default)': '', 'Department': 'Computer Science', 'Subject': 'Data Structures' }];

  const rows = existing.length ? existing : example;
  const ws = XLSX.utils.json_to_sheet(rows, { header: headers });
  ws['!cols'] = headers.map(() => ({ wch: 26 }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, isStudent ? 'Students' : 'Faculty');

  const guide = [
    ['TestNexus — Bulk ' + (isStudent ? 'Student' : 'Faculty') + ' Registration'],
    [],
    ['How to use'],
    ['1. Rows already here are existing accounts — leave them as reference, they will be skipped automatically.'],
    ['2. Add new people on new rows with a unique Email (this becomes their login username).'],
    [`3. Leave "Password" blank to use the platform default (${DEFAULT_PASSWORD}); each person can change it after logging in.`],
    ['4. Save the file and upload it back here.'],
    ['Every new account automatically gets an email with their username and password (simulated in this demo build).'],
  ];
  const gws = XLSX.utils.aoa_to_sheet(guide);
  gws['!cols'] = [{ wch: 90 }];
  XLSX.utils.book_append_sheet(wb, gws, 'Instructions');

  XLSX.writeFile(wb, `TestNexus_${safeName(role)}_template.xlsx`);
}

export interface ParsedUserRow {
  name: string;
  email: string;
  password: string;
  role: Role;
  roll?: string;
  branch?: string;
  dept?: string;
  subject?: string;
}

export interface ParsedUsersResult {
  users: ParsedUserRow[];
  added: number;
  skipped: number;
  errors: string[];
}

/**
 * Parse an uploaded workbook and return { users, added, skipped, errors }.
 * Rows whose email already exists among existingUsers are skipped.
 */
export async function parseUserWorkbook(file: File, role: Role, existingUsers: User[] = []): Promise<ParsedUsersResult> {
  const isStudent = role === 'student';
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames.find(n => /student|faculty/i.test(n)) || wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  if (!ws) return { users: [], added: 0, skipped: 0, errors: ['No worksheet found in the file.'] };

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
  const existingEmails = new Set(existingUsers.map(u => (u.email || '').toLowerCase()));
  const users: ParsedUserRow[] = [];
  const errors: string[] = [];
  let skipped = 0;

  rows.forEach((r, i) => {
    const name = String(r['Name'] ?? '').trim();
    const email = String(r['Email (Username)'] ?? '').trim().toLowerCase();
    if (!name && !email) return; // blank row
    if (!email) { errors.push(`Row ${i + 2}: missing email/username.`); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { errors.push(`Row ${i + 2}: "${email}" is not a valid email.`); return; }
    if (existingEmails.has(email)) { skipped++; return; }

    const password = String(r['Password (leave blank for default)'] ?? '').trim() || DEFAULT_PASSWORD;
    const user: ParsedUserRow = {
      name: name || email.split('@')[0],
      email,
      password,
      role,
      ...(isStudent
        ? { roll: String(r['Roll No.'] ?? '').trim(), branch: String(r['Branch'] ?? '').trim() }
        : { dept: String(r['Department'] ?? '').trim(), subject: String(r['Subject'] ?? '').trim() }),
    };
    users.push(user);
    existingEmails.add(email);
  });

  return { users, added: users.length, skipped, errors };
}
