import React from 'react';

export interface CertificateProps {
  userName: string;
  examTitle: string;
  pct: number;
  grade: string;
  certId?: string | null;
  onPrint?: () => void;
  onBack?: () => void;
}

export default function Certificate({ userName, examTitle, pct, grade, certId, onPrint, onBack }: CertificateProps) {
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div className="min-h-screen bg-[linear-gradient(160deg,#eaf3fb,#dceaf6)] dark:bg-[linear-gradient(160deg,#0d121c,#121a28)] flex items-center justify-center p-7.5 flex-col">
      <div className="bg-white text-[#16324f] rounded-2xl p-[50px] max-w-[680px] w-full text-center relative z-10 shadow-card-xl">
        <div className="text-[44px] mb-3">🎓</div>
        <div className="text-[11px] font-extrabold tracking-[3px] uppercase text-[#8b5cf6] mb-1.5">Certificate of Achievement</div>
        <div className="font-display text-2xl font-extrabold text-[#1a1a2e] mb-1">TestNexus Online Examination</div>
        <div className="text-[13px] text-[#666] mb-5">This is to certify that</div>
        <div className="font-display text-[32px] font-extrabold text-[#5b8df6] my-3 py-[10px] border-y-2 border-[#eee]">{userName}</div>
        <div className="text-sm text-[#333] my-[10px]">has successfully completed</div>
        <div className="text-base font-bold text-[#333] my-1.5">"{examTitle}"</div>
        <div className="font-display text-[46px] font-extrabold text-[#10d9a0] my-1.5">{pct}%</div>
        <div className="inline-block bg-[linear-gradient(135deg,#5b8df6,#8b5cf6)] text-white rounded-lg px-4 py-1.25 text-[13px] font-bold my-1.5">Grade: {grade}</div>
        <div className="text-xs text-[#888] my-2">Date: {date}</div>
        {certId && <div className="text-[10px] text-[#bbb] [font-family:monospace] mt-1">Certificate ID: {certId}</div>}
        <div className="mt-[22px] flex justify-between text-[11px] text-[#999] border-t border-[#eee] pt-3">
          <div><div className="font-display text-sm text-[#1a1a2e]">TestNexus</div><div>Issued by</div></div>
          <div className="text-center text-[28px]">🏆</div>
          <div className="text-right"><div className="font-display text-sm text-[#1a1a2e]">{date}</div><div>Date</div></div>
        </div>
      </div>
      <div className="flex gap-2 max-w-[680px] mt-[18px] mx-auto no-print">
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary" onClick={onPrint}>🖨️ Print</button>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" onClick={onPrint}>⬇ Download PDF</button>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]" onClick={onBack}>← Dashboard</button>
      </div>
    </div>
  );
}
