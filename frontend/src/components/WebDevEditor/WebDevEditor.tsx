import React, { useState, useRef, useEffect, useCallback } from 'react';

const TABS = [{ id: 'html', lbl: 'HTML', c: '#f59e0b' }, { id: 'css', lbl: 'CSS', c: '#3b82f6' }, { id: 'js', lbl: 'JS', c: '#10d9a0' }];

export interface WebDevCode {
  html?: string;
  css?: string;
  js?: string;
  [key: string]: string | undefined;
}

export interface WebDevEditorProps {
  code: WebDevCode;
  onCodeChange: (tab: string, val: string) => void;
  onSubmit?: () => void;
  isSubmitted?: boolean;
}

export default function WebDevEditor({ code, onCodeChange, onSubmit, isSubmitted }: WebDevEditorProps) {
  const [activeTab, setActiveTab] = useState('html');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const updatePreview = useCallback(() => {
    if (!iframeRef.current) return;
    const sTag = 'sc' + 'ript';
    const html = `<!DOCTYPE html><html><head><style>${code.css || ''}</style></head><body>${code.html || ''}<${sTag}>${code.js || ''}</${sTag}></body></html>`;
    try {
      const d = iframeRef.current.contentDocument;
      if (d) { d.open(); d.write(html); d.close(); }
    } catch { /* ignore preview render errors */ }
  }, [code]);

  useEffect(() => { updatePreview(); }, [code, updatePreview]);

  return (
    <div className="grid grid-cols-2 gap-4 max-w-325 mx-auto">
      <div className="flex flex-col gap-[9px]">
        <div className="flex gap-1.25 mb-2">
          {TABS.map(t => <button key={t.id} className={`px-3 py-1.5 rounded-[7px] border border-line-strong bg-surface text-muted text-[11.5px] font-semibold cursor-pointer flex items-center gap-1 transition-all font-sans${activeTab === t.id ? ' bg-primary text-white border-primary' : ''}`} onClick={() => setActiveTab(t.id)}><div className="w-1.5 h-1.5 rounded-full" style={{ background: t.c }} />{t.lbl}</button>)}
          <button className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg ml-auto ${isSubmitted ? 'bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]' : 'text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5'}`} disabled={isSubmitted} onClick={onSubmit}>{isSubmitted ? '✅ Submitted' : '⬆ Submit'}</button>
        </div>
        <div className="bg-surface border border-line rounded-2xl flex flex-col overflow-hidden shadow-card flex-1">
          <textarea className="flex-1 bg-[#0f2438] font-mono text-[12.5px] leading-[1.75] text-[#dbe7f2] border-none outline-none p-[15px] px-4.25 resize-none min-h-[320px] [tab-size:2]" value={code[activeTab] || ''} onChange={ev => onCodeChange(activeTab, ev.target.value)} spellCheck={false} />
        </div>
      </div>
      <div className="flex flex-col gap-[9px]">
        <div className="flex items-center justify-between">
          <div className="text-[13px] font-bold">👁 Live Preview</div>
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg" onClick={updatePreview}>↺ Refresh</button>
        </div>
        <div className="flex-1 bg-white rounded-[10px] overflow-hidden border border-line min-h-[420px]">
          <iframe ref={iframeRef} title="preview" sandbox="allow-scripts" className="w-full h-full min-h-[420px] border-none" />
        </div>
      </div>
    </div>
  );
}
