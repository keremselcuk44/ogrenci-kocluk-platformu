// Sorumlu: Emir Ali — /api/notifications
const router = require('express').Router();
const { requireAuth } = require('../../shared/middleware/authMiddleware');
const NotificationRepository = require('./notification.repository');
const { resolveNotificationLink } = require('./notification.observers');

const repo = new NotificationRepository();

function getUserId(req) {
  return Number(req.user?.id ?? req.user?.userId ?? req.user?.sub);
}

function withLink(row) {
  if (!row) return row;
  return {
    ...row,
    link: row.link || resolveNotificationLink(row.type, { from: row.sender_id }),
  };
}

router.get('/', (req, res) => {
  res.json({
    modul: 'notifications',
    durum: 'aktif',
    endpoints: ['GET /me', 'PATCH /:id/read', 'PATCH /read-all'],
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

    const [rows, unreadCount] = await Promise.all([
      repo.findByUser(userId, { limit, onlyUnread }),
      repo.countUnread(userId),
    ]);

    res.json({ notifications: rows.map(withLink), unreadCount });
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
    res.json({ notification: withLink(updated), unreadCount });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
