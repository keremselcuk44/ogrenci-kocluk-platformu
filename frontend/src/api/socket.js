// Sorumlu: Emir Ali — Socket.IO bağlantısı (sohbet + bildirim)
import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const socket = io(API_URL, {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
});

let activeUserId = null;

socket.on('connect', () => {
  if (activeUserId) {
    socket.emit('join', activeUserId);
  }
});

/**
 * Socket.IO bağlantısını başlatır ve kullanıcıyı kendi odasına (user:<id>) dahil eder.
 */
export function connectUserSocket(userId) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return;

  activeUserId = uid;
  const token = localStorage.getItem('token');
  if (token) {
    socket.auth = { token };
  }

  if (!socket.connected) {
    socket.connect();
  } else {
    socket.emit('join', uid);
  }
}

export function disconnectUserSocket() {
  activeUserId = null;
  if (socket.connected) {
    socket.disconnect();
  }
}

/**
 * localStorage içindeki user nesnesinden veya JWT payload'ından aktif kullanıcıyı okur.
 */
export function getStoredUser() {
  try {
    const rawUser = localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed && (parsed.id || parsed.userId)) {
        return {
          id: Number(parsed.id ?? parsed.userId),
          name: parsed.name || parsed.email || `Kullanıcı #${parsed.id ?? parsed.userId}`,
          email: parsed.email || '',
          role: parsed.role || 'student',
        };
      }
    }
  } catch {
    // Bozuk JSON varsa JWT'den okumayı dene
  }

  try {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join('')
    );
    const payload = JSON.parse(json);
    const id = Number(payload.id ?? payload.userId ?? payload.sub);
    if (!Number.isInteger(id) || id <= 0) return null;
    return {
      id,
      name: payload.name || payload.email || `Kullanıcı #${id}`,
      email: payload.email || '',
      role: payload.role || 'student',
    };
  } catch {
    return null;
  }
}
