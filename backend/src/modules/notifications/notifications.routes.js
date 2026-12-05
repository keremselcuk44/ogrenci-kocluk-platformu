// Sorumlu: Emir Ali — /api/notifications
const router = require('express').Router();
const { requireAuth } = require('../../shared/middleware/authMiddleware');
const EventBus = require('../../shared/EventBus');
const NotificationRepository = require('./notification.repository');

const repo = new NotificationRepository();

function getUserId(req) {
  return Number(req.user?.id ?? req.user?.userId ?? req.user?.sub);
}

router.get('/', (req, res) => {
  res.json({
    modul: 'notifications',
    durum: 'aktif',
    endpoints: ['GET /me', 'PATCH /:id/read', 'PATCH /read-all', 'POST /test-event'],
  });
});

// GET /api/notifications/me — Giriş yapan kullanıcının bildirimleri + okunmamış sayısı
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({ hata: 'Geçersiz kullanıcı kimliği' });
    }
    const onlyUnread = req.query.unreadOnly === 'true';
    const limit = Number(req.query.limit) || 50;

    const [notifications, unreadCount] = await Promise.all([
      repo.findByUser(userId, { limit, onlyUnread }),
      repo.countUnread(userId),
    ]);

    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifications/read-all — Tüm bildirimleri okundu işaretle
router.patch('/read-all', requireAuth, async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const updatedCount = await repo.markAllAsRead(userId);
    res.json({ mesaj: 'Tüm bildirimler okundu işaretlendi', updatedCount, unreadCount: 0 });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifications/:id/read — Tek bildirimi okundu işaretle
router.patch('/:id/read', requireAuth, async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ hata: 'Geçersiz bildirim kimliği' });
    }

    const updated = await repo.markAsRead(id, userId);
    if (!updated) {
      return res.status(404).json({ hata: 'Bildirim bulunamadı' });
    }

    const unreadCount = await repo.countUnread(userId);
    res.json({ notification: updated, unreadCount });
  } catch (err) {
    next(err);
  }
});

// POST /api/notifications/test-event — Observer kalıbını canlı test etmek için
router.post('/test-event', requireAuth, (req, res) => {
  const userId = getUserId(req);
  const { event = EventBus.EVENTS.REQUEST_STATUS_CHANGED, payload = {} } = req.body || {};

  if (!Object.values(EventBus.EVENTS).includes(event)) {
    return res.status(400).json({
      hata: 'Bilinmeyen olay türü',
      gecerliOlaylar: Object.values(EventBus.EVENTS),
    });
  }

  const defaultPayloads = {
    [EventBus.EVENTS.REQUEST_CREATED]: { coachId: userId, studentName: 'Mehmet Öğrenci', listingTitle: 'TYT Matematik Koçluğu' },
    [EventBus.EVENTS.REQUEST_STATUS_CHANGED]: { userId, status: 'APPROVED', listingTitle: 'TYT Matematik Koçluğu' },
    [EventBus.EVENTS.EXAM_ADDED]: { coachId: userId, studentName: 'Mehmet Öğrenci', examName: 'TYT Deneme 3' },
    [EventBus.EVENTS.PAYMENT_COMPLETED]: { coachId: userId, amount: 1500, studentName: 'Mehmet Öğrenci' },
    [EventBus.EVENTS.NEW_MESSAGE]: { to: userId, from: 2, senderName: 'Ayşe Koç', text: 'Merhaba, haftalık programın hazır!' },
    [EventBus.EVENTS.USER_BANNED]: { userId, isActive: true },
  };

  const eventPayload = { ...defaultPayloads[event], ...payload };
  const listenerCount = EventBus.publish(event, eventPayload);

  res.json({
    mesaj: 'Olay yayınlandı',
    event,
    listenerCount,
    payload: eventPayload,
  });
});

module.exports = router;
