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
const isId = (v) => /^\d+$/.test(String(v));

// Deneme (State kalıbı gösterimi): POST /api/requests/demo-akis — yalnızca yönetici
router.post('/demo-akis', requireAuth, requireRole('admin'), (req, res) => {
  const r = new RequestContext('PENDING');
  const adimlar = [r.status];
  r.approve(); adimlar.push(r.status);
  r.pay();     adimlar.push(r.status);
  r.complete(); adimlar.push(r.status);
  res.json({ adimlar });
});

// Talebin tarafı mı? (talebi açan öğrenci, ilanın koçu veya yönetici)
const canSee = (req, r) =>
  req.user.role === 'admin' || r.student_id === uid(req) || r.coach_id === uid(req);

// Ortak geçiş: durumu State kalıbıyla değiştirir, DB'yi günceller, olayı yayınlar
async function transition(req, res, next, action, allowed) {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ hata: 'Geçersiz talep numarası' });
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
    eventBus.publish(EVENTS.REQUEST_STATUS_CHANGED, {
      userId: notifyUser,
      requestId: request.id,
      status: ctx.status,
      listingTitle: request.listing_title,
    });
    res.json(await repo.findDetail(request.id));
  } catch (e) { next(e); }
}

const isOwnerCoach = (req) => (r) => req.user.role === 'coach' && r.coach_id === uid(req);

// GET /api/requests  -> öğrenci: taleplerim, koç: gelen talepler, admin: hepsi
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { role } = req.user;
    if (role === 'student') return res.json(await repo.findByStudent(uid(req)));
    if (role === 'coach') return res.json(await repo.findByCoach(uid(req)));
    res.json(await repo.findAllDetailed());
  } catch (e) { next(e); }
});

// GET /api/requests/my-students  -> koçun aktif öğrencileri [{ id, name, email }]
// Kullananlar: Kenan (Öğrencilerim / görev atama), Emir Ali (sohbet kişileri), Kerem (denemeler)
router.get('/my-students', requireAuth, requireRole('coach'), async (req, res, next) => {
  try { res.json(await repo.findActiveStudentsOfCoach(uid(req))); } catch (e) { next(e); }
});

// GET /api/requests/my-coaches  -> öğrencinin aktif koçları [{ id, name, email }]
router.get('/my-coaches', requireAuth, requireRole('student'), async (req, res, next) => {
  try { res.json(await repo.findActiveCoachesOfStudent(uid(req))); } catch (e) { next(e); }
});

// GET /api/requests/:id  -> tek talep (yalnızca talebin tarafları ve yönetici)
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ hata: 'Geçersiz talep numarası' });
    const request = await repo.findDetail(req.params.id);
    if (!request) return res.status(404).json({ hata: 'Talep bulunamadı' });
    if (!canSee(req, request)) return res.status(403).json({ hata: 'Bu talep size ait değil' });
    res.json(request);
  } catch (e) { next(e); }
});

// POST /api/requests  { listingId, note }  (sadece öğrenci)
router.post('/', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    if (!isId(req.body.listingId)) return res.status(400).json({ hata: 'Geçersiz ilan' });
    const listing = await listings.findDetail(req.body.listingId);
    if (!listing || !listing.is_active) return res.status(404).json({ hata: 'İlan bulunamadı' });

    const note = req.body.note ? String(req.body.note).trim().slice(0, 1000) : null;
    const created = await repo.create({
      listing_id: listing.id,
      student_id: uid(req),
      note: note || null,
    });

    const detail = await repo.findDetail(created.id);
    eventBus.publish(EVENTS.REQUEST_CREATED, {
      coachId: listing.coach_id,
      studentName: detail.student_name,
      listingTitle: detail.listing_title,
      requestId: created.id,
      status: created.status,
    });
    res.status(201).json(detail);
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
