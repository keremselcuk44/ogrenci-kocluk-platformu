// Sorumlu: Kenan — Deneme net gelişimi çizgi grafiği (Recharts)
// Beklenen veri: [{ ad: 'Deneme 1', net: 43, tarih: '2026-11-01' }, ...]
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

function formatDayMonth(rawDate) {
  if (!rawDate) return '';
  const str = String(rawDate).slice(0, 10);
  const parts = str.split('-');
  if (parts.length === 3) {
    return `${parts[2]}.${parts[1]}`;
  }
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return str;
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatFullTR(rawDate) {
  if (!rawDate) return '';
  const str = String(rawDate).slice(0, 10);
  const parts = str.split('-');
  if (parts.length === 3) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  return str;
}

export default function NetLineChart({ data = [], height = 300 }) {
  if (!data || data.length === 0) {
    return <p className="text-muted">Grafik için henüz deneme verisi yok.</p>;
  }

  if (data.length === 1) {
    const first = data[0];
    const dateLabel = first.tarih ? ` (${formatFullTR(first.tarih)})` : '';
    return (
      <div
        style={{
          padding: 18,
          borderRadius: 'var(--radius-sm)',
          background: '#f8fafc',
          border: '1px dashed var(--color-border)',
          textAlign: 'center',
        }}
      >
        <p style={{ margin: '0 0 6px', fontWeight: 600 }}>
          {first.ad || 'İlk Deneme'}
          {dateLabel}: <span style={{ color: 'var(--color-accent)' }}>{first.net} net</span>
        </p>
        <small className="text-muted">
          Net gelişim çizgisini görmek için en az 1 deneme daha ekle.
        </small>
      </div>
    );
  }

  const formatted = data.map((item) => ({
    ...item,
    xLabel: item.tarih ? formatDayMonth(item.tarih) : item.ad,
    fullDate: formatFullTR(item.tarih),
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={formatted} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="xLabel" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip
          formatter={(value) => [`${value} net`, 'Toplam Net']}
          labelFormatter={(_label, payload) => {
            const row = payload?.[0]?.payload;
            if (!row) return '';
            return row.fullDate ? `${row.ad} (${row.fullDate})` : row.ad;
          }}
        />
        <Line
          type="monotone"
          dataKey="net"
          name="Net"
          stroke="#4a90d9"
          strokeWidth={3}
          dot={{ r: 5, fill: '#1e3a5f' }}
          activeDot={{ r: 7 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
