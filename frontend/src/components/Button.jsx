// Sorumlu: Kenan — Bileşen Mimarisi (Ortak Buton)
export default function Button({
  children,
  variant = 'primary', // 'primary' | 'accent' | 'secondary' | 'danger'
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`btn btn-${variant} ${className}`.trim()}
      {...rest}
    >
      {loading ? 'İşleniyor...' : children}
    </button>
  );
}