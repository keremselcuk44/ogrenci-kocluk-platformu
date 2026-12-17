// Sorumlu: Kenan — Bileşen Mimarisi (Ortak Modal Pencere)
import { useEffect, useId } from 'react';
import Button from './Button';

export default function Modal({ open, onClose, title, children, footer }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-between" style={{ marginBottom: 14 }}>
          <h3 id={titleId} style={{ margin: 0 }}>{title}</h3>
          <Button
            variant="secondary"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            style={{ padding: '4px 10px' }}
          >
            ✕
          </Button>
        </div>

        <div>{children}</div>

        {footer && (
          <div className="flex" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
