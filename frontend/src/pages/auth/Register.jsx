// Sorumlu: Kerem (mantık) + Kenan (görünüm)
// Kayıt sonrası kullanıcı otomatik giriş yapmış olur ve paneline yönlendirilir.
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import { homePathFor, useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components';
import AuthShell from './AuthShell';

// Backend'deki kuralla aynı (auth.service.js → validateName)
const NAME_MIN = 2;
const NAME_MAX = 100;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password2: '',
    role: params.get('rol') === 'coach' ? 'coach' : 'student',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const name = form.name.trim();
    if (name.length < NAME_MIN || name.length > NAME_MAX) {
      setError(`Ad ${NAME_MIN}–${NAME_MAX} karakter arasında olmalıdır`);
      return;
    }
    if (form.password !== form.password2) {
      setError('Şifreler birbiriyle aynı değil');
      return;
    }
    setLoading(true);
    try {
      const { password2, ...rest } = form;
      // E-posta büyük/küçük harf duyarsız: "Ali@Koc.com" ile "ali@koc.com" aynı hesap
      const user = await register({ ...rest, name, email: form.email.trim().toLowerCase() });
      navigate(homePathFor(user), { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Kayıt oluşturulamadı'));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Hesap oluştur" subtitle="Bir dakikada kayıt ol, hemen kullanmaya başla.">
      {error && <div className="alert alert-error">{error}</div>}

      <div className="role-switch" role="radiogroup" aria-label="Hesap türü">
        {[
          ['student', '🎒 Öğrenciyim'],
          ['coach', '🧑‍🏫 Koçum'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={form.role === value}
            className={form.role === value ? 'active' : ''}
            onClick={() => setForm({ ...form, role: value })}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit}>
        <Input
          label="Ad Soyad"
          name="name"
          autoComplete="name"
          placeholder="Adın Soyadın"
          value={form.name}
          onChange={onChange}
          minLength={NAME_MIN}
          maxLength={NAME_MAX}
          required
          autoFocus
        />
        <Input
          label="E-posta"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="ornek@koc.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value.toLowerCase() })}
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <Input
          label="Şifre (en az 6 karakter)"
          type="password"
          name="password"
          autoComplete="new-password"
          placeholder="••••••"
          value={form.password}
          onChange={onChange}
          minLength={6}
          required
        />
        <Input
          label="Şifre (tekrar)"
          id="password2"
          type="password"
          name="password2"
          autoComplete="new-password"
          placeholder="••••••"
          value={form.password2}
          onChange={onChange}
          minLength={6}
          required
        />

        <Button type="submit" variant="primary" loading={loading} style={{ width: '100%' }}>
          {form.role === 'coach' ? 'Koç Hesabı Oluştur' : 'Öğrenci Hesabı Oluştur'}
        </Button>
      </form>

      <p className="auth-switch">
        Zaten hesabın var mı? <Link to="/login">Giriş yap</Link>
      </p>
    </AuthShell>
  );
}
