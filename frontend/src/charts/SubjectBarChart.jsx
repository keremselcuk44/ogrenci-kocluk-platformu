// Sorumlu: Kenan — Ders bazında ortalama/detay net sütun grafiği (Recharts)
// Kerem'in /api/exams/stats -> istatistik.subjects ([{ subject, average_net, success_rate }])
// veya tek deneme detayı ([{ subject, net }]) ile doğrudan çalışır.
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export default function SubjectBarChart({ data = [], height = 300 }) {
  if (!data || data.length === 0) {
    return <p className="text-muted">Ders bazında grafik için veri bulunamadı.</p>;
  }

  const normalized = data.map((item) => ({
    subject: item.subject,
    net: Number(item.average_net ?? item.net ?? 0),
    success_rate: item.success_rate,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={normalized} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip
          formatter={(value, _name, props) => {
            const rate = props?.payload?.success_rate;
            return rate != null
              ? [`${value} net (%${rate} başarı)`, 'Ortalama Net']
              : [`${value} net`, 'Net'];
          }}
        />
        <Bar dataKey="net" name="Net" fill="#1e3a5f" radius={[6, 6, 0, 0]} maxBarSize={56} />
      </BarChart>
    </ResponsiveContainer>
  );
}