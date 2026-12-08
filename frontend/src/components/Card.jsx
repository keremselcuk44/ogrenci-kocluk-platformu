// Sorumlu: Kenan — Bileşen Mimarisi (Ortak Kart)
export default function Card({
  title,
  subtitle,
  action,
  children,
  className = '',
  style,
}) {
  return (
    <div className={`card ${className}`.trim()} style={style}>
      {(title || action) && (
        <div className="flex-between" style={{ marginBottom: subtitle ? 4 : 12 }}>
          <div>
            {title && <h3 style={{ margin: 0 }}>{title}</h3>}
            {subtitle && <small className="text-muted">{subtitle}</small>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}