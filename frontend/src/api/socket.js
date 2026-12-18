// Sorumlu: Emir Ali — Socket.IO bağlantısı (sohbet + bildirim + force-logout)
import { io } from 'socket.io-client';
import { AUTH_LOGOUT_EVENT } from './client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const socket = io(API_URL, {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
});

// E4: Yönetici kullanıcıyı engellediğinde sunucu force-logout gönderir -> anında çıkış
socket.on('force-logout', () => {
  disconnectUserSocket();
  window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
});

// Sunucu JWT'yi reddederse bağlantıyı temizle
socket.on('connect_error', (err) => {
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('askıya') || msg.includes('geçersiz') || msg.includes('süresi dolmuş')) {
    disconnectUserSocket();
  }
});

/**
 * JWT token ile Socket.IO bağlantısını başlatır.
 * Sunucu token'ı doğrular ve kullanıcıyı kendi user:<id> odasına otomatik dahil eder.
 */
export function connectUserSocket() {
  const token = localStorage.getItem('token');
  if (!token) {
    disconnectUserSocket();
    return;
  }

  const tokenChanged = socket.auth?.token && socket.auth.token !== token;
  socket.auth = { token };

  if (tokenChanged && socket.connected) {
    socket.disconnect();
  }

  if (!socket.connected) {
    socket.connect();
  }
}

export function disconnectUserSocket() {
  socket.auth = {};
  if (socket.connected || socket.active) {
    socket.disconnect();
  }
}
