// Sorumlu: Kenan — Tamamlanan ve kalan görev pasta grafiği (Recharts)
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const COLORS = ['#16a34a', '#f59e0b'];

export default function TaskPieChart({ tasks = [], done, remaining, height = 300 }) {
  const doneCount = typeof done === 'number' ? done : tasks.filter((t) => t.is_done).length;
  const remainingCount =
    typeof remaining === 'number' ? remaining : tasks.length - doneCount;
  const total = doneCount + remainingCount;

  if (total === 0) {
    return <p className="text-muted">Henüz görev eklenmediği için grafik oluşturulamıyor.</p>;
  }

  const chartData = [
    { name: 'Tamamlanan', value: doneCount },
    { name: 'Kalan', value: remainingCount },
  ];

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart margin={{ top: 8, right: 12, bottom: 8, left: 12 }}>
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={42}
          outerRadius={68}
          paddingAngle={doneCount > 0 && remainingCount > 0 ? 3 : 0}
          label={({ name, value, percent }) =>
            value > 0 ? `${name}: %${Math.round(percent * 100)}` : ''
          }
          labelLine={false}
        >
          {chartData.map((entry, idx) => (
            <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(value) => [`${value} görev`, 'Adet']} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
