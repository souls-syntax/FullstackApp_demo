import React from 'react';

export interface SqlQueryResult {
  error?: string | null;
  rows: Array<Record<string, unknown>>;
}

export interface SQLEditorProps {
  sql: string;
  onSqlChange: (val: string) => void;
  onReset?: () => void;
  onRun?: () => void;
  onSubmit?: () => void;
  result?: SqlQueryResult | null;
  isSubmitted?: boolean;
}

export default function SQLEditor({ sql, onSqlChange, onReset, onRun, onSubmit, result, isSubmitted }: SQLEditorProps) {
  return (
    <div className="bg-surface border border-line rounded-2xl flex flex-col overflow-hidden shadow-card">
      <div className="flex items-center justify-between p-2.5 px-3.5 bg-surface-2 border-b border-line">
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
          <span className="text-xs font-bold">SQL Editor</span>
        </div>
        <div className="flex gap-1.25">
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={onReset}>↺ Reset</button>
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={onRun}>▶ Run Query</button>
          <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed ${isSubmitted ? 'bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]' : 'text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5'}`} disabled={isSubmitted} onClick={onSubmit}>{isSubmitted ? '✅ Submitted' : '⬆ Submit'}</button>
        </div>
      </div>
      <textarea className="flex-1 bg-[#0f2438] font-mono text-[12.5px] leading-[1.75] text-[#dbe7f2] border-none outline-none p-[15px] px-4.25 resize-none min-h-[200px] [tab-size:2]" value={sql} onChange={ev => onSqlChange(ev.target.value)} spellCheck={false} />
      {result
        ? <div className="p-[11px] border-t border-line">
            {result.error
              ? <div className="text-danger font-mono text-[11px]">{result.error}</div>
              : <><div className="text-xs text-muted mb-2">✓ {result.rows.length} row(s)</div>
                  {result.rows.length > 0 && (
                    <div className="overflow-x-auto border border-line rounded-[9px]">
                      <table className="w-full border-collapse font-mono text-[11.5px]">
                        <thead><tr>{Object.keys(result.rows[0]).map(k => <th key={k} className="bg-surface-2 px-2.5 py-2 text-left text-[10px] text-muted border border-line font-sans">{k}</th>)}</tr></thead>
                        <tbody>{result.rows.map((row, i) => <tr key={i}>{Object.values(row).map((v, j) => <td key={j} className="px-2.5 py-1.75 border border-line">{String(v)}</td>)}</tr>)}</tbody>
                      </table>
                    </div>
                  )}</>}
          </div>
        : <div className="bg-[#0f2438] border-t border-[rgba(255,255,255,.07)] px-3.75 py-2.75 font-mono text-[11px] leading-[1.6] min-h-[90px] max-h-[150px] overflow-y-auto text-[#8aa3bd] italic">Run your SQL query to see results…</div>}
    </div>
  );
}
