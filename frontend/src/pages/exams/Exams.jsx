// Sorumlu: Kerem (veri) + Kenan (grafik)
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// TODO: Bu örnek veri yerine api.get('/exams') ile gerçek veriyi çekin.
const ornek = [
  { ad: 'Deneme 1', net: 43 }, { ad: 'Deneme 2', net: 51.5 }, { ad: 'Deneme 3', net: 56 },
];

export default function Exams() {
  return (
    <div className="card">
      <h2>📊 Deneme Gelişimim</h2>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={ornek}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="ad" /><YAxis /><Tooltip />
          <Line type="monotone" dataKey="net" stroke="#4a90d9" strokeWidth={3} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
