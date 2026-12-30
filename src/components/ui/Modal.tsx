import React, { useEffect } from 'react';
import { X } from '@phosphor-icons/react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'md',
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass =
    maxWidth === 'sm'
      ? 'max-w-md'
      : maxWidth === 'lg'
        ? 'max-w-2xl'
        : maxWidth === 'xl'
          ? 'max-w-4xl'
          : 'max-w-lg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="jc-modal-title"
    >
      <div
        className="absolute inset-0 bg-[var(--overlay-scrim)] transition-opacity duration-300"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={[
          'relative w-full rounded-2xl bg-[var(--surface-primary)] border border-[var(--border-primary)] p-6 max-h-[90vh] overflow-y-auto',
          widthClass,
        ].join(' ')}
      >
        <div className="flex items-start justify-between gap-4 pb-4">
          <div className="min-w-0">
            <h2 id="jc-modal-title" className="heading-6 text-[var(--text-primary)]">
              {title}
            </h2>
            {subtitle && (
              <p className="caption-2 text-[var(--text-secondary)] mt-1">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)] transition-colors duration-300 shrink-0 cursor-pointer"
          >
            <X size={20} weight="regular" />
          </button>
        </div>
        <div className="atelier-divider mb-4" />
        {children}
      </div>
    </div>
  );
};
