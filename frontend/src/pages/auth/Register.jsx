// Sorumlu: Kerem (mantık) + Kenan (görünüm)
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { Button, Card, Input } from '../../components';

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
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.hata || 'Sunucuya ulaşılamadı');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 420, margin: '36px auto' }}>
      <Card title="📝 Kayıt Ol" subtitle="Yeni öğrenci veya koç hesabı oluştur">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={onSubmit}>
          <Input
            label="Ad Soyad"
            name="name"
            placeholder="Adın Soyadın"
            value={form.name}
            onChange={onChange}
            required
            autoFocus
          />
          <Input
            label="E-posta"
            type="email"
            name="email"
            placeholder="ornek@koc.com"
            value={form.email}
            onChange={onChange}
            required
          />
          <Input
            label="Şifre (en az 6 karakter)"
            type="password"
            name="password"
            placeholder="••••••"
            value={form.password}
            onChange={onChange}
            minLength={6}
            required
          />
          <Input label="Hesap Türü" as="select" name="role" value={form.role} onChange={onChange}>
            <option value="student">Öğrenci</option>
            <option value="coach">Koç</option>
          </Input>

          <Button type="submit" variant="primary" loading={loading} style={{ width: '100%' }}>
            Kayıt Ol
          </Button>
        </form>

        <p style={{ marginTop: 14, marginBottom: 0 }}>
          Zaten hesabın var mı? <Link to="/login">Giriş yap</Link>
        </p>
      </Card>
    </div>
  );
}