// Sorumlu: Kerem — Uygulama genelinde oturum yönetimi (AuthContext)
// Tüm sayfalar giriş yapan kullanıcıyı buradan okur:
//   import { useAuth } from '../../context/AuthContext';
//   const { user, isAuthenticated, login, logout, hasRole } = useAuth();
//
// Token ve kullanıcı localStorage'da tutulur ('token', 'user'):
//   - api/client.js token'ı her isteğe ekler
//   - api/socket.js getStoredUser() ile kullanıcıyı okur
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { AUTH_LOGOUT_EVENT } from '../api/client';
import { disconnectUserSocket } from '../api/socket';

const AuthContext = createContext(null);

export const ROLE_LABELS = { student: 'Öğrenci', coach: 'Koç', admin: 'Yönetici' };

function readStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(token, user) {
  if (token) localStorage.setItem('token', token);
  if (user) localStorage.setItem('user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (localStorage.getItem('token') ? readStoredUser() : null));
  // Token varsa sunucudan doğrulanana kadar "yükleniyor" kabul edilir
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  const logout = useCallback(() => {
    clearSession();
    disconnectUserSocket();
    setUser(null);
  }, []);

  // Sayfa ilk açıldığında token hâlâ geçerli mi? (süresi dolmuş / hesap askıya alınmış olabilir)
  const refresh = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      saveSession(null, data.kullanici);
      setUser(data.kullanici);
      return data.kullanici;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => { refresh(); }, [refresh]);

  // api/client.js 401 alınca bu olayı yayınlar → oturumu kapat
  useEffect(() => {
    const onForcedLogout = () => logout();
    window.addEventListener(AUTH_LOGOUT_EVENT, onForcedLogout);
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, onForcedLogout);
  }, [logout]);

  // Başka sekmede çıkış/giriş yapılırsa bu sekme de güncellensin
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'token' || e.key === 'user') {
        setUser(localStorage.getItem('token') ? readStoredUser() : null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    saveSession(data.token, data.kullanici);
    setUser(data.kullanici);
    return data.kullanici;
  }, []);

  const register = useCallback(async (form) => {
    const { data } = await api.post('/auth/register', form);
    saveSession(data.token, data.kullanici);
    setUser(data.kullanici);
    return data.kullanici;
  }, []);

  // Profil sayfasından ad değişince menüdeki ad da güncellensin
  const updateUser = useCallback((next) => {
    saveSession(null, next);
    setUser(next);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
      login,
      register,
      logout,
      refresh,
      updateUser,
    }),
    [user, loading, login, register, logout, refresh, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, <AuthProvider> içinde kullanılmalı');
  return ctx;
}

// Kullanıcının rolüne göre giriş sonrası açılacak ilk sayfa
export function homePathFor(user) {
  if (!user) return '/';
  if (user.role === 'admin') return '/admin';
  return '/panel';
}
