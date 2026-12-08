// Sorumlu: Kerem (mantık) + Kenan (görünüm)
// Giriş: e-posta + şifre → POST /api/auth/login → token localStorage'a kaydedilir.
// api/client.js bu token'ı sonraki tüm isteklere otomatik ekler (Authorization: Bearer ...).
// Test hesapları (şifre 123456): admin@koc.com · ayse@koc.com · mehmet@koc.com
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { Button, Card, Input, Loading } from '../../components';

const ROLE_LABELS = { student: 'Öğrenci', coach: 'Koç', admin: 'Yönetici' };

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(Boolean(localStorage.getItem('token')));

  // Sayfa açıldığında kayıtlı token varsa oturumdaki kullanıcıyı getir
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api
      .get('/auth/me')
      .then((r) => setUser(r.data.kullanici))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setChecking(false));
  }, []);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      localStorage.setItem('token', data.token);
      setUser(data.kullanici);
    } catch (err) {
      setError(err.response?.data?.hata || 'Sunucuya ulaşılamadı');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setForm({ email: '', password: '' });
  };

  if (checking) {
    return <Loading text="Oturum kontrol ediliyor..." />;
  }

  if (user) {
    return (
      <div style={{ maxWidth: 420, margin: '36px auto' }}>
        <Card
          title={`👋 Hoş geldin, ${user.name}`}
          action={<span className="badge">{ROLE_LABELS[user.role] || user.role}</span>}
        >
          <p>
            <b>E-posta:</b> {user.email}
          </p>
          <div className="flex" style={{ marginTop: 16 }}>
            <Button variant="primary" onClick={() => navigate('/')} style={{ flex: 1 }}>
              Ana Panele Git
            </Button>
            <Button variant="danger" onClick={logout}>
              Çıkış Yap
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 420, margin: '36px auto' }}>
      <Card title="🔐 Giriş Yap" subtitle="Öğrenci Koçluk ve Gelişim Platformu">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={onSubmit}>
          <Input
            label="E-posta"
            type="email"
            name="email"
            placeholder="ornek@koc.com"
            value={form.email}
            onChange={onChange}
            required
            autoFocus
          />
          <Input
            label="Şifre"
            type="password"
            name="password"
            placeholder="••••••"
            value={form.password}
            onChange={onChange}
            required
          />
          <Button type="submit" variant="primary" loading={loading} style={{ width: '100%' }}>
            Giriş Yap
          </Button>
        </form>

        <p style={{ marginTop: 14, marginBottom: 0 }}>
          Hesabın yok mu? <Link to="/register">Kayıt ol</Link>
        </p>

        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
          <small className="text-muted">
            <b>Test hesapları (şifre: 123456):</b>
            <br />
            Öğrenci: mehmet@koc.com · Koç: ayse@koc.com · Admin: admin@koc.com
          </small>
        </div>
      </Card>
    </div>
  );
}