// Sorumlu: Emir Ali — Socket.IO anlık sohbet
const EventBus = require('../../shared/EventBus');
const ChatRepository = require('./chat.repository');

const { EVENTS } = EventBus;

module.exports = (io, customRepo = null) => {
  const repo = customRepo || new ChatRepository();

  io.on('connection', (socket) => {
    console.log('🔌 Bağlandı:', socket.id);

    // Frontend bağlanınca: socket.emit('join', userId)
    socket.on('join', (userId, ack) => {
      const uid = Number(userId);
      if (!Number.isInteger(uid) || uid <= 0) {
        if (typeof ack === 'function') ack({ ok: false, hata: 'Geçersiz kullanıcı kimliği' });
        return;
      }

      if (socket.data.userId && socket.data.userId !== uid) {
        socket.leave(`user:${socket.data.userId}`);
      }

      socket.data.userId = uid;
      socket.join(`user:${uid}`);
      console.log(`👤 Kullanıcı user:${uid} odasına katıldı (${socket.id})`);

      if (typeof ack === 'function') {
        ack({ ok: true, room: `user:${uid}`, userId: uid });
      }
      socket.emit('joined', { userId: uid, room: `user:${uid}` });
    });

    // Mesaj: socket.emit('message', { to, from, text })
    socket.on('message', async (msg = {}, ack) => {
      try {
        const from = Number(msg.from ?? socket.data.userId);
        const to = Number(msg.to);
        const text = String(msg.text ?? msg.content ?? '').trim();

        if (!Number.isInteger(from) || from <= 0 || !Number.isInteger(to) || to <= 0) {
          const errRes = { ok: false, hata: 'Geçerli gönderici (from) ve alıcı (to) gerekli' };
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

        let saved = null;
        try {
          saved = await repo.saveMessage({ senderId: from, receiverId: to, content: text });
        } catch (dbErr) {
          console.error('❌ Mesaj veritabanına kaydedilemedi:', dbErr.message);
        }

        let senderName = msg.senderName || null;
        if (!senderName) {
          try {
            const sender = await repo.getUserSummary(from);
            senderName = sender?.name || null;
          } catch {
            // Kullanıcı adı alınamazsa bildirime varsayılan isim gider
          }
        }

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

        // Gönderenin diğer açık sekmeleri varsa eşitle (mevcut soket hariç)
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
        if (typeof ack === 'function') ack({ ok: false, hata: 'Mesaj gönderilemedi' });
        socket.emit('message:error', { ok: false, hata: 'Mesaj gönderilemedi' });
      }
    });

    // Yazıyor göstergesi: socket.emit('typing', { to, from, isTyping })
    socket.on('typing', ({ to, from, isTyping } = {}) => {
      const targetId = Number(to);
      const senderId = Number(from ?? socket.data.userId);
      if (!Number.isInteger(targetId) || !Number.isInteger(senderId)) return;
      io.to(`user:${targetId}`).emit('typing', { from: senderId, isTyping: Boolean(isTyping) });
    });

    socket.on('disconnect', () => {
      console.log('❎ Ayrıldı:', socket.id);
    });
  });
};
