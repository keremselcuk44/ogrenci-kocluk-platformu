// Sorumlu: Kerem (mantık) + Kenan (görünüm)
// Giriş: e-posta + şifre → POST /api/auth/login → token localStorage'a kaydedilir.
// api/client.js bu token'ı sonraki tüm isteklere otomatik ekler (Authorization: Bearer ...).
// Test hesapları (şifre 123456): admin@koc.com · ayse@koc.com · mehmet@koc.com
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';

const ROLE_LABELS = { student: 'Öğrenci', coach: 'Koç', admin: 'Yönetici' };
const field = { display: 'block', width: '100%', padding: 8, margin: '4px 0 12px', borderRadius: 6, border: '1px solid #ccc' };
const button = { width: '100%', padding: 10, border: 0, borderRadius: 6, background: '#4a90d9', color: '#fff', cursor: 'pointer' };

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Sayfa açıldığında kayıtlı token varsa oturumdaki kullanıcıyı getir
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api.get('/auth/me')
      .then((r) => setUser(r.data.kullanici))
      .catch(() => localStorage.removeItem('token')); // süresi dolmuş / geçersiz token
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

  if (user) {
    return (
      <div className="card" style={{ maxWidth: 380 }}>
        <h2>👋 Hoş geldin, {user.name}</h2>
        <p><b>E-posta:</b> {user.email}</p>
        <p><b>Rol:</b> {ROLE_LABELS[user.role] || user.role}</p>
        <button style={{ ...button, background: '#d9534f' }} onClick={logout}>Çıkış Yap</button>
      </div>
    );
  }

  return (
    <div className="card" style={{ maxWidth: 380 }}>
      <h2>🔐 Giriş Yap</h2>
      <form onSubmit={onSubmit}>
        <label>E-posta
          <input style={field} type="email" name="email" value={form.email} onChange={onChange} required autoFocus />
        </label>
        <label>Şifre
          <input style={field} type="password" name="password" value={form.password} onChange={onChange} required />
        </label>
        {error && <p style={{ color: '#d9534f' }}>{error}</p>}
        <button style={button} type="submit" disabled={loading}>{loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}</button>
      </form>
      <p style={{ marginTop: 14 }}>Hesabın yok mu? <Link to="/register">Kayıt ol</Link></p>
    </div>
  );
}
