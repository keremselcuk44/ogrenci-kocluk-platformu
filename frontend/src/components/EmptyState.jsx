// Sorumlu: Kenan — Bileşen Mimarisi (Ortak Boş Durum Kartı)
import Button from './Button';

export default function EmptyState({
  icon = '📭',
  title,
  message,
  action,
  actionLabel,
  onAction,
}) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-state-icon" aria-hidden="true">{icon}</div>}
      {title && <h3 className="empty-state-title">{title}</h3>}
      {message && <p className="empty-state-message">{message}</p>}
      {action ? (
        <div style={{ marginTop: 12 }}>{action}</div>
      ) : (
        actionLabel &&
        onAction && (
          <div style={{ marginTop: 12 }}>
            <Button variant="primary" onClick={onAction}>
              {actionLabel}
            </Button>
          </div>
        )
      )}
    </div>
  );
}