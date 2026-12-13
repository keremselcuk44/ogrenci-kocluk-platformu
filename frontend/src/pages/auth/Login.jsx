// Sorumlu: Kerem (mantık) + Kenan (görünüm)
// Giriş: e-posta + şifre → AuthContext.login → token + kullanıcı localStorage'a kaydedilir.
// Korumalı bir sayfadan yönlendirildiyse giriş sonrası o sayfaya geri dönülür.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import { homePathFor, useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components';
import AuthShell from './AuthShell';

// Seed verisindeki demo hesaplar (şifre: 123456) — teslimden önce kaldırılabilir
const DEMO_ACCOUNTS = [
  { label: 'Öğrenci', email: 'mehmet@koc.com' },
  { label: 'Koç', email: 'ayse@koc.com' },
  { label: 'Yönetici', email: 'admin@koc.com' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(from || homePathFor(user), { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Giriş yapılamadı'));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Tekrar hoş geldin 👋" subtitle="Hesabına giriş yap ve kaldığın yerden devam et.">
      {from && !error && <div className="alert">Bu sayfayı görmek için giriş yapmalısın.</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={onSubmit}>
        <Input
          label="E-posta"
          type="email"
          name="email"
          autoComplete="email"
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
          autoComplete="current-password"
          placeholder="••••••"
          value={form.password}
          onChange={onChange}
          required
        />
        <Button type="submit" variant="primary" loading={loading} style={{ width: '100%' }}>
          Giriş Yap
        </Button>
      </form>

      <p className="auth-switch">
        Hesabın yok mu? <Link to="/register">Ücretsiz kayıt ol</Link>
      </p>

      <div className="demo-accounts">
        <small className="text-muted">Demo hesapla dene (şifre: 123456)</small>
        <div className="flex" style={{ flexWrap: 'wrap', marginTop: 6 }}>
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              className="chip"
              onClick={() => setForm({ email: a.email, password: '123456' })}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
