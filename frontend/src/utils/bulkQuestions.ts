/**
 * Bulk MCQ import/export for an exam, using Excel (.xlsx) workbooks.
 *
 * Admins can download a sheet that already contains the exam's MCQs, add more
 * rows, and re-upload it. Existing questions are matched by their id (kept in a
 * hidden-ish "Existing ID" column) so they are not duplicated — only new rows
 * are added back into the exam.
 *
 * Column layout (row 1 = headers):
 *   Existing ID | Question | Option A | Option B | Option C | Option D |
 *   Correct Option (A/B/C/D) | Marks | Subject | Difficulty
 */
import * as XLSX from 'xlsx';
import type { MCQQuestion, Difficulty } from '../types';

const HEADERS = [
  'Existing ID', 'Question', 'Option A', 'Option B', 'Option C', 'Option D',
  'Correct Option (A/B/C/D)', 'Marks', 'Subject', 'Difficulty',
];

const LETTERS = ['A', 'B', 'C', 'D'];

interface QuestionRow {
  'Existing ID': number | string;
  'Question': string;
  'Option A': string; 'Option B': string; 'Option C': string; 'Option D': string;
  'Correct Option (A/B/C/D)': string;
  'Marks': number;
  'Subject': string;
  'Difficulty': string;
}

function rowFromQuestion(q: MCQQuestion): QuestionRow {
  const opts = q.opts || [];
  return {
    'Existing ID': q.id,
    'Question': q.q || '',
    'Option A': opts[0] || '',
    'Option B': opts[1] || '',
    'Option C': opts[2] || '',
    'Option D': opts[3] || '',
    'Correct Option (A/B/C/D)': (q.ans !== undefined ? LETTERS[q.ans] : undefined) || 'A',
    'Marks': q.marks ?? 1,
    'Subject': q.subj || '',
    'Difficulty': q.diff || 'Easy',
  };
}

const safeName = (s?: string): string => (s || 'exam').replace(/[^\w\d-]+/g, '_').slice(0, 40);

interface ExamForTemplate {
  title?: string;
  mcqQ?: MCQQuestion[];
}

/** Build and trigger a download of the exam's MCQ workbook. */
export function downloadExamMCQTemplate(exam: ExamForTemplate): void {
  const existing = (exam.mcqQ || []).map(rowFromQuestion);

  // A couple of clearly-marked example rows to guide new entries.
  const examples: QuestionRow[] = [
    {
      'Existing ID': '', 'Question': 'What is 7 × 8?',
      'Option A': '54', 'Option B': '56', 'Option C': '64', 'Option D': '48',
      'Correct Option (A/B/C/D)': 'B', 'Marks': 2, 'Subject': 'Math', 'Difficulty': 'Easy',
    },
  ];

  const rows = existing.length ? existing : examples;
  const ws = XLSX.utils.json_to_sheet(rows, { header: HEADERS });

  // Column widths for readability.
  ws['!cols'] = [
    { wch: 12 }, { wch: 46 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 },
    { wch: 22 }, { wch: 8 }, { wch: 14 }, { wch: 12 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Questions');

  // Second sheet with instructions.
  const guide = [
    ['TestNexus — Bulk MCQ Upload'],
    [`Exam: ${exam.title || ''}`],
    [],
    ['How to use'],
    ['1. Rows already in this sheet are the exam\u2019s current questions. Leave them as-is.'],
    ['2. Add new questions on new rows. Leave the "Existing ID" column blank for new rows.'],
    ['3. "Correct Option" must be one of A, B, C or D (or 1-4).'],
    ['4. "Difficulty" should be Easy, Medium or Hard. "Marks" is a number.'],
    ['5. Save the file and upload it back in Exam Config \u2192 Bulk Questions.'],
    ['Only new rows are added; existing questions are never duplicated.'],
  ];
  const gws = XLSX.utils.aoa_to_sheet(guide);
  gws['!cols'] = [{ wch: 80 }];
  XLSX.utils.book_append_sheet(wb, gws, 'Instructions');

  XLSX.writeFile(wb, `TestNexus_${safeName(exam.title)}_MCQ.xlsx`);
}

function normCorrect(val: unknown, opts: string[]): number {
  if (val == null) return 0;
  const s = String(val).trim();
  const letterIdx = LETTERS.indexOf(s.toUpperCase());
  if (letterIdx >= 0) return letterIdx;
  const num = parseInt(s, 10);
  if (!Number.isNaN(num) && num >= 1 && num <= 4) return num - 1;
  // Match by option text.
  const byText = opts.findIndex(o => String(o).trim() === s);
  return byText >= 0 ? byText : 0;
}

function normDiff(val: unknown): Difficulty {
  const s = String(val || '').trim().toLowerCase();
  if (s.startsWith('h')) return 'Hard';
  if (s.startsWith('m')) return 'Medium';
  return 'Easy';
}

export interface ParsedQuestionsResult {
  questions: MCQQuestion[];
  added: number;
  skipped: number;
  errors: string[];
}

/**
 * Parse an uploaded workbook and return { questions, added, skipped, errors }.
 * Only rows with a blank "Existing ID" become new questions.
 */
export async function parseMCQWorkbook(file: File): Promise<ParsedQuestionsResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames.find(n => n.toLowerCase().includes('question')) || wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  if (!ws) return { questions: [], added: 0, skipped: 0, errors: ['No worksheet found in the file.'] };

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
  const questions: MCQQuestion[] = [];
  const errors: string[] = [];
  let skipped = 0;

  rows.forEach((r, i) => {
    const existingId = String(r['Existing ID'] ?? '').trim();
    const q = String(r['Question'] ?? '').trim();
    if (existingId) { skipped++; return; }     // already in the exam
    if (!q) return;                            // blank row

    const opts = [r['Option A'], r['Option B'], r['Option C'], r['Option D']].map(o => String(o ?? '').trim());
    if (opts.filter(Boolean).length < 2) {
      errors.push(`Row ${i + 2}: needs at least two options.`);
      return;
    }
    const marks = parseInt(String(r['Marks']), 10);
    questions.push({
      id: Date.now() + i, // placeholder client-side id — replaced by the real DB id once saved via addQuestion()
      type: 'mcq',
      subj: String(r['Subject'] ?? '').trim() || 'General',
      diff: normDiff(r['Difficulty']),
      q,
      opts,
      ans: normCorrect(r['Correct Option (A/B/C/D)'], opts),
      marks: Number.isNaN(marks) ? 1 : marks,
    });
  });

  return { questions, added: questions.length, skipped, errors };
}
