// Sorumlu: Emir Ali — Socket.IO anlık sohbet (JWT kimlik doğrulamalı)
const jwt = require('jsonwebtoken');
const db = require('../../config/db');
const EventBus = require('../../shared/EventBus');
const ChatRepository = require('./chat.repository');
const NotificationRepository = require('../notifications/notification.repository');

const { EVENTS } = EventBus;

function extractToken(socket) {
  const authToken = socket.handshake?.auth?.token;
  if (authToken && typeof authToken === 'string') {
    return authToken.startsWith('Bearer ') ? authToken.slice(7).trim() : authToken.trim();
  }
  const header = socket.handshake?.headers?.authorization || '';
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

module.exports = (io, customRepo = null) => {
  const repo = customRepo || new ChatRepository();
  const notifRepo = new NotificationRepository();

  // E1: Socket.IO kimlik doğrulama ara katmanı (JWT + DB is_active kontrolü)
  if (typeof io.use === 'function') {
    io.use(async (socket, next) => {
      try {
        const token = extractToken(socket);
        if (!token) {
          return next(new Error('Kimlik doğrulama gerekli'));
        }

        let payload;
        try {
          payload = jwt.verify(token, process.env.JWT_SECRET);
        } catch {
          return next(new Error('Geçersiz veya süresi dolmuş oturum'));
        }

        const userId = Number(payload?.id ?? payload?.userId ?? payload?.sub);
        if (!Number.isInteger(userId) || userId <= 0) {
          return next(new Error('Geçersiz kullanıcı kimliği'));
        }

        const { rows } = await db.query(
          'SELECT id, name, email, role, is_active FROM users WHERE id = $1',
          [userId]
        );
        const user = rows[0];
        if (!user) {
          return next(new Error('Geçersiz oturum'));
        }
        if (!user.is_active) {
          return next(new Error('Hesabınız askıya alınmış'));
        }

        socket.data.userId = user.id;
        socket.data.userRole = user.role;
        socket.data.userName = user.name;
        return next();
      } catch (err) {
        return next(new Error('Bağlantı doğrulanamadı'));
      }
    });
  }

  io.on('connection', (socket) => {
    const authUserId = Number(socket.data?.userId);
    if (!Number.isInteger(authUserId) || authUserId <= 0) {
      socket.disconnect(true);
      return;
    }

    const ownRoom = `user:${authUserId}`;
    // Sunucu doğrulanmış kullanıcıyı kendisi odasına alır; istemcinin join değerine güvenilmez
    socket.join(ownRoom);
    console.log(`🔌 Bağlandı: user:${authUserId} (${socket.id})`);
    socket.emit('joined', { userId: authUserId, room: ownRoom });

    // Eski istemciler join gönderirse başkasının odasına girmeyi engelle
    socket.on('join', (requestedId, ack) => {
      if (requestedId !== undefined && Number(requestedId) !== authUserId) {
        if (typeof ack === 'function') {
          ack({ ok: false, hata: 'Başka bir kullanıcının odasına katılamazsınız' });
        }
        return;
      }
      socket.join(ownRoom);
      if (typeof ack === 'function') {
        ack({ ok: true, room: ownRoom, userId: authUserId });
      }
    });

    // Mesaj: from alanı her zaman sunucudaki socket.data.userId'dir
    socket.on('message', async (msg = {}, ack) => {
      try {
        const from = Number(socket.data.userId);
        const fromRole = socket.data.userRole;
        const senderName = socket.data.userName || `Kullanıcı #${from}`;
        const to = Number(msg.to);
        const text = String(msg.text ?? msg.content ?? '').trim();

        if (!Number.isInteger(to) || to <= 0) {
          const errRes = { ok: false, hata: 'Geçerli bir alıcı (to) gerekli' };
          if (typeof ack === 'function') ack(errRes);
          socket.emit('message:error', errRes);
          return;
        }

        if (!text) {
          const errRes = { ok: false, hata: 'Mesaj içeriği boş olamaz' };
          if (typeof ack === 'function') ack(errRes);
          socket.emit('message:error', errRes);
          return;
        }

        const allowed = await repo.canChatWith({ id: from, role: fromRole }, to);
        if (!allowed) {
          const errRes = { ok: false, status: 403, hata: 'Bu kullanıcıyla mesajlaşma yetkiniz yok' };
          if (typeof ack === 'function') ack(errRes);
          socket.emit('message:error', errRes);
          return;
        }

        const saved = await repo.saveMessage({ senderId: from, receiverId: to, content: text });

        const payload = {
          id: saved?.id ?? Date.now(),
          from,
          to,
          sender_id: from,
          receiver_id: to,
          sender_name: senderName,
          text,
          content: text,
          is_read: saved?.is_read ?? false,
          created_at: saved?.created_at ?? new Date().toISOString(),
          at: saved?.created_at ?? new Date().toISOString(),
        };

        // Alıcıya anlık ilet
        io.to(`user:${to}`).emit('message', payload);

        // Gönderenin diğer açık sekmelerini eşitle (mevcut soket hariç)
        if (to !== from) {
          socket.to(`user:${from}`).emit('message', payload);
        }

        // Observer kalıbı: Yeni mesaj olayını yayınla (bildirim modülü yakalar)
        EventBus.publish(EVENTS.NEW_MESSAGE, {
          id: payload.id,
          to,
          from,
          senderName,
          text,
        });

        socket.emit('message:sent', payload);
        if (typeof ack === 'function') {
          ack({ ok: true, message: payload });
        }
      } catch (err) {
        console.error('❌ Socket mesaj hatası:', err.message);
        const errRes = { ok: false, hata: 'Mesaj gönderilemedi' };
        if (typeof ack === 'function') ack(errRes);
        socket.emit('message:error', errRes);
      }
    });

    // Okundu bildirimi: alıcı sohbeti açınca gönderene anlık ✓✓, alıcıya güncel bildirim sayacı gider
    socket.on('read', async ({ from: senderId } = {}) => {
      try {
        const readerId = Number(socket.data.userId);
        const targetSenderId = Number(senderId);
        if (!Number.isInteger(targetSenderId) || targetSenderId <= 0) return;

        const allowed = await repo.canChatWith({ id: readerId, role: socket.data.userRole }, targetSenderId);
        if (!allowed) return;

        const markedCount = await repo.markConversationAsRead(readerId, targetSenderId);
        if (markedCount > 0) {
          io.to(`user:${targetSenderId}`).emit('messages:read', {
            by: readerId,
            at: new Date().toISOString(),
          });
        }

        // Mesajlar okunduğunda notifications tablosundaki 'mesaj' bildirimlerini de okundu yap
        await notifRepo.markByTypeAsRead(readerId, 'mesaj');
        const unreadCount = await notifRepo.countUnread(readerId);
        io.to(`user:${readerId}`).emit('notifications:sync', {
          type: 'mesaj',
          unreadCount,
        });
      } catch {
        // Sessiz geç
      }
    });

    // Yazıyor göstergesi: from her zaman socket.data.userId
    socket.on('typing', async ({ to, isTyping } = {}) => {
      try {
        const from = Number(socket.data.userId);
        const targetId = Number(to);
        if (!Number.isInteger(targetId) || targetId <= 0) return;

        const allowed = await repo.canChatWith({ id: from, role: socket.data.userRole }, targetId);
        if (!allowed) return;

        io.to(`user:${targetId}`).emit('typing', { from, isTyping: Boolean(isTyping) });
      } catch {
        // Sessiz geç
      }
    });

    socket.on('disconnect', () => {
      console.log(`❎ Ayrıldı: user:${authUserId} (${socket.id})`);
    });
  });
};
