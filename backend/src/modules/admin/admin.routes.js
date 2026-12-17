// Sorumlu: Emir Ali — /api/admin (public-stats hariç sadece yönetici)
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');
const EventBus = require('../../shared/EventBus');
const AdminRepository = require('./admin.repository');

const repo = new AdminRepository();
const VALID_ROLES = ['student', 'coach', 'admin'];

function getUserId(req) {
  return Number(req.user?.id ?? req.user?.userId ?? req.user?.sub);
}

// E6: Herkese açık mini istatistik ucu (giriş gerektirmez; yalnızca özet sayılar)
router.get('/public-stats', async (req, res, next) => {
  try {
    const stats = await repo.getPublicStats();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// Bu satırdan sonraki tüm yönetici uçları yalnızca giriş yapmış admin kullanıcılarına açıktır
router.use(requireAuth, requireRole('admin'));

router.get('/', (req, res) => {
  res.json({
    modul: 'admin',
    durum: 'aktif',
    endpoints: [
      'GET /public-stats (herkese açık)',
      'GET /users',
      'PATCH /users/:id/ban',
      'PATCH /users/:id/role',
      'DELETE /users/:id',
      'POST /coaches',
      'GET /stats',
      'GET /listings',
      'DELETE /listings/:id',
    ],
  });
});

// GET /api/admin/users — Sayfalamalı ve filtreli kullanıcı listesi (?role=&search=&isActive=&page=&limit=)
router.get('/users', async (req, res, next) => {
  try {
    const { role, search, isActive, page, limit } = req.query;
    let parsedActive;
    if (isActive === 'true') parsedActive = true;
    else if (isActive === 'false') parsedActive = false;

    const result = await repo.getUsers({
      role,
      search,
      isActive: parsedActive,
      page: Number(page) || 1,
      limit: Number(limit) || 10,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/ban — Kullanıcıyı engelle veya engelini kaldır (+ force-logout olayı)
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

    const nextIsActive =
      typeof req.body?.is_active === 'boolean'
        ? req.body.is_active
        : typeof req.body?.banned === 'boolean'
          ? !req.body.banned
          : !existing.is_active;

    const updated = await repo.setUserActive(targetId, nextIsActive);

    // Observer (E4): kullanıcı engellendiyse odasına force-logout gönderilir ve soketi kapatılır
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

// PATCH /api/admin/users/:id/role — Kullanıcı rolünü değiştir (student | coach | admin)
router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const nextRole = String(req.body?.role || '').trim();
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ hata: 'Geçersiz kullanıcı kimliği' });
    }
    if (!VALID_ROLES.includes(nextRole)) {
      return res.status(400).json({ hata: `Geçersiz rol. Geçerli roller: ${VALID_ROLES.join(', ')}` });
    }

    const adminId = getUserId(req);
    if (targetId === adminId) {
      return res.status(400).json({ hata: 'Yönetici kendi rolünü değiştiremez' });
    }

    const updated = await repo.setUserRole(targetId, nextRole);
    if (!updated) {
      return res.status(404).json({ hata: 'Kullanıcı bulunamadı' });
    }

    res.json({ mesaj: 'Kullanıcı rolü güncellendi', user: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/users/:id — Kullanıcı hesabını kalıcı olarak sil
router.delete('/users/:id', async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ hata: 'Geçersiz kullanıcı kimliği' });
    }

    const adminId = getUserId(req);
    if (targetId === adminId) {
      return res.status(400).json({ hata: 'Yönetici kendi hesabını silemez' });
    }

    const existing = await repo.findUserById(targetId);
    if (!existing) {
      return res.status(404).json({ hata: 'Kullanıcı bulunamadı' });
    }

    // Açık oturumu varsa önce force-logout tetikle, sonra kaydı sil
    EventBus.publish(EventBus.EVENTS.USER_BANNED, {
      userId: targetId,
      isActive: false,
    });

    const deleted = await repo.deleteUser(targetId);
    res.json({ mesaj: 'Kullanıcı kalıcı olarak silindi', deleted });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/coaches — Yönetici tarafından yeni koç hesabı oluşturma
router.post('/coaches', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name || name.length < 2) {
      return res.status(400).json({ hata: 'Ad soyad en az 2 karakter olmalıdır' });
    }
    if (!email || !email.includes('@')) {
      return res.status(400).json({ hata: 'Geçerli bir e-posta adresi giriniz' });
    }
    if (password.length < 6) {
      return res.status(400).json({ hata: 'Şifre en az 6 karakter olmalıdır' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await repo.createCoach({ name, email, passwordHash });
    res.status(201).json({ mesaj: 'Koç hesabı oluşturuldu', user: created });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ hata: 'Bu e-posta adresi zaten kayıtlı' });
    }
    next(err);
  }
});

// GET /api/admin/stats — Platform istatistikleri (kullanıcı, son 7 gün, ilan, aktif talep, toplam ödeme)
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
