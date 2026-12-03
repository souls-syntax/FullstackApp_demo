import React from 'react';

const LANGS = [
  { id: 'python', c: '#3b82f6', lbl: 'Python' },
  { id: 'javascript', c: '#f59e0b', lbl: 'JS' },
  { id: 'java', c: '#ef4444', lbl: 'Java' },
  { id: 'cpp', c: '#8b5cf6', lbl: 'C++' },
];

export type TestResult = 'pass' | 'fail' | null;

export interface CodeEditorProps {
  code: string;
  lang: string;
  onLangChange: (lang: string) => void;
  onChange: (val: string) => void;
  onReset?: () => void;
  onRunTests?: () => void;
  onSubmit?: () => void;
  testResults?: TestResult[];
  isRunning?: boolean;
  isSubmitted?: boolean;
}

export default function CodeEditor({ code, lang, onLangChange, onChange, onReset, onRunTests, onSubmit, testResults, isRunning, isSubmitted }: CodeEditorProps) {
  const trs = testResults || [];
  const allPass = trs.length > 0 && trs.every(t => t === 'pass');
  return (
    <div className="bg-surface border border-line rounded-2xl flex flex-col overflow-hidden shadow-card">
      <div className="flex items-center justify-between p-2.5 px-3.5 bg-surface-2 border-b border-line">
        <div className="flex gap-1.25">
          {LANGS.map(l => (
            <button key={l.id} className={`px-2.5 py-1.25 rounded-[7px] border border-line-strong bg-surface text-muted text-[11px] font-semibold cursor-pointer font-sans inline-flex items-center gap-1 transition-all${lang === l.id ? ' bg-primary text-white border-primary' : ''}`} onClick={() => onLangChange(l.id)}>
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: l.c }} />{l.lbl}
            </button>
          ))}
        </div>
        <div className="flex gap-1.25">
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={onReset}>↺</button>
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={isRunning} onClick={onRunTests}>{isRunning ? '⟳ Running…' : '▶ Run Tests'}</button>
          <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed ${isSubmitted ? 'bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]' : 'text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5'}`} disabled={isSubmitted} onClick={onSubmit}>{isSubmitted ? '✅ Submitted' : '⬆ Submit'}</button>
        </div>
      </div>
      <textarea className="flex-1 bg-[#0f2438] font-mono text-[12.5px] leading-[1.75] text-[#dbe7f2] border-none outline-none p-[15px] px-4.25 resize-none min-h-[260px] [tab-size:2]" value={code} onChange={ev => onChange(ev.target.value)} spellCheck={false} />
      <div className={`bg-[#0f2438] border-t border-[rgba(255,255,255,.07)] px-3.75 py-2.75 font-mono text-[11px] leading-[1.6] min-h-[90px] max-h-[150px] overflow-y-auto text-[#8aa3bd] italic ${trs.length === 0 ? '' : allPass ? 'text-[#5ce0a0] not-italic' : 'text-[#ff8095] not-italic'}`}>
        {trs.length === 0 ? 'Run tests to see output…' : trs.map((r, i) => `${r === 'pass' ? '✓ ' : r === 'fail' ? '✗ ' : '• '}Test ${i + 1}: ${r === 'pass' ? 'PASSED' : r === null ? 'Pending…' : 'FAILED'}`).join('\n') + '\n' + (trs.every(t => t !== null) ? (allPass ? '🎉 All passed!' : trs.filter(r => r === 'pass').length + '/' + trs.length + ' passed.') : 'Running…')}
      </div>
    </div>
  );
}
