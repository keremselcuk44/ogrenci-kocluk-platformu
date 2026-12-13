// Sorumlu: Kerem (veri) + Kenan (grafik)
// Veri: GET /api/exams, GET /api/exams/:id ve GET /api/exams/stats
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { Button, Card, Loading } from '../../components';
import { NetLineChart, SubjectBarChart } from '../../charts';

const cell = { padding: '8px 10px', borderBottom: '1px solid var(--color-border)', textAlign: 'left' };

export default function Exams() {
  const [exams, setExams] = useState([]);
  const [stats, setStats] = useState(null);
  const [type, setType] = useState('');
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const loggedIn = Boolean(localStorage.getItem('token'));

  useEffect(() => {
    if (!loggedIn) return setLoading(false);
    api
      .get('/exams')
      .then(({ data }) => {
        setExams(data.denemeler || []);
        if (data.denemeler?.length) setType(data.denemeler[0].exam_type);
      })
      .catch((err) => setError(err.response?.data?.hata || 'Denemeler alınamadı'))
      .finally(() => setLoading(false));
  }, [loggedIn]);

  // Seçili sınav türü değiştikçe Kerem'in /api/exams/stats istatistiklerini çek
  useEffect(() => {
    if (!loggedIn || !type) return;
    api
      .get(`/exams/stats?type=${type}`)
      .then(({ data }) => setStats(data.istatistik || null))
      .catch(() => setStats(null));
  }, [loggedIn, type]);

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
    return (
      <Card title="📊 Deneme Gelişimim">
        <p>
          Denemelerini görmek için <Link to="/login">giriş yap</Link>.
        </p>
      </Card>
    );
  }
  if (loading) return <Loading text="Deneme verileri yükleniyor..." />;

  const types = [...new Set(exams.map((e) => e.exam_type))];
  const filtered = exams.filter((e) => e.exam_type === type);
  const fallbackLineData = [...filtered].reverse().map((e) => ({
    ad: e.exam_name || `${e.exam_type} denemesi`,
    net: e.total_net,
    tarih: e.exam_date,
  }));

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}

      {/* Üst İstatistik Özet Kartları (Kerem'in /api/exams/stats verisinden) */}
      {stats && stats.exam_count > 0 && (
        <div className="grid grid-3" style={{ marginBottom: 16 }}>
          <Card title="📈 Ortalama Net">
            <h2 style={{ margin: 0 }}>{stats.average_net}</h2>
            <small className="text-muted">
              {stats.exam_count} {stats.exam_type} denemesi
            </small>
          </Card>

          <Card title="🏆 En İyi / Geliştirilecek Ders">
            <div>
              <span className="badge badge-success">
                En iyi: {stats.best_subject?.subject || '-'} (%{stats.best_subject?.success_rate ?? '-'})
              </span>
            </div>
            <div style={{ marginTop: 8 }}>
              <span className="badge badge-warning">
                Odaklan: {stats.worst_subject?.subject || '-'} (%{stats.worst_subject?.success_rate ?? '-'})
              </span>
            </div>
          </Card>

          <Card title="🚀 Net Gelişimi">
            {stats.improvement ? (
              <>
                <h2 style={{ margin: 0 }}>
                  {stats.improvement.difference >= 0 ? '+' : ''}
                  {stats.improvement.difference} net
                </h2>
                <small className="text-muted">
                  {stats.improvement.first_net} → {stats.improvement.last_net}
                  {stats.improvement.percent != null ? ` (%${stats.improvement.percent})` : ''}
                </small>
              </>
            ) : (
              <small className="text-muted">Gelişim için en az 2 deneme gerekir.</small>
            )}
          </Card>
        </div>
      )}

      {/* Çizgi ve Sütun Grafikleri */}
      <div className="grid grid-2">
        <Card
          title="📊 Deneme Net Gelişimi"
          subtitle={exams.length ? `${filtered.length} ${type} denemesi` : undefined}
          action={
            types.length > 1 && (
              <div className="flex">
                {types.map((t) => (
                  <Button
                    key={t}
                    variant={t === type ? 'primary' : 'secondary'}
                    onClick={() => {
                      setType(t);
                      setDetail(null);
                    }}
                  >
                    {t}
                  </Button>
                ))}
              </div>
            )
          }
        >
          <NetLineChart data={stats?.grafik?.length ? stats.grafik : fallbackLineData} />
        </Card>

        <Card title="📚 Ders Bazında Ortalama Net" subtitle={`${type || 'TYT'} ders kırılımı`}>
          <SubjectBarChart data={stats?.subjects || []} />
        </Card>
      </div>

      {/* Deneme Listesi */}
      {filtered.length > 0 && (
        <Card title="📋 Denemelerim">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={cell}>Tarih</th>
                <th style={cell}>Deneme</th>
                <th style={cell}>Toplam Net</th>
                <th style={cell} />
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id}>
                  <td style={cell}>{e.exam_date}</td>
                  <td style={cell}>{e.exam_name || `${e.exam_type} denemesi`}</td>
                  <td style={cell}>
                    <b>{e.total_net}</b>
                  </td>
                  <td style={cell}>
                    <Button variant="secondary" onClick={() => openDetail(e.id)}>
                      {detail?.id === e.id ? 'Kapat' : 'Detay'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {detail && (
        <Card
          title={`🔎 ${detail.exam_name || `${detail.exam_type} denemesi`}`}
          subtitle={`${detail.exam_date} · Toplam net: ${detail.total_net}`}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Ders', 'Doğru', 'Yanlış', 'Boş', 'Net'].map((h) => (
                  <th key={h} style={cell}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detail.results.map((r) => (
                <tr key={r.id}>
                  <td style={cell}>{r.subject}</td>
                  <td style={cell}>{r.correct}</td>
                  <td style={cell}>{r.wrong}</td>
                  <td style={cell}>{r.empty}</td>
                  <td style={cell}>
                    <b>{r.net}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}