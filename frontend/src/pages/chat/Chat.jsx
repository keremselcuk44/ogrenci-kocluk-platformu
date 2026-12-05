// Sorumlu: Emir Ali — Anlık Sohbet Ekranı (Socket.IO + Mesaj Geçmişi)
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../../api/client';
import { connectUserSocket, getStoredUser, socket } from '../../api/socket';
import NotificationCenter from './NotificationCenter';
import './Chat.css';

// Veritabanı başlangıç (02_seed.sql) kullanıcıları — oturum henüz açılmadıysa iki sekmede test için kullanılır
const SEED_USERS = [
  { id: 1, name: 'Yönetici', email: 'admin@koc.com', role: 'admin' },
  { id: 2, name: 'Ayşe Koç', email: 'ayse@koc.com', role: 'coach' },
  { id: 3, name: 'Mehmet Öğrenci', email: 'mehmet@koc.com', role: 'student' },
];

const ROLE_LABELS = {
  student: 'Öğrenci',
  coach: 'Koç',
  admin: 'Yönetici',
};

function formatClock(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function getInitials(name) {
  return String(name || '?')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function Chat() {
  const authUser = useMemo(() => getStoredUser(), []);
  const hasToken = Boolean(localStorage.getItem('token'));

  const [demoUserId, setDemoUserId] = useState(3);
  const currentUser = useMemo(() => {
    if (authUser) return authUser;
    return SEED_USERS.find((u) => u.id === demoUserId) || SEED_USERS[2];
  }, [authUser, demoUserId]);

  const [connected, setConnected] = useState(socket.connected);
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [draft, setDraft] = useState('');
  const [typingFrom, setTypingFrom] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);

  // Kişi listesini çek (JWT varsa API'den, yoksa seed kullanıcı listesinden)
  const loadContacts = useCallback(async () => {
    if (hasToken) {
      try {
        const { data } = await api.get('/chat/contacts');
        const list = Array.isArray(data.contacts) ? data.contacts : [];
        setContacts(list);
        if (list.length > 0 && !selectedContact) {
          setSelectedContact(list[0]);
        }
        return;
      } catch {
        // Token geçersizse veya API yanıt vermediyse seed listesine düş
      }
    }

    const fallback = SEED_USERS.filter((u) => u.id !== currentUser.id).map((u) => ({
      ...u,
      last_message: null,
      last_message_at: null,
      unread_count: 0,
    }));
    setContacts(fallback);
    setSelectedContact((prev) => {
      if (prev && fallback.some((c) => c.id === prev.id)) return prev;
      return fallback[0] || null;
    });
  }, [hasToken, currentUser.id, selectedContact]);

  useEffect(() => {
    loadContacts();
  }, [currentUser.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Socket.IO bağlantısı ve join olayı
  useEffect(() => {
    connectUserSocket(currentUser.id);

    const onConnect = () => {
      setConnected(true);
      socket.emit('join', currentUser.id);
    };
    const onDisconnect = () => setConnected(false);

    const onMessage = (incoming) => {
      const fromId = Number(incoming.from ?? incoming.sender_id);
      const toId = Number(incoming.to ?? incoming.receiver_id);
      const text = incoming.text ?? incoming.content ?? '';
      const at = incoming.at ?? incoming.created_at ?? new Date().toISOString();

      const normalized = {
        id: incoming.id || `${fromId}-${Date.now()}`,
        from: fromId,
        to: toId,
        text,
        at,
      };

      // Seçili sohbete aitse mesaj balonlarına ekle (çift mesaj korumalı)
      if (
        selectedContact &&
        ((fromId === selectedContact.id && toId === currentUser.id) ||
          (fromId === currentUser.id && toId === selectedContact.id))
      ) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === normalized.id)) return prev;
          return [...prev, normalized];
        });
      }

      // Sol paneldeki kişi önizlemesini ve okunmamış sayısını güncelle
      const partnerId = fromId === currentUser.id ? toId : fromId;
      setContacts((prev) =>
        prev.map((c) => {
          if (c.id !== partnerId) return c;
          const isCurrentChat = selectedContact && selectedContact.id === partnerId;
          return {
            ...c,
            last_message: text,
            last_message_at: at,
            unread_count:
              fromId !== currentUser.id && !isCurrentChat
                ? (c.unread_count || 0) + 1
                : c.unread_count || 0,
          };
        })
      );
    };

    const onTyping = ({ from, isTyping }) => {
      if (selectedContact && Number(from) === selectedContact.id) {
        setTypingFrom(isTyping ? Number(from) : null);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('message', onMessage);
    socket.on('typing', onTyping);

    if (socket.connected) {
      setConnected(true);
      socket.emit('join', currentUser.id);
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('message', onMessage);
      socket.off('typing', onTyping);
    };
  }, [currentUser.id, selectedContact]);

  // Seçilen kişiyle geçmiş mesajları API'den getir
  useEffect(() => {
    if (!selectedContact) {
      setMessages([]);
      return;
    }

    let cancelled = false;
    setTypingFrom(null);
    setErrorMsg('');

    const loadHistory = async () => {
      if (!hasToken) {
        setMessages([]);
        return;
      }
      setLoadingHistory(true);
      try {
        const { data } = await api.get(`/chat/${selectedContact.id}`);
        if (!cancelled) {
          setMessages(Array.isArray(data.messages) ? data.messages : []);
        }
        await api.patch(`/chat/${selectedContact.id}/read`);
        if (!cancelled) {
          setContacts((prev) =>
            prev.map((c) => (c.id === selectedContact.id ? { ...c, unread_count: 0 } : c))
          );
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err.response?.data?.hata || 'Mesaj geçmişi alınamadı.');
        }
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    };

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [selectedContact?.id, hasToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // Yeni mesaj gelince en alta kaydır
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleDraftChange = (e) => {
    const val = e.target.value;
    setDraft(val);

    if (selectedContact && socket.connected) {
      socket.emit('typing', { to: selectedContact.id, from: currentUser.id, isTyping: true });
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        socket.emit('typing', { to: selectedContact.id, from: currentUser.id, isTyping: false });
      }, 1200);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !selectedContact) return;

    const tempId = `local-${Date.now()}`;
    const optimistic = {
      id: tempId,
      from: currentUser.id,
      to: selectedContact.id,
      text,
      at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimistic]);
    setDraft('');
    setErrorMsg('');

    setContacts((prev) =>
      prev.map((c) =>
        c.id === selectedContact.id
          ? { ...c, last_message: text, last_message_at: optimistic.at }
          : c
      )
    );

    socket.emit('typing', { to: selectedContact.id, from: currentUser.id, isTyping: false });
    socket.emit(
      'message',
      {
        to: selectedContact.id,
        from: currentUser.id,
        senderName: currentUser.name,
        text,
      },
      (ack) => {
        if (ack?.ok && ack.message) {
          setMessages((prev) =>
            prev.map((m) => (m.id === tempId ? { ...m, id: ack.message.id, at: ack.message.at } : m))
          );
        } else if (ack && !ack.ok) {
          setErrorMsg(ack.hata || 'Mesaj gönderilemedi.');
        }
      }
    );
  };

  const filteredContacts = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.email && c.email.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <div className="chat-page-header">
        <h2>💬 Sohbet</h2>
        <div className="chat-header-actions">
          <span className={`chat-status-pill ${connected ? 'online' : 'offline'}`}>
            {connected ? '● Socket.IO Bağlı' : '○ Bağlantı Yok'} ({currentUser.name})
          </span>
          <NotificationCenter userId={currentUser.id} />
        </div>
      </div>

      {!hasToken && (
        <div className="chat-demo-bar">
          <span>
            <b>Test Modu:</b> JWT oturumu bulunamadı. İki tarayıcı sekmesinde farklı kullanıcı seçerek anlık sohbeti test edebilirsiniz.
          </span>
          <label>
            Aktif Kullanıcı:{' '}
            <select
              value={demoUserId}
              onChange={(e) => {
                setDemoUserId(Number(e.target.value));
                setSelectedContact(null);
                setMessages([]);
              }}
            >
              {SEED_USERS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({ROLE_LABELS[u.role]})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {errorMsg && (
        <div className="card" style={{ borderLeft: '4px solid #dc2626', color: '#991b1b', padding: 12 }}>
          {errorMsg}
        </div>
      )}

      <div className="chat-shell">
        <aside className="chat-sidebar">
          <div className="chat-sidebar-search">
            <input
              type="text"
              placeholder="Kişi ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="chat-contact-list">
            {filteredContacts.length === 0 ? (
              <div className="chat-empty-state">Kişi bulunamadı.</div>
            ) : (
              filteredContacts.map((contact) => (
                <div
                  key={contact.id}
                  className={`chat-contact-item ${selectedContact?.id === contact.id ? 'active' : ''}`}
                  onClick={() => setSelectedContact(contact)}
                >
                  <div className="chat-avatar">{getInitials(contact.name)}</div>
                  <div className="chat-contact-info">
                    <div className="chat-contact-top">
                      <span className="chat-contact-name">{contact.name}</span>
                      <span className={`chat-role-tag ${contact.role}`}>
                        {ROLE_LABELS[contact.role] || contact.role}
                      </span>
                    </div>
                    <div className="chat-contact-preview">
                      <span>{contact.last_message || 'Henüz mesaj yok'}</span>
                      {contact.unread_count > 0 && (
                        <span className="chat-unread-pill">{contact.unread_count}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        <section className="chat-main">
          {selectedContact ? (
            <>
              <div className="chat-main-header">
                <div>
                  <div className="chat-main-header-title">{selectedContact.name}</div>
                  <small style={{ color: '#64748b' }}>
                    {ROLE_LABELS[selectedContact.role] || selectedContact.role} · {selectedContact.email}
                  </small>
                </div>
                {typingFrom === selectedContact.id && (
                  <span className="chat-typing">yazıyor...</span>
                )}
              </div>

              <div className="chat-messages">
                {loadingHistory ? (
                  <div className="chat-empty-state">Mesaj geçmişi yükleniyor...</div>
                ) : messages.length === 0 ? (
                  <div className="chat-empty-state">
                    <b>{selectedContact.name}</b> ile sohbete başlayın!
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = Number(msg.from ?? msg.sender_id) === currentUser.id;
                    return (
                      <div key={msg.id} className={`chat-bubble-row ${isMine ? 'mine' : 'theirs'}`}>
                        <div className="chat-bubble">{msg.text ?? msg.content}</div>
                        <span className="chat-bubble-time">{formatClock(msg.at ?? msg.created_at)}</span>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form className="chat-composer" onSubmit={handleSend}>
                <input
                  type="text"
                  placeholder="Mesajınızı yazın..."
                  value={draft}
                  onChange={handleDraftChange}
                />
                <button type="submit" disabled={!draft.trim()}>
                  Gönder
                </button>
              </form>
            </>
          ) : (
            <div className="chat-empty-state">
              Sohbet etmek için sol taraftan bir kişi seçin.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
