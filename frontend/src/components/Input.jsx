// Sorumlu: Kenan — Bileşen Mimarisi (Ortak Form Alanı)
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
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="form-group">
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label}
        </label>
      )}

      {as === 'textarea' ? (
        <textarea id={inputId} className={`form-input ${className}`.trim()} rows={3} {...rest} />
      ) : as === 'select' ? (
        <select id={inputId} className={`form-input ${className}`.trim()} {...rest}>
          {children}
        </select>
      ) : (
        <input id={inputId} type={type} className={`form-input ${className}`.trim()} {...rest} />
      )}

      {error && <span className="form-error">{error}</span>}
    </div>
  );
}