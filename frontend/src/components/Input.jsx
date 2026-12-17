// Sorumlu: Kenan — Bileşen Mimarisi (Ortak Form Alanı)
import { useId } from 'react';

export default function Input({
  label,
  error,
  id,
  type = 'text',
  as = 'input', // 'input' | 'textarea' | 'select'
  children,
  className = '',
  ...rest
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const errorId = error ? `${inputId}-error` : undefined;

  const sharedProps = {
    id: inputId,
    className: `form-input ${className}`.trim(),
    'aria-invalid': Boolean(error),
    'aria-describedby': errorId,
    ...rest,
  };

  return (
    <div className="form-group">
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label}
        </label>
      )}

      {as === 'textarea' ? (
        <textarea rows={3} {...sharedProps} />
      ) : as === 'select' ? (
        <select {...sharedProps}>{children}</select>
      ) : (
        <input type={type} {...sharedProps} />
      )}

      {error && (
        <span id={errorId} className="form-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
