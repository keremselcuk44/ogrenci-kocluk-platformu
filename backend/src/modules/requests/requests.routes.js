// Sorumlu: Recep — /api/requests (öğrencinin koça talebi)
const router = require('express').Router();
const RequestContext = require('./RequestContext');
const RequestRepository = require('./request.repository');
const ListingRepository = require('../listings/listing.repository');
const eventBus = require('../../shared/EventBus');
const { EVENTS } = eventBus;
const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');

const repo = new RequestRepository();
const listings = new ListingRepository();
const uid = (req) => Number(req.user.id);

// Deneme: POST /api/requests/demo-akis
router.post('/demo-akis', (req, res) => {
  const r = new RequestContext('PENDING');
  const adimlar = [r.status];
  r.approve(); adimlar.push(r.status);
  r.pay();     adimlar.push(r.status);
  r.complete(); adimlar.push(r.status);
  res.json({ adimlar });
});

// Ortak geçiş: durumu State kalıbıyla değiştirir, DB'yi günceller, olayı yayınlar
async function transition(req, res, next, action, allowed) {
  try {
    const request = await repo.findDetail(req.params.id);
    if (!request) return res.status(404).json({ hata: 'Talep bulunamadı' });
    if (!allowed(request)) return res.status(403).json({ hata: 'Bu talep üzerinde yetkiniz yok' });

    const ctx = new RequestContext(request.status);
    try { ctx[action](); }
    catch (e) { return res.status(409).json({ hata: e.message }); }

    const updated = await repo.changeStatus(request.id, request.status, ctx.status);
    if (!updated) return res.status(409).json({ hata: 'Talebin durumu bu arada değişti, sayfayı yenileyin' });

    // Bildirim, işlemi yapmayan tarafa gider
    const notifyUser = uid(req) === request.student_id ? request.coach_id : request.student_id;
    // DEĞİŞTİ: listingTitle eklendi (observer mesajı için)
    eventBus.publish(EVENTS.REQUEST_STATUS_CHANGED, {
      userId: notifyUser,
      requestId: request.id,
      status: ctx.status,
      listingTitle: request.listing_title,
    });
    res.json(updated);
  } catch (e) { next(e); }
}

const isOwnerCoach = (req) => (r) => req.user.role === 'coach' && r.coach_id === uid(req);

// GET /api/requests  -> öğrenci: taleplerim, koç: gelen talepler, admin: hepsi
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { role } = req.user;
    if (role === 'student') return res.json(await repo.findByStudent(uid(req)));
    if (role === 'coach') return res.json(await repo.findByCoach(uid(req)));
    res.json(await repo.findAll());
  } catch (e) { next(e); }
});

// POST /api/requests  { listingId, note }  (sadece öğrenci)
router.post('/', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    const listing = await listings.findById(req.body.listingId);
    if (!listing || !listing.is_active) return res.status(404).json({ hata: 'İlan bulunamadı' });

    const created = await repo.create({
      listing_id: listing.id,
      student_id: uid(req),
      note: req.body.note ? String(req.body.note) : null,
    });

    // DEĞİŞTİ: observer coachId, studentName, listingTitle bekliyor
    const detail = await repo.findDetail(created.id);
    eventBus.publish(EVENTS.REQUEST_CREATED, {
      coachId: listing.coach_id,
      studentName: detail.student_name,
      listingTitle: detail.listing_title,
      requestId: created.id,
      status: created.status,
    });
    res.status(201).json(created);
  } catch (e) {
    // one_active_request indeksi: aynı ilana aktif talep zaten var
    if (e.code === '23505') return res.status(409).json({ hata: 'Bu ilana zaten aktif bir talebiniz var' });
    if (e.code === '23503') return res.status(404).json({ hata: 'İlan bulunamadı' });
    next(e);
  }
});

// PATCH /api/requests/:id/approve  (ilanın koçu)
router.patch('/:id/approve', requireAuth, requireRole('coach'), (req, res, next) =>
  transition(req, res, next, 'approve', isOwnerCoach(req)));

// PATCH /api/requests/:id/cancel  (talebi açan öğrenci ya da ilanın koçu)
router.patch('/:id/cancel', requireAuth, (req, res, next) =>
  transition(req, res, next, 'cancel',
    (r) => r.student_id === uid(req) || isOwnerCoach(req)(r)));

// PATCH /api/requests/:id/complete  (ilanın koçu, ödeme yapıldıktan sonra)
router.patch('/:id/complete', requireAuth, requireRole('coach'), (req, res, next) =>
  transition(req, res, next, 'complete', isOwnerCoach(req)));

module.exports = router;