// Sorumlu: Emir Ali — Bildirim Zili (🔔) + Okunmamış Sayısı + Anlık Toast + Sayfa Yönlendirme
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { connectUserSocket, socket } from '../../api/socket';
import { useAuth } from '../../context/AuthContext';
import './NotificationCenter.css';

const TYPE_META = {
  talep: { icon: '📋', label: 'Talep', defaultLink: '/requests' },
  deneme: { icon: '📊', label: 'Deneme', defaultLink: '/exams' },
  odeme: { icon: '💳', label: 'Ödeme', defaultLink: '/requests' },
  gorev: { icon: '✅', label: 'Görev', defaultLink: '/plan' },
  mesaj: { icon: '💬', label: 'Yeni Mesaj', defaultLink: '/chat' },
  sistem: { icon: '🛡️', label: 'Sistem', defaultLink: '/profile' },
  genel: { icon: '🔔', label: 'Bildirim', defaultLink: '/panel' },
};

function resolveLink(notif) {
  if (notif?.link) return notif.link;
  const meta = TYPE_META[notif?.type || notif?.tip] || TYPE_META.genel;
  return meta.defaultLink;
}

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

export function NotificationToast({ toasts, onDismiss, onSelect }) {
  if (!toasts.length) return null;

  return (
    <div className="notif-toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const meta = TYPE_META[toast.type] || TYPE_META.genel;
        return (
          <div
            className="notif-toast clickable"
            key={toast.toastId}
            onClick={() => onSelect?.(toast)}
          >
            <span style={{ fontSize: 18 }}>{meta.icon}</span>
            <div className="notif-toast-content">
              <div className="notif-toast-title">{meta.label}</div>
              <div>{toast.message}</div>
            </div>
            <button
              type="button"
              className="notif-toast-close"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss(toast.toastId);
              }}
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

export default function NotificationCenter({ placement = 'header' }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);
  locationRef.current = location;

  const [open, setOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);
  const portalRef = useRef(null);

  const computeDropdownPosition = useCallback(() => {
    const triggerEl = dropdownRef.current;
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (vw <= 780) {
      setDropdownStyle({
        position: 'fixed',
        left: 12,
        right: 12,
        bottom: 16,
        top: 'auto',
        width: 'auto',
        maxWidth: 'calc(100vw - 24px)',
      });
      return;
    }

    if (placement === 'sidebar') {
      const panelWidth = 360;
      const left = Math.min(rect.right + 12, Math.max(12, vw - panelWidth - 12));
      const bottom = Math.max(12, vh - rect.bottom);
      setDropdownStyle({
        position: 'fixed',
        left,
        bottom,
        top: 'auto',
        right: 'auto',
        width: panelWidth,
      });
      return;
    }

    setDropdownStyle({
      position: 'fixed',
      top: rect.bottom + 8,
      right: Math.max(12, vw - rect.right),
      left: 'auto',
      bottom: 'auto',
      width: 360,
    });
  }, [placement]);

  const dismissToast = useCallback((toastId) => {
    setToasts((prev) => prev.filter((t) => t.toastId !== toastId));
  }, []);

  const pushToast = useCallback((notif) => {
    const toastId = `${notif.id || Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const entry = {
      toastId,
      id: notif.id,
      type: notif.type || notif.tip || 'genel',
      message: notif.message || notif.mesaj || 'Yeni bildiriminiz var',
      link: resolveLink(notif),
    };
    setToasts((prev) => [...prev.slice(-3), entry]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.toastId !== toastId));
    }, 5000);
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const { data } = await api.get('/notifications/me');
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(Number(data.unreadCount) || 0);
    } catch {
      // 401 durumunda client.js oturumu kapatır
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && user?.id) {
      fetchNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [isAuthenticated, user?.id, fetchNotifications]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return undefined;

    connectUserSocket();

    const handleNotification = (incoming) => {
      const notifType = incoming.type || incoming.tip || 'genel';
      const targetLink = resolveLink(incoming);
      const currentUrl = `${locationRef.current.pathname}${locationRef.current.search}`;

      // Kullanıcı şu an görünür sekmede tam o kişinin sohbet ekranındaysa rozet/toast gösterme
      const isViewingSameChat =
        document.visibilityState === 'visible' &&
        notifType === 'mesaj' &&
        targetLink === currentUrl;

      const normalized = {
        id: incoming.id || Date.now(),
        type: notifType,
        message: incoming.message || incoming.mesaj || '',
        link: targetLink,
        is_read: isViewingSameChat,
        created_at: incoming.created_at || new Date().toISOString(),
      };

      setNotifications((prev) => {
        if (prev.some((n) => n.id === normalized.id)) return prev;
        return [normalized, ...prev].slice(0, 50);
      });

      if (!isViewingSameChat) {
        setUnreadCount((prev) => prev + 1);
        pushToast(normalized);
      }
    };

    const handleSync = ({ type, unreadCount: serverUnread } = {}) => {
      if (type) {
        setNotifications((prev) =>
          prev.map((item) => (item.type === type ? { ...item, is_read: true } : item))
        );
      }
      if (typeof serverUnread === 'number') {
        setUnreadCount(serverUnread);
      }
    };

    socket.on('notification', handleNotification);
    socket.on('notifications:sync', handleSync);
    return () => {
      socket.off('notification', handleNotification);
      socket.off('notifications:sync', handleSync);
    };
  }, [isAuthenticated, user?.id, pushToast]);

  useEffect(() => {
    if (!open) return undefined;
    computeDropdownPosition();

    const handleOutsideClick = (e) => {
      const inTrigger = dropdownRef.current && dropdownRef.current.contains(e.target);
      const inPortal = portalRef.current && portalRef.current.contains(e.target);
      if (!inTrigger && !inPortal) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('resize', computeDropdownPosition);
    window.addEventListener('scroll', computeDropdownPosition, true);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('resize', computeDropdownPosition);
      window.removeEventListener('scroll', computeDropdownPosition, true);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open, computeDropdownPosition]);

  const markReadById = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, is_read: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    if (Number.isInteger(Number(id))) {
      try {
        const { data } = await api.patch(`/notifications/${id}/read`);
        if (typeof data.unreadCount === 'number') {
          setUnreadCount(data.unreadCount);
        }
      } catch {
        // Sunucu hatasında mevcut durumu koru
      }
    }
  }, []);

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      await markReadById(notif.id);
    }
    setOpen(false);
    const target = resolveLink(notif);
    if (target) {
      navigate(target);
    }
  };

  const handleToastSelect = async (toast) => {
    dismissToast(toast.toastId);
    if (toast.id) {
      await markReadById(toast.id);
    }
    if (toast.link) {
      navigate(toast.link);
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
    setUnreadCount(0);

    try {
      await api.patch('/notifications/read-all');
    } catch {
      // Sessiz geç
    }
  };

  if (!isAuthenticated) return null;

  const dropdownContent =
    open && dropdownStyle ? (
      <div className="notif-dropdown notif-dropdown-portal" ref={portalRef} style={dropdownStyle}>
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
                  onClick={() => handleNotificationClick(notif)}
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
      </div>
    ) : null;

  return (
    <>
      <div className={`notif-wrapper ${placement}`} ref={dropdownRef}>
        <button
          type="button"
          className="notif-bell-btn"
          onClick={() => {
            setOpen((prev) => {
              const next = !prev;
              if (next) {
                computeDropdownPosition();
                fetchNotifications();
              }
              return next;
            });
          }}
          aria-label="Bildirimleri aç"
        >
          <span className="notif-bell-label">
            <span>🔔</span>
            <span>Bildirimler</span>
          </span>
          {unreadCount > 0 && <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
        </button>
      </div>

      {dropdownContent && createPortal(dropdownContent, document.body)}
      {createPortal(
        <NotificationToast toasts={toasts} onDismiss={dismissToast} onSelect={handleToastSelect} />,
        document.body
      )}
    </>
  );
}
