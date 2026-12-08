// Sorumlu: Kenan — Bileşen Mimarisi (Ortak Yükleniyor Göstergesi)
export default function Loading({ text = 'Yükleniyor...' }) {
  return (
    <div className="loading-wrap" role="status" aria-live="polite">
      <span className="spinner" />
      <span>{text}</span>
    </div>
  );
}