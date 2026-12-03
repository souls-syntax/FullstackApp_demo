import React, { type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  width?: number;
}

export function Modal({ open, onClose, title, children, width = 530 }: ModalProps) {
  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center p-4.5 bg-[rgba(22,58,94,.32)] backdrop-blur-[5px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-surface border border-line-strong rounded-[18px] p-7 max-h-[88vh] overflow-y-auto shadow-card-xl"
        style={{ width }}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between mb-4.5">
            <div className="font-display text-[17px] font-bold text-secondary">{title}</div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="w-7 h-7 rounded-lg bg-surface-2 border-none text-muted cursor-pointer flex items-center justify-center transition-colors hover:bg-surface-3"
            >
              ✕
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

export default Modal;
