// Sorumlu: Emir Ali — /api/chat (geçmiş mesajlar ve rol bazlı kişi listesi)
const router = require('express').Router();
const { requireAuth } = require('../../shared/middleware/authMiddleware');
const EventBus = require('../../shared/EventBus');
const ChatRepository = require('./chat.repository');
const NotificationRepository = require('../notifications/notification.repository');

const repo = new ChatRepository();
const notifRepo = new NotificationRepository();

function getUserId(req) {
  return Number(req.user?.id ?? req.user?.userId ?? req.user?.sub);
}

router.get('/', (req, res) => {
  res.json({
    modul: 'chat',
    durum: 'aktif',
    endpoints: [
      'GET /contacts',
      'GET /:otherUserId',
      'POST /:otherUserId',
      'PATCH /:otherUserId/read',
    ],
  });
});

// GET /api/chat/contacts — Rol bazlı kişi listesi (öğrenci -> aktif koçları, koç -> aktif öğrencileri, admin -> herkes)
router.get('/contacts', requireAuth, async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({ hata: 'Geçersiz kullanıcı kimliği' });
    }
    const contacts = await repo.getContactsForUser({ id: userId, role: req.user.role });
    res.json({ contacts });
  } catch (err) {
    next(err);
  }
});

// GET /api/chat/:otherUserId — İki kullanıcı arasındaki mesaj geçmişi (yetki kontrollü)
router.get('/:otherUserId', requireAuth, async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const otherUserId = Number(req.params.otherUserId);
    if (!Number.isInteger(otherUserId) || otherUserId <= 0) {
      return res.status(400).json({ hata: 'Geçersiz kullanıcı kimliği' });
    }

    // Kullanıcı varlığı sızıntısını (user enumeration) önlemek için
    // admin dışındaki rollerde önce eşleşme yetkisi kontrol edilir: 10 da 99 da aynı 403 döner.
    const allowed = await repo.canChatWith({ id: userId, role: req.user.role }, otherUserId);
    if (!allowed) {
      if (req.user.role === 'admin') {
        const target = await repo.getUserSummary(otherUserId);
        if (!target) return res.status(404).json({ hata: 'Kullanıcı bulunamadı' });
      }
      return res.status(403).json({ hata: 'Bu kullanıcıyla mesajlaşma yetkiniz yok' });
    }

    const otherUser = await repo.getUserSummary(otherUserId);
    const limit = Number(req.query.limit) || 100;
    const offset = Number(req.query.offset) || 0;
    const messages = await repo.getConversation(userId, otherUserId, { limit, offset });

    res.json({ otherUser, messages });
  } catch (err) {
    next(err);
  }
});

// POST /api/chat/:otherUserId — REST üzerinden mesaj kaydetme (Socket.IO alternatifi)
router.post('/:otherUserId', requireAuth, async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const otherUserId = Number(req.params.otherUserId);
    const text = String(req.body?.text ?? req.body?.content ?? '').trim();

    if (!Number.isInteger(otherUserId) || otherUserId <= 0) {
      return res.status(400).json({ hata: 'Geçersiz alıcı kimliği' });
    }
    if (!text) {
      return res.status(400).json({ hata: 'Mesaj içeriği boş olamaz' });
    }

    const allowed = await repo.canChatWith({ id: userId, role: req.user.role }, otherUserId);
    if (!allowed) {
      if (req.user.role === 'admin') {
        const target = await repo.getUserSummary(otherUserId);
        if (!target) return res.status(404).json({ hata: 'Alıcı kullanıcı bulunamadı' });
      }
      return res.status(403).json({ hata: 'Bu kullanıcıyla mesajlaşma yetkiniz yok' });
    }

    const saved = await repo.saveMessage({
      senderId: userId,
      receiverId: otherUserId,
      content: text,
    });

    const sender = await repo.getUserSummary(userId);
    EventBus.publish(EventBus.EVENTS.NEW_MESSAGE, {
      id: saved.id,
      to: otherUserId,
      from: userId,
      senderName: sender?.name || `Kullanıcı #${userId}`,
      text,
    });

    res.status(201).json({
      ...saved,
      from: saved.sender_id,
      to: saved.receiver_id,
      text: saved.content,
      at: saved.created_at,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/chat/:otherUserId/read — Karşı taraftan gelen mesajları okundu işaretle
router.patch('/:otherUserId/read', requireAuth, async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const otherUserId = Number(req.params.otherUserId);
    if (!Number.isInteger(otherUserId) || otherUserId <= 0) {
      return res.status(400).json({ hata: 'Geçersiz kullanıcı kimliği' });
    }

    const allowed = await repo.canChatWith({ id: userId, role: req.user.role }, otherUserId);
    if (!allowed) {
      return res.status(403).json({ hata: 'Bu kullanıcıyla mesajlaşma yetkiniz yok' });
    }

    const markedCount = await repo.markConversationAsRead(userId, otherUserId);
    await notifRepo.markByTypeAsRead(userId, 'mesaj');
    res.json({ mesaj: 'Mesajlar okundu işaretlendi', markedCount });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
