// Sorumlu: Emir Ali — Anlık Sohbet Ekranı (Socket.IO JWT + Rol Bazlı Kişiler + ?user= desteği)
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../../api/client';
import { connectUserSocket, socket } from '../../api/socket';
import { EmptyState, Loading } from '../../components';
import { ROLE_LABELS, useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import './Chat.css';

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
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function Chat() {
  useDocumentTitle('Mesajlar');
  const { user } = useAuth(); // ProtectedRoute sayesinde burada user her zaman dolu
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawUserParam = searchParams.get('user');
  const hasUserParam = rawUserParam !== null && rawUserParam !== '';
  const requestedUserId = hasUserParam ? Number(rawUserParam) : null;

  const [connected, setConnected] = useState(socket.connected);
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [draft, setDraft] = useState('');
  const [typingFrom, setTypingFrom] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);

  const selectContact = useCallback(
    (contact) => {
      setSelectedContact(contact);
      if (contact) {
        setSearchParams({ user: String(contact.id) }, { replace: true });
      }
    },
    [setSearchParams]
  );

  // Kişi listesini API'den çek (rol bazlı)
  const loadContacts = useCallback(async () => {
    setLoadingContacts(true);
    setErrorMsg('');
    try {
      const { data } = await api.get('/chat/contacts');
      const list = Array.isArray(data.contacts) ? data.contacts : [];
      setContacts(list);

      if (hasUserParam) {
        if (!Number.isInteger(requestedUserId) || requestedUserId <= 0) {
          setSelectedContact(null);
          setMessages([]);
          setErrorMsg('Geçersiz kullanıcı kimliği.');
          return;
        }
        const match = list.find((c) => Number(c.id) === requestedUserId);
        if (match) {
          setSelectedContact(match);
        } else {
          // Kişi listede değilse doğrudan API'den kontrol et (yetkisizse 403 hatası görünür, başka sohbet açılmaz)
          try {
            const { data: convData } = await api.get(`/chat/${requestedUserId}`);
            if (convData?.otherUser) {
              setSelectedContact(convData.otherUser);
              setMessages(Array.isArray(convData.messages) ? convData.messages : []);
            }
          } catch (convErr) {
            setSelectedContact(null);
            setMessages([]);
            setErrorMsg(errorMessage(convErr, 'Bu kullanıcıyla sohbet açılamadı.'));
          }
        }
      } else {
        // URL'de ?user= yoksa otomatik sohbet açma (WhatsApp Web tarzı)
        setSelectedContact(null);
        setMessages([]);
      }
    } catch (err) {
      setErrorMsg(errorMessage(err, 'Kişi listesi yüklenemedi.'));
      setContacts([]);
    } finally {
      setLoadingContacts(false);
    }
  }, [hasUserParam, requestedUserId]);

  useEffect(() => {
    loadContacts();
  }, [user?.id, rawUserParam]); // eslint-disable-line react-hooks/exhaustive-deps

  // Socket.IO bağlantısı (sunucu JWT'den doğrular ve kullanıcıyı kendi odasına alır)
  useEffect(() => {
    if (!user?.id) return undefined;
    connectUserSocket();

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onConnectError = (err) => {
      setConnected(false);
      setErrorMsg(err?.message || 'Anlık bağlantı kurulamadı.');
    };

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
        is_read: Boolean(incoming.is_read),
        at,
      };

      if (
        selectedContact &&
        ((fromId === selectedContact.id && toId === user.id) ||
          (fromId === user.id && toId === selectedContact.id))
      ) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === normalized.id)) return prev;
          return [...prev, normalized];
        });

        // Yalnızca sekme gerçekten görünürse (ön plandaysa) anında okundu bildir
        if (
          fromId === selectedContact.id &&
          toId === user.id &&
          socket.connected &&
          document.visibilityState === 'visible'
        ) {
          socket.emit('read', { from: selectedContact.id });
        }
      }

      const partnerId = fromId === user.id ? toId : fromId;
      setContacts((prev) =>
        prev.map((c) => {
          if (c.id !== partnerId) return c;
          const isCurrentChat = selectedContact && selectedContact.id === partnerId;
          return {
            ...c,
            last_message: text,
            last_message_at: at,
            unread_count:
              fromId !== user.id && !isCurrentChat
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

    const onMessagesRead = ({ by }) => {
      if (selectedContact && Number(by) === selectedContact.id) {
        setMessages((prev) =>
          prev.map((m) =>
            Number(m.from ?? m.sender_id) === user.id ? { ...m, is_read: true } : m
          )
        );
      }
    };

    const onMessageError = (err) => {
      if (err?.hata) setErrorMsg(err.hata);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('message', onMessage);
    socket.on('typing', onTyping);
    socket.on('messages:read', onMessagesRead);
    socket.on('message:error', onMessageError);

    if (socket.connected) setConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('message', onMessage);
      socket.off('typing', onTyping);
      socket.off('messages:read', onMessagesRead);
      socket.off('message:error', onMessageError);
    };
  }, [user?.id, selectedContact]);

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
      setLoadingHistory(true);
      try {
        const { data } = await api.get(`/chat/${selectedContact.id}`);
        if (!cancelled) {
          setMessages(Array.isArray(data.messages) ? data.messages : []);
        }
        if (document.visibilityState === 'visible') {
          if (socket.connected) {
            socket.emit('read', { from: selectedContact.id });
          } else {
            await api.patch(`/chat/${selectedContact.id}/read`);
          }
          if (!cancelled) {
            setContacts((prev) =>
              prev.map((c) => (c.id === selectedContact.id ? { ...c, unread_count: 0 } : c))
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(errorMessage(err, 'Mesaj geçmişi alınamadı.'));
          setMessages([]);
        }
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    };

    loadHistory();

    // Kullanıcı başka sekmeden bu sohbet sekmesine geri döndüğünde okundu bildir
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && socket.connected) {
        socket.emit('read', { from: selectedContact.id });
        setContacts((prev) =>
          prev.map((c) => (c.id === selectedContact.id ? { ...c, unread_count: 0 } : c))
        );
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [selectedContact?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleDraftChange = (e) => {
    const val = e.target.value;
    setDraft(val);

    if (selectedContact && socket.connected) {
      socket.emit('typing', { to: selectedContact.id, isTyping: true });
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        socket.emit('typing', { to: selectedContact.id, isTyping: false });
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
      from: user.id,
      to: selectedContact.id,
      text,
      is_read: false,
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

    socket.emit('typing', { to: selectedContact.id, isTyping: false });
    socket.emit('message', { to: selectedContact.id, text }, (ack) => {
      if (ack?.ok && ack.message) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, id: ack.message.id, at: ack.message.at } : m))
        );
      } else if (ack && !ack.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setErrorMsg(ack.hata || 'Mesaj gönderilemedi.');
      }
    });
  };

  const filteredContacts = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.email && c.email.toLowerCase().includes(search.toLowerCase()))
  );

  if (loadingContacts) {
    return <Loading text="Sohbet yükleniyor..." />;
  }

  return (
    <div>
      <div className="chat-page-header">
        <h2>💬 Mesajlar</h2>
        <div className="chat-header-actions">
          <span className={`chat-status-pill ${connected ? 'online' : 'offline'}`}>
            {connected ? '● Çevrimiçi' : '○ Bağlantı Yok'}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="card" style={{ borderLeft: '4px solid #dc2626', color: '#991b1b', padding: 12 }}>
          {errorMsg}
        </div>
      )}

      {contacts.length === 0 ? (
        <div className="card">
          {user.role === 'student' ? (
            <EmptyState
              icon="💬"
              title="Henüz aktif bir koçun yok"
              message="Koçunla eşleştiğinde burada mesajlaşabilirsin."
              actionLabel="🔎 Koç Bul"
              onAction={() => navigate('/listings')}
            />
          ) : user.role === 'coach' ? (
            <EmptyState
              icon="💬"
              title="Henüz aktif öğrencin yok"
              message="Bir öğrencinin talebini onayladığında burada mesajlaşabilirsin."
              actionLabel="📨 Gelen Talepler"
              onAction={() => navigate('/requests')}
            />
          ) : (
            <EmptyState
              icon="💬"
              title="Aktif kullanıcı bulunamadı"
              message="Sohbet başlatabileceğin aktif kullanıcı henüz yok."
            />
          )}
        </div>
      ) : (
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
                <div className="chat-empty-state">Aramaya uygun kişi bulunamadı.</div>
              ) : (
                filteredContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className={`chat-contact-item ${selectedContact?.id === contact.id ? 'active' : ''}`}
                    onClick={() => selectContact(contact)}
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
                      const isMine = Number(msg.from ?? msg.sender_id) === user.id;
                      return (
                        <div key={msg.id} className={`chat-bubble-row ${isMine ? 'mine' : 'theirs'}`}>
                          <div className="chat-bubble">{msg.text ?? msg.content}</div>
                          <span className="chat-bubble-time">
                            {formatClock(msg.at ?? msg.created_at)}
                            {isMine && (
                              <span
                                className={`chat-read-tick ${msg.is_read ? 'read' : ''}`}
                                title={msg.is_read ? 'Okundu' : 'İletildi'}
                              >
                                {msg.is_read ? ' ✓✓' : ' ✓'}
                              </span>
                            )}
                          </span>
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
                  <button type="submit" disabled={!draft.trim() || !connected}>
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
      )}
    </div>
  );
}
