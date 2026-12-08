// Sorumlu: Emir Ali — Bildirim Zili (🔔) + Okunmamış Sayısı + Anlık Toast (Observer Arayüzü)
// Not: Ortak App.jsx dosyası (Kenan) ile anlaşıldığında bu bileşen doğrudan yan menüye de eklenebilir.
import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../../api/client';
import { connectUserSocket, getStoredUser, socket } from '../../api/socket';
import './NotificationCenter.css';

const TYPE_META = {
  talep: { icon: '📋', label: 'Talep' },
  deneme: { icon: '📊', label: 'Deneme' },
  odeme: { icon: '💳', label: 'Ödeme' },
  mesaj: { icon: '💬', label: 'Yeni Mesaj' },
  sistem: { icon: '🛡️', label: 'Sistem' },
  genel: { icon: '🔔', label: 'Bildirim' },
};

function formatTime(iso) {
  if (!iso) return 'Şimdi';
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function NotificationToast({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="notif-toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const meta = TYPE_META[toast.type] || TYPE_META.genel;
        return (
          <div className="notif-toast" key={toast.toastId}>
            <span style={{ fontSize: 18 }}>{meta.icon}</span>
            <div className="notif-toast-content">
              <div className="notif-toast-title">{meta.label}</div>
              <div>{toast.message}</div>
            </div>
            <button
              type="button"
              className="notif-toast-close"
              onClick={() => onDismiss(toast.toastId)}
              aria-label="Bildirimi kapat"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default function NotificationCenter({ userId: propUserId = null, placement = 'header' }) {
  const storedUser = getStoredUser();
  const userId = propUserId ?? storedUser?.id ?? null;

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  const dismissToast = useCallback((toastId) => {
    setToasts((prev) => prev.filter((t) => t.toastId !== toastId));
  }, []);

  const pushToast = useCallback(
    (notif) => {
      const toastId = `${notif.id || Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry = {
        toastId,
        type: notif.type || notif.tip || 'genel',
        message: notif.message || notif.mesaj || 'Yeni bildiriminiz var',
      };
      setToasts((prev) => [...prev.slice(-3), entry]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.toastId !== toastId));
      }, 5000);
    },
    []
  );

  const fetchNotifications = useCallback(async () => {
    if (!localStorage.getItem('token')) return;
    setLoading(true);
    try {
      const { data } = await api.get('/notifications/me');
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(Number(data.unreadCount) || 0);
    } catch {
      // Giriş yapılmamışsa veya API erişilemiyorsa sessiz geç
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications, userId]);

  useEffect(() => {
    if (userId) {
      connectUserSocket(userId);
    }

    const handleNotification = (incoming) => {
      const normalized = {
        id: incoming.id || Date.now(),
        type: incoming.type || incoming.tip || 'genel',
        message: incoming.message || incoming.mesaj || '',
        is_read: false,
        created_at: incoming.created_at || new Date().toISOString(),
      };

      setNotifications((prev) => {
        if (prev.some((n) => n.id === normalized.id)) return prev;
        return [normalized, ...prev].slice(0, 50);
      });
      setUnreadCount((prev) => prev + 1);
      pushToast(normalized);
    };

    socket.on('notification', handleNotification);
    return () => {
      socket.off('notification', handleNotification);
    };
  }, [userId, pushToast]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleMarkAsRead = async (notif) => {
    if (notif.is_read) return;

    setNotifications((prev) =>
      prev.map((item) => (item.id === notif.id ? { ...item, is_read: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    if (localStorage.getItem('token') && Number.isInteger(Number(notif.id))) {
      try {
        const { data } = await api.patch(`/notifications/${notif.id}/read`);
        if (typeof data.unreadCount === 'number') {
          setUnreadCount(data.unreadCount);
        }
      } catch {
        // Sunucu hatasında mevcut durumu koru
      }
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
    setUnreadCount(0);

    if (localStorage.getItem('token')) {
      try {
        await api.patch('/notifications/read-all');
      } catch {
        // Sessiz geç
      }
    }
  };

  const triggerTestEvent = async (eventName) => {
    if (!localStorage.getItem('token')) {
      pushToast({
        type: eventName === 'EXAM_ADDED' ? 'deneme' : 'talep',
        message:
          eventName === 'EXAM_ADDED'
            ? '[Demo] Mehmet Öğrenci yeni deneme sonucu ekledi.'
            : '[Demo] Talebinizin durumu güncellendi: Onaylandı',
      });
      setUnreadCount((prev) => prev + 1);
      return;
    }

    try {
      await api.post('/notifications/test-event', { event: eventName });
    } catch {
      pushToast({ type: 'sistem', message: 'Test olayı tetiklenemedi (giriş gerekli).' });
    }
  };

  return (
    <>
      <div className={`notif-wrapper ${placement}`} ref={dropdownRef}>
        <button
          type="button"
          className="notif-bell-btn"
          onClick={() => {
            setOpen((prev) => !prev);
            if (!open) fetchNotifications();
          }}
          aria-label="Bildirimleri aç"
        >
          <span className="notif-bell-label">
            <span>🔔</span>
            <span>Bildirimler</span>
          </span>
          {unreadCount > 0 && <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
        </button>

        {open && (
          <div className="notif-dropdown">
            <div className="notif-dropdown-header">
              <h4>Bildirimler ({unreadCount} okunmamış)</h4>
              {unreadCount > 0 && (
                <button type="button" className="notif-mark-all-btn" onClick={handleMarkAllRead}>
                  Tümünü okundu yap
                </button>
              )}
            </div>

            <div className="notif-list">
              {loading && notifications.length === 0 ? (
                <div className="notif-empty">Bildirimler yükleniyor...</div>
              ) : notifications.length === 0 ? (
                <div className="notif-empty">Henüz bildiriminiz bulunmuyor.</div>
              ) : (
                notifications.map((notif) => {
                  const meta = TYPE_META[notif.type] || TYPE_META.genel;
                  return (
                    <div
                      key={notif.id}
                      className={`notif-item ${notif.is_read ? '' : 'unread'}`}
                      onClick={() => handleMarkAsRead(notif)}
                    >
                      <span className="notif-item-icon">{meta.icon}</span>
                      <div className="notif-item-body">
                        <div className="notif-item-msg">{notif.message}</div>
                        <div className="notif-item-meta">
                          <span>{meta.label}</span>
                          <span>{formatTime(notif.created_at)}</span>
                        </div>
                      </div>
                      {!notif.is_read && <span className="notif-unread-dot" />}
                    </div>
                  );
                })
              )}
            </div>

            <div className="notif-test-bar">
              <button
                type="button"
                className="notif-test-btn"
                onClick={() => triggerTestEvent('REQUEST_STATUS_CHANGED')}
              >
                Test: Talep Onayı
              </button>
              <button
                type="button"
                className="notif-test-btn"
                onClick={() => triggerTestEvent('EXAM_ADDED')}
              >
                Test: Yeni Deneme
              </button>
              <button
                type="button"
                className="notif-test-btn"
                onClick={() => triggerTestEvent('PAYMENT_COMPLETED')}
              >
                Test: Ödeme
              </button>
            </div>
          </div>
        )}
      </div>

      <NotificationToast toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
