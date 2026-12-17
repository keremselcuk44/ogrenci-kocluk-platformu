// Sorumlu: Recep — /api/listings (koç ilanları)
const router = require('express').Router();
const ListingRepository = require('./listing.repository');
const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');

const repo = new ListingRepository();

const uid = (req) => Number(req.user.id);
const isId = (v) => /^\d+$/.test(String(v));

// Sorgu parametrelerinden arama filtreleri
const filtersFrom = (q) => ({
  search: q.search,
  subject: q.subject,
  maxPrice: q.maxPrice,
  sort: q.sort,
});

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
  if (body.subject !== undefined) out.subject = String(body.subject).trim().slice(0, 50);
  if (body.price !== undefined || !partial) {
    const p = Number(body.price);
    if (body.price === undefined || body.price === '' || Number.isNaN(p) || p < 0) {
      errors.push('Fiyat 0 veya daha büyük bir sayı olmalı');
    } else out.price = p;
  }
  if (partial && body.is_active !== undefined) out.is_active = Boolean(body.is_active);

  return { out, errors };
}

// İlanı bul + sahiplik kontrolü (PUT / DELETE ortak)
async function loadOwnListing(req, res) {
  if (!isId(req.params.id)) {
    res.status(400).json({ hata: 'Geçersiz ilan numarası' });
    return null;
  }
  const listing = await repo.findById(req.params.id);
  if (!listing) {
    res.status(404).json({ hata: 'İlan bulunamadı' });
    return null;
  }
  if (listing.coach_id !== uid(req)) {
    res.status(403).json({ hata: 'Bu ilan size ait değil' });
    return null;
  }
  return listing;
}

// GET /api/listings?search=&subject=&maxPrice=&sort=   (herkese açık, yalnızca yayındaki ilanlar)
router.get('/', async (req, res, next) => {
  try {
    res.json(await repo.search(filtersFrom(req.query)));
  } catch (e) { next(e); }
});

// GET /api/listings/subjects   (filtre için branş listesi)
router.get('/subjects', async (req, res, next) => {
  try { res.json(await repo.findSubjects()); } catch (e) { next(e); }
});

// GET /api/listings/mine   (koçun kendi ilanları, pasifler dahil)
router.get('/mine', requireAuth, requireRole('coach'), async (req, res, next) => {
  try { res.json(await repo.findByCoach(uid(req), filtersFrom(req.query))); } catch (e) { next(e); }
});

// GET /api/listings/all   (yönetici: pasifler dahil tüm ilanlar)
router.get('/all', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    res.json(await repo.search({ ...filtersFrom(req.query), includeInactive: true }));
  } catch (e) { next(e); }
});

// GET /api/listings/:id   (herkese açık; pasif ilan ziyaretçiye gösterilmez)
router.get('/:id', async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ hata: 'Geçersiz ilan numarası' });
    const listing = await repo.findDetail(req.params.id);
    if (!listing || !listing.is_active) return res.status(404).json({ hata: 'İlan bulunamadı' });
    res.json(listing);
  } catch (e) { next(e); }
});

// POST /api/listings   (sadece koç; coach_id token'dan gelir)
router.post('/', requireAuth, requireRole('coach'), async (req, res, next) => {
  try {
    const { out, errors } = cleanBody(req.body, { partial: false });
    if (errors.length) return res.status(400).json({ hata: errors.join(', ') });
    const created = await repo.create({ ...out, coach_id: uid(req) });
    res.status(201).json(await repo.findDetail(created.id));
  } catch (e) { next(e); }
});

// PUT /api/listings/:id   (sadece ilanın sahibi; is_active ile yayından kaldır/yayına al)
router.put('/:id', requireAuth, requireRole('coach'), async (req, res, next) => {
  try {
    const listing = await loadOwnListing(req, res);
    if (!listing) return;

    const { out, errors } = cleanBody(req.body, { partial: true });
    if (errors.length) return res.status(400).json({ hata: errors.join(', ') });
    if (Object.keys(out).length === 0) return res.status(400).json({ hata: 'Güncellenecek alan yok' });

    await repo.update(listing.id, out);
    res.json(await repo.findDetail(listing.id));
  } catch (e) { next(e); }
});

// DELETE /api/listings/:id   (sadece ilanın sahibi)
router.delete('/:id', requireAuth, requireRole('coach'), async (req, res, next) => {
  try {
    const listing = await loadOwnListing(req, res);
    if (!listing) return;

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
