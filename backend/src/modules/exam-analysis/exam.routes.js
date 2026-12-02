// Sorumlu: Kerem — /api/exams
const router = require('express').Router();
const NetCalculator = require('./NetCalculator');

router.get('/', (req, res) => res.json({ modul: 'exam-analysis', durum: 'iskelet hazır' }));

// Deneme: POST /api/exams/calculate  { "type":"TYT", "correct":80, "wrong":20 }
router.post('/calculate', (req, res) => {
  const { type, correct, wrong } = req.body;
  const net = new NetCalculator(type).calculate(Number(correct), Number(wrong));
  res.json({ type, net });
});

module.exports = router;
