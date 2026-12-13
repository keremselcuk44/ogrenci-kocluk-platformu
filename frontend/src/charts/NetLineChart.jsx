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

export default function NetLineChart({ data = [], height = 300 }) {
  if (!data || data.length === 0) {
    return <p className="text-muted">Grafik için yeterli deneme verisi yok.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="ad" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip
          formatter={(value) => [`${value} net`, 'Toplam Net']}
          labelFormatter={(label, payload) => {
            const tarih = payload?.[0]?.payload?.tarih;
            return tarih ? `${label} (${tarih})` : label;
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