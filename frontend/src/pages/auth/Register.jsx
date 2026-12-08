// Sorumlu: Kerem (mantık) + Kenan (görünüm)
// Kayıt: ad + e-posta + şifre + rol → POST /api/auth/register → token kaydedilir, giriş yapılmış olur.
// Not: Yalnızca öğrenci ve koç olarak kayıt olunabilir; admin hesabı seed ile gelir.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';

const field = { display: 'block', width: '100%', padding: 8, margin: '4px 0 12px', borderRadius: 6, border: '1px solid #ccc' };
const button = { width: '100%', padding: 10, border: 0, borderRadius: 6, background: '#4a90d9', color: '#fff', cursor: 'pointer' };

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      localStorage.setItem('token', data.token);
      navigate('/login'); // giriş sayfası token'ı görüp "Hoş geldin" ekranını gösterir
    } catch (err) {
      setError(err.response?.data?.hata || 'Sunucuya ulaşılamadı');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 380 }}>
      <h2>📝 Kayıt Ol</h2>
      <form onSubmit={onSubmit}>
        <label>Ad Soyad
          <input style={field} name="name" value={form.name} onChange={onChange} required autoFocus />
        </label>
        <label>E-posta
          <input style={field} type="email" name="email" value={form.email} onChange={onChange} required />
        </label>
        <label>Şifre (en az 6 karakter)
          <input style={field} type="password" name="password" value={form.password} onChange={onChange} minLength={6} required />
        </label>
        <label>Hesap türü
          <select style={field} name="role" value={form.role} onChange={onChange}>
            <option value="student">Öğrenci</option>
            <option value="coach">Koç</option>
          </select>
        </label>
        {error && <p style={{ color: '#d9534f' }}>{error}</p>}
        <button style={button} type="submit" disabled={loading}>{loading ? 'Kaydediliyor...' : 'Kayıt Ol'}</button>
      </form>
      <p style={{ marginTop: 14 }}>Zaten hesabın var mı? <Link to="/login">Giriş yap</Link></p>
    </div>
  );
}
