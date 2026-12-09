// Sorumlu: Recep — /api/listings (koç ilanları)
const router = require('express').Router();
const ListingRepository = require('./listing.repository');
const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');

const repo = new ListingRepository();

// Token'dan kullanıcı numarası (payload'da id ya da userId olabilir)
const uid = (req) => Number(req.user.id ?? req.user.userId ?? req.user.sub);

// Body'den sadece izin verilen alanları al + doğrula
function cleanBody(body, { partial }) {
  const out = {};
  const errors = [];

  if (body.title !== undefined || !partial) {
    const t = String(body.title ?? '').trim();
    if (!t) errors.push('Başlık boş olamaz');
    else if (t.length > 150) errors.push('Başlık en fazla 150 karakter olabilir');
    else out.title = t;
  }
  if (body.description !== undefined) out.description = String(body.description);
  if (body.subject !== undefined) out.subject = String(body.subject).slice(0, 50);
  if (body.price !== undefined) {
    const p = Number(body.price);
    if (Number.isNaN(p) || p < 0) errors.push('Fiyat 0 veya daha büyük bir sayı olmalı');
    else out.price = p;
  }
  if (partial && body.is_active !== undefined) out.is_active = Boolean(body.is_active);

  return { out, errors };
}

// GET /api/listings?search=&maxPrice=   (herkese açık)
router.get('/', async (req, res, next) => {
  try {
    res.json(await repo.search({ search: req.query.search, maxPrice: req.query.maxPrice }));
  } catch (e) { next(e); }
});

// GET /api/listings/mine   (koçun kendi ilanları, pasifler dahil)
router.get('/mine', requireAuth, requireRole('coach'), async (req, res, next) => {
  try { res.json(await repo.findByCoach(uid(req))); } catch (e) { next(e); }
});

// GET /api/listings/:id
router.get('/:id', async (req, res, next) => {
  try {
    const listing = await repo.findById(req.params.id);
    if (!listing) return res.status(404).json({ hata: 'İlan bulunamadı' });
    res.json(listing);
  } catch (e) { next(e); }
});

// POST /api/listings   (sadece koç; coach_id token'dan gelir)
router.post('/', requireAuth, requireRole('coach'), async (req, res, next) => {
  try {
    const { out, errors } = cleanBody(req.body, { partial: false });
    if (errors.length) return res.status(400).json({ hata: errors.join(', ') });
    const created = await repo.create({ ...out, coach_id: uid(req) });
    res.status(201).json(created);
  } catch (e) { next(e); }
});

// PUT /api/listings/:id   (sadece ilanın sahibi)
router.put('/:id', requireAuth, requireRole('coach'), async (req, res, next) => {
  try {
    const listing = await repo.findById(req.params.id);
    if (!listing) return res.status(404).json({ hata: 'İlan bulunamadı' });
    if (listing.coach_id !== uid(req)) return res.status(403).json({ hata: 'Bu ilan size ait değil' });

    const { out, errors } = cleanBody(req.body, { partial: true });
    if (errors.length) return res.status(400).json({ hata: errors.join(', ') });
    if (Object.keys(out).length === 0) return res.status(400).json({ hata: 'Güncellenecek alan yok' });

    res.json(await repo.update(listing.id, out));
  } catch (e) { next(e); }
});

// DELETE /api/listings/:id   (sadece ilanın sahibi)
router.delete('/:id', requireAuth, requireRole('coach'), async (req, res, next) => {
  try {
    const listing = await repo.findById(req.params.id);
    if (!listing) return res.status(404).json({ hata: 'İlan bulunamadı' });
    if (listing.coach_id !== uid(req)) return res.status(403).json({ hata: 'Bu ilan size ait değil' });

    // Talebi olan ilan silinirse talepler ve ödemeler de CASCADE ile silinir.
    // Bu yüzden talebi olan ilan silinmez, pasife alınır.
    if (await repo.hasRequests(listing.id)) {
      await repo.update(listing.id, { is_active: false });
      return res.json({ mesaj: 'İlanın talepleri olduğu için silinmedi, pasife alındı' });
    }
    await repo.delete(listing.id);
    res.json({ mesaj: 'İlan silindi' });
  } catch (e) { next(e); }
});

module.exports = router;