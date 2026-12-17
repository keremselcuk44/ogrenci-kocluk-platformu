// Sorumlu: Kerem — Profil sayfası (bilgileri görüntüleme, ad ve şifre değiştirme)
import { useState } from 'react';
import api, { errorMessage } from '../../api/client';
import { ROLE_LABELS, useAuth } from '../../context/AuthContext';
import { Button, Card, Input, PageHeader, useToast } from '../../components';

// Backend'deki kuralla aynı (auth.service.js → validateName)
const NAME_MIN = 2;
const NAME_MAX = 100;

export default function Profile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', newPassword2: '' });
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    const trimmed = name.trim();
    if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX) {
      setProfileError(`Ad ${NAME_MIN}–${NAME_MAX} karakter arasında olmalıdır`);
      return;
    }
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/me', { name: trimmed });
      updateUser(data.kullanici);
      setName(data.kullanici.name);
      toast.success('Bilgileriniz güncellendi');
    } catch (err) {
      setProfileError(errorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (pw.newPassword !== pw.newPassword2) {
      setPwError('Yeni şifreler birbiriyle aynı değil');
      return;
    }
    setSavingPw(true);
    try {
      const { data } = await api.patch('/auth/password', {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      setPw({ currentPassword: '', newPassword: '', newPassword2: '' });
      toast.success(data.mesaj);
    } catch (err) {
      setPwError(errorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  const onPw = (e) => setPw({ ...pw, [e.target.name]: e.target.value });

  return (
    <div>
      <PageHeader title="Profilim" description="Hesap bilgilerini ve şifreni buradan güncelleyebilirsin." />
      <div className="grid grid-2">
        <Card title="Hesap Bilgileri" action={<span className="badge">{ROLE_LABELS[user.role]}</span>}>
          {profileError && <div className="alert alert-error">{profileError}</div>}
          <form onSubmit={saveProfile}>
            <Input label="Ad Soyad" id="profile-name" value={name} onChange={(e) => setName(e.target.value)}
              minLength={NAME_MIN} maxLength={NAME_MAX} required />
            <Input label="E-posta" id="profile-email" value={user.email} disabled />
            <Button type="submit" loading={savingProfile} disabled={name.trim() === user.name}>
              Kaydet
            </Button>
          </form>
        </Card>

        <Card title="Şifre Değiştir">
          {pwError && <div className="alert alert-error">{pwError}</div>}
          <form onSubmit={savePassword}>
            <Input label="Mevcut Şifre" id="pw-current" type="password" name="currentPassword"
              autoComplete="current-password" value={pw.currentPassword} onChange={onPw} required />
            <Input label="Yeni Şifre" id="pw-new" type="password" name="newPassword"
              autoComplete="new-password" minLength={6} value={pw.newPassword} onChange={onPw} required />
            <Input label="Yeni Şifre (tekrar)" id="pw-new2" type="password" name="newPassword2"
              autoComplete="new-password" minLength={6} value={pw.newPassword2} onChange={onPw} required />
            <Button type="submit" loading={savingPw}>Şifreyi Güncelle</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
