import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  closeDisabled?: boolean;
}

export function Modal({ title, labelledBy, onClose, children, className = '', closeDisabled = false }: ModalProps) {
  useEffect(() => {
    if (closeDisabled) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeDisabled, onClose]);

  return (
    <div className="wmk-ui-modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !closeDisabled) onClose(); }}>
      <section className={['wmk-ui-modal', className].filter(Boolean).join(' ')} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        <header className="wmk-ui-modal-header">
          <h2 id={labelledBy}>{title}</h2>
          <button type="button" className="wmk-ui-modal-close" aria-label="ปิด" disabled={closeDisabled} onClick={onClose}>×</button>
        </header>
        {children}
      </section>
    </div>
  );
}
