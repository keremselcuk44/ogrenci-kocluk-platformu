// Sorumlu: Kerem (veri) + Kenan (grafik)
// Veri: GET /api/exams (liste + toplam netler) ve GET /api/exams/:id (ders bazında detay)
// Grafiğe giden veri biçimi: [{ ad, net, tarih }]  (eskiden yeniye sıralı)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../api/client';
import { Button, Card } from '../../components';

const cell = { padding: '8px 10px', borderBottom: '1px solid var(--color-border)', textAlign: 'left' };

// API listesini grafiğin beklediği biçime çevirir (liste yeniden eskiye geldiği için ters çevrilir)
const toChartData = (exams) =>
  [...exams].reverse().map((e) => ({ ad: e.exam_name || `${e.exam_type} denemesi`, net: e.total_net, tarih: e.exam_date }));

export default function Exams() {
  const [exams, setExams] = useState([]);
  const [type, setType] = useState('');
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const loggedIn = Boolean(localStorage.getItem('token'));

  useEffect(() => {
    if (!loggedIn) return setLoading(false);
    api.get('/exams')
      .then(({ data }) => {
        setExams(data.denemeler);
        if (data.denemeler.length) setType(data.denemeler[0].exam_type); // en son girilen türle başla
      })
      .catch((err) => setError(err.response?.data?.hata || 'Denemeler alınamadı'))
      .finally(() => setLoading(false));
  }, [loggedIn]);

  const openDetail = async (id) => {
    if (detail?.id === id) return setDetail(null);
    try {
      const { data } = await api.get(`/exams/${id}`);
      setDetail(data.deneme);
    } catch (err) {
      setError(err.response?.data?.hata || 'Deneme detayı alınamadı');
    }
  };

  if (!loggedIn) {
    return <Card title="📊 Deneme Gelişimim"><p>Denemelerini görmek için <Link to="/login">giriş yap</Link>.</p></Card>;
  }
  if (loading) return <Card title="📊 Deneme Gelişimim"><p className="text-muted">Yükleniyor...</p></Card>;

  // Farklı sınav türlerinin netleri karşılaştırılamaz → grafik ve liste seçili türe göre süzülür
  const types = [...new Set(exams.map((e) => e.exam_type))];
  const filtered = exams.filter((e) => e.exam_type === type);

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}

      <Card
        title="📊 Deneme Gelişimim"
        subtitle={exams.length ? `${filtered.length} ${type} denemesi` : undefined}
        action={types.length > 1 && (
          <div className="flex">
            {types.map((t) => (
              <Button key={t} variant={t === type ? 'primary' : 'secondary'} onClick={() => { setType(t); setDetail(null); }}>{t}</Button>
            ))}
          </div>
        )}
      >
        {exams.length === 0 ? (
          <p className="text-muted">Henüz deneme eklenmemiş.</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={toChartData(filtered)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="ad" /><YAxis /><Tooltip />
              <Line type="monotone" dataKey="net" stroke="#4a90d9" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      {filtered.length > 0 && (
        <Card title="📋 Denemelerim">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr><th style={cell}>Tarih</th><th style={cell}>Deneme</th><th style={cell}>Toplam Net</th><th style={cell} /></tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id}>
                  <td style={cell}>{e.exam_date}</td>
                  <td style={cell}>{e.exam_name || `${e.exam_type} denemesi`}</td>
                  <td style={cell}><b>{e.total_net}</b></td>
                  <td style={cell}>
                    <Button variant="secondary" onClick={() => openDetail(e.id)}>{detail?.id === e.id ? 'Kapat' : 'Detay'}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {detail && (
        <Card title={`🔎 ${detail.exam_name || `${detail.exam_type} denemesi`}`} subtitle={`${detail.exam_date} · Toplam net: ${detail.total_net}`}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>{['Ders', 'Doğru', 'Yanlış', 'Boş', 'Net'].map((h) => <th key={h} style={cell}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {detail.results.map((r) => (
                <tr key={r.id}>
                  <td style={cell}>{r.subject}</td><td style={cell}>{r.correct}</td><td style={cell}>{r.wrong}</td>
                  <td style={cell}>{r.empty}</td><td style={cell}><b>{r.net}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
