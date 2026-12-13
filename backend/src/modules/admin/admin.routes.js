// Sorumlu: Emir Ali — /api/admin (sadece yönetici)
const router = require('express').Router();
const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');
const EventBus = require('../../shared/EventBus');
const AdminRepository = require('./admin.repository');

const repo = new AdminRepository();

function getUserId(req) {
  return Number(req.user?.id ?? req.user?.userId ?? req.user?.sub);
}

// Tüm yönetici uçları yalnızca giriş yapmış admin kullanıcılarına açıktır
router.use(requireAuth, requireRole('admin'));

router.get('/', (req, res) => {
  res.json({
    modul: 'admin',
    durum: 'aktif',
    endpoints: [
      'GET /users',
      'PATCH /users/:id/ban',
      'GET /stats',
      'GET /listings',
      'DELETE /listings/:id',
    ],
  });
});

// GET /api/admin/users — Tüm kullanıcı listesi (opsiyonel ?role=&search=&isActive=)
router.get('/users', async (req, res, next) => {
  try {
    const { role, search, isActive } = req.query;
    let parsedActive;
    if (isActive === 'true') parsedActive = true;
    else if (isActive === 'false') parsedActive = false;

    const users = await repo.getUsers({ role, search, isActive: parsedActive });
    res.json({ users, total: users.length });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/ban — Kullanıcıyı engelle veya engelini kaldır
router.patch('/users/:id/ban', async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ hata: 'Geçersiz kullanıcı kimliği' });
    }

    const adminId = getUserId(req);
    if (targetId === adminId) {
      return res.status(400).json({ hata: 'Yönetici kendi hesabını engelleyemez' });
    }

    const existing = await repo.findUserById(targetId);
    if (!existing) {
      return res.status(404).json({ hata: 'Kullanıcı bulunamadı' });
    }

    // Body'de is_active verildiyse onu uygula, verilmediyse mevcut durumu tersine çevir
    const nextIsActive =
      typeof req.body?.is_active === 'boolean'
        ? req.body.is_active
        : typeof req.body?.banned === 'boolean'
          ? !req.body.banned
          : !existing.is_active;

    const updated = await repo.setUserActive(targetId, nextIsActive);

    EventBus.publish(EventBus.EVENTS.USER_BANNED, {
      userId: updated.id,
      isActive: updated.is_active,
    });

    res.json({
      mesaj: updated.is_active ? 'Kullanıcının engeli kaldırıldı' : 'Kullanıcı engellendi',
      user: updated,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/stats — Platform istatistikleri (kullanıcı, ilan, talep, aktivite)
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await repo.getStats();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/listings — İlan denetim listesi
router.get('/listings', async (req, res, next) => {
  try {
    const listings = await repo.getListings();
    res.json({ listings, total: listings.length });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/listings/:id — Uygunsuz ilanı kaldır
router.delete('/listings/:id', async (req, res, next) => {
  try {
    const listingId = Number(req.params.id);
    if (!Number.isInteger(listingId) || listingId <= 0) {
      return res.status(400).json({ hata: 'Geçersiz ilan kimliği' });
    }

    const deleted = await repo.deleteListing(listingId);
    if (!deleted) {
      return res.status(404).json({ hata: 'İlan bulunamadı' });
    }

    res.json({ mesaj: 'İlan silindi', deleted });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
