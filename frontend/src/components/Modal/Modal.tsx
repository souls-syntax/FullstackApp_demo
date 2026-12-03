import React, { type ReactNode } from 'react';

export interface ModalProps {
  title: ReactNode;
  children: ReactNode;
  onClose?: () => void;
  width?: number;
}

export default function Modal({ title, children, onClose, width = 530 }: ModalProps) {
  return (
    <div className="fixed inset-0 bg-[rgba(22,58,94,0.32)] backdrop-blur-[5px] z-500 flex items-center justify-center p-4.5">
      <div className="bg-surface border border-line-strong rounded-[18px] p-7 max-h-[88vh] overflow-y-auto shadow-card-xl" style={{ width }}>
        <div className="flex items-center justify-between mb-4.5">
          <div className="font-display text-[17px] font-bold text-secondary">{title}</div>
          <button className="w-7 h-7 rounded-lg bg-surface-2 border-none text-muted cursor-pointer text-sm flex items-center justify-center transition-colors duration-150 hover:bg-surface-3" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
