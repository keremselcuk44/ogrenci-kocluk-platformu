// Sorumlu: Kerem — Profil sayfası (bilgileri görüntüleme, ad ve şifre değiştirme)
import { useState } from 'react';
import api, { errorMessage } from '../../api/client';
import { ROLE_LABELS, useAuth } from '../../context/AuthContext';
import { Button, Card, Input } from '../../components';

export default function Profile() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [profileMsg, setProfileMsg] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', newPassword2: '' });
  const [pwMsg, setPwMsg] = useState(null);
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/me', { name });
      updateUser(data.kullanici);
      setProfileMsg({ ok: true, text: 'Bilgileriniz güncellendi' });
    } catch (err) {
      setProfileMsg({ ok: false, text: errorMessage(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    if (pw.newPassword !== pw.newPassword2) {
      setPwMsg({ ok: false, text: 'Yeni şifreler birbiriyle aynı değil' });
      return;
    }
    setSavingPw(true);
    try {
      const { data } = await api.patch('/auth/password', {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      setPw({ currentPassword: '', newPassword: '', newPassword2: '' });
      setPwMsg({ ok: true, text: data.mesaj });
    } catch (err) {
      setPwMsg({ ok: false, text: errorMessage(err) });
    } finally {
      setSavingPw(false);
    }
  };

  const onPw = (e) => setPw({ ...pw, [e.target.name]: e.target.value });

  return (
    <div>
      <h1>Profilim</h1>
      <div className="grid grid-2">
        <Card title="Hesap Bilgileri" action={<span className="badge">{ROLE_LABELS[user.role]}</span>}>
          {profileMsg && (
            <div className={`alert ${profileMsg.ok ? 'alert-success' : 'alert-error'}`}>{profileMsg.text}</div>
          )}
          <form onSubmit={saveProfile}>
            <Input label="Ad Soyad" id="profile-name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input label="E-posta" id="profile-email" value={user.email} disabled />
            <Button type="submit" loading={savingProfile} disabled={name.trim() === user.name}>
              Kaydet
            </Button>
          </form>
        </Card>

        <Card title="Şifre Değiştir">
          {pwMsg && <div className={`alert ${pwMsg.ok ? 'alert-success' : 'alert-error'}`}>{pwMsg.text}</div>}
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
