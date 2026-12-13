// Ortak API istemcisi — tüm sayfalar backend'e buradan istek atar.
// Kullanım:  import api from '../../api/client';  const { data } = await api.get('/listings');
import axios from 'axios';

// Oturum süresi dolunca AuthContext bu olayı dinleyip kullanıcıyı çıkış yaptırır
export const AUTH_LOGOUT_EVENT = 'auth:logout';

const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token gönderilmiş ama sunucu 401 döndüyse oturum geçersizdir (süresi doldu / hesap kapandı).
// Giriş formundaki "şifre hatalı" 401'i token olmadan gittiği için burayı tetiklemez.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const sentToken = Boolean(err.config?.headers?.Authorization);
    if (err.response?.status === 401 && sentToken) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
    }
    return Promise.reject(err);
  }
);

// Hata nesnesinden kullanıcıya gösterilecek Türkçe mesajı çıkarır
export function errorMessage(err, fallback = 'Bir hata oluştu') {
  if (!err?.response) return 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.';
  return err.response.data?.hata || fallback;
}

export default api;
