// Sorumlu: Kenan — Bileşen Mimarisi (Ortak Sayfa Başlığı)
export default function PageHeader({ title, description, subtitle, action }) {
  const desc = description ?? subtitle;
  return (
    <div className="page-header">
      <div>
        <h1 className="page-header-title">{title}</h1>
        {desc && <p className="page-header-desc">{desc}</p>}
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  );
}