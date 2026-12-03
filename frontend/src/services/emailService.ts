/**
 * Email Service — client-side log of the "account created" credentials email
 * sent when the Head Admin registers a Faculty or Student, individually or
 * via bulk Excel upload.
 *
 * This is a local simulation (logs to localStorage) for display purposes;
 * the actual credentials email is sent server-side automatically as part of
 * POST /api/users/create (see UserService.createUser -> EmailService.java).
 */

const LOG_KEY = 'testnexus_sent_emails';

export type EmailRole = 'faculty' | 'superadmin' | 'student';

export interface CredentialsEmailInput {
  name: string;
  email: string;
  password: string;
  role: EmailRole;
}

export interface SentEmailLogEntry {
  id: number;
  to: string;
  name: string;
  role: EmailRole;
  subject: string;
  body: string;
  sentAt: string;
  status: 'simulated-sent';
}

const readLog = (): SentEmailLogEntry[] => {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]') as SentEmailLogEntry[]; } catch { return []; }
};

const writeLog = (log: SentEmailLogEntry[]): void => {
  try { localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(0, 200))); } catch { /* ignore */ }
};

export const sendCredentialsEmail = async (
  { name, email, password, role }: CredentialsEmailInput,
): Promise<{ success: true; entry: SentEmailLogEntry }> => {
  const roleLabel = role === 'faculty' ? 'Faculty' : role === 'superadmin' ? 'Head Admin' : 'Student';
  const subject = `Your TestNexus ${roleLabel} account has been created`;
  const body =
    `Hi ${name},\n\n` +
    `A ${roleLabel} account has been created for you on TestNexus.\n\n` +
    `Username (email): ${email}\n` +
    `Default password: ${password}\n\n` +
    `Please sign in and change your password from Profile → Change Password.\n\n` +
    `— TestNexus`;

  const entry: SentEmailLogEntry = {
    id: Date.now(), to: email, name, role, subject, body,
    sentAt: new Date().toISOString(), status: 'simulated-sent',
  };
  const log = [entry, ...readLog()];
  writeLog(log);

  // Simulated network latency, same as a real fetch() would have.
  await new Promise(res => setTimeout(res, 250));
  // eslint-disable-next-line no-console
  console.info('[emailService] Simulated credentials email →', entry);

  return { success: true, entry };
};

export const getSentEmailLog = (): SentEmailLogEntry[] => readLog();
