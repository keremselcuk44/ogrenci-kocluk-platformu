// Sorumlu: Recep — /api/payments (DEMO ödeme: gerçek para çekilmez!)
const router = require('express').Router();

router.get('/', (req, res) => res.json({ modul: 'payment', durum: 'iskelet hazır' }));

// TODO (Recep): POST /  { requestId, amount } -> talebi PAID durumuna geçir,
//               payments tablosuna kayıt at, PAYMENT_COMPLETED olayı yayınla

module.exports = router;
