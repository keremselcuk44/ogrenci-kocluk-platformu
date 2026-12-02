// Sorumlu: Recep — /api/requests (öğrencinin koça talebi)
const router = require('express').Router();
const RequestContext = require('./RequestContext');

router.get('/', (req, res) => res.json({ modul: 'requests', durum: 'iskelet hazır' }));

// Deneme: POST /api/requests/demo-akis  -> State kalıbının çalıştığını gösterir
router.post('/demo-akis', (req, res) => {
  const r = new RequestContext('PENDING');
  const adimlar = [r.status];
  r.approve(); adimlar.push(r.status);
  r.pay();     adimlar.push(r.status);
  r.complete(); adimlar.push(r.status);
  res.json({ adimlar });
});

module.exports = router;
