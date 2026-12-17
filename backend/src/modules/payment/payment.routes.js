// Sorumlu: Recep — /api/payments (DEMO ödeme: gerçek para çekilmez!)
const router = require('express').Router();
const PaymentRepository = require('./payment.repository');
const RequestRepository = require('../requests/request.repository');
const RequestContext = require('../requests/RequestContext');
const eventBus = require('../../shared/EventBus');
const { EVENTS } = eventBus;
const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');

const payments = new PaymentRepository();
const requests = new RequestRepository();
const uid = (req) => Number(req.user.id);

// GET /api/payments -> öğrenci: kendi ödemeleri, admin: hepsi
router.get('/', requireAuth, requireRole('student', 'admin'), async (req, res, next) => {
  try {
    if (req.user.role === 'admin') return res.json(await payments.findAll());
    res.json(await payments.findByStudent(uid(req)));
  } catch (e) { next(e); }
});

// POST /api/payments  { requestId }   (sadece talebin sahibi öğrenci)
// Kart bilgisi alınmaz ve kaydedilmez; tutar ilanın fiyatından gelir.
router.post('/', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    if (!/^\d+$/.test(String(req.body.requestId))) return res.status(400).json({ hata: 'Geçersiz talep numarası' });
    const request = await requests.findDetail(req.body.requestId);
    if (!request) return res.status(404).json({ hata: 'Talep bulunamadı' });
    // Başkasının talebi → 403
    if (request.student_id !== uid(req)) return res.status(403).json({ hata: 'Bu talep size ait değil' });
    // Yalnızca APPROVED durumundaki talep ödenebilir (State kalıbı ayrıca kontrol eder)
    if (request.status !== 'APPROVED') {
      return res.status(409).json({ hata: 'Yalnızca koçun onayladığı talepler ödenebilir' });
    }

    // State kalıbı: bu durumda ödeme yapılabilir mi?
    try { new RequestContext(request.status).pay(); }
    catch (e) { return res.status(409).json({ hata: e.message }); }

    const result = await payments.payRequest(request.id, request.listing_price);
    if (!result) return res.status(409).json({ hata: 'Talebin durumu bu arada değişti, sayfayı yenileyin' });

    // Observer coachId, studentId, studentName, amount bekliyor
    eventBus.publish(EVENTS.PAYMENT_COMPLETED, {
      coachId: request.coach_id,
      studentId: request.student_id,
      studentName: request.student_name,
      amount: result.payment.amount,
      listingTitle: request.listing_title,
      requestId: request.id,
    });

    res.status(201).json(result.payment);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ hata: 'Bu talep için ödeme zaten yapılmış' });
    next(e);
  }
});

module.exports = router;