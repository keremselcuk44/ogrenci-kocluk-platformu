// Ortak API istemcisi — tüm sayfalar backend'e buradan istek atar.
// Kullanım:  import api from '../../api/client';  const { data } = await api.get('/listings');
import axios from 'axios';

const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
