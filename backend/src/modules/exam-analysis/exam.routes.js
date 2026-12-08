// Sorumlu: Kerem — /api/exams
// İş mantığı exam.service.js içinde; burada yalnızca istek → servis → yanıt akışı var.
//
// POST /api/exams   (yalnızca öğrenci · Header: Authorization: Bearer <token>)
//   {
//     "type": "TYT",                      // TYT | AYT | LGS
//     "name": "Özdebir TYT-3",            // isteğe bağlı
//     "date": "2026-12-08",               // isteğe bağlı, varsayılan bugün
//     "results": [
//       { "subject": "Türkçe",    "correct": 32, "wrong": 6, "empty": 2 },
//       { "subject": "Matematik", "correct": 25, "wrong": 8, "empty": 7 }
//     ]
//   }
//   → 201 { deneme: { id, exam_type, exam_name, exam_date, total_net, results: [{ subject, correct, wrong, empty, net }] } }
//   Her dersin neti NetCalculator (Strategy) ile hesaplanır, öğrencinin aktif koçlarına EXAM_ADDED olayı yayınlanır.
//
// POST /api/exams/calculate  { "type": "TYT", "correct": 80, "wrong": 20 }  → kayıt yapmadan net hesaplar
const router = require('express').Router();
const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');
const NetCalculator = require('./NetCalculator');
const examService = require('./exam.service');

router.get('/', (req, res) => res.json({ modul: 'exam-analysis', durum: 'iskelet hazır' }));

router.post('/', requireAuth, requireRole('student'), async (req, res, next) => {
  try { res.status(201).json(await examService.createExam(req.user.id, req.body)); } catch (err) { next(err); }
});

router.post('/calculate', (req, res) => {
  const { type, correct, wrong } = req.body;
  const net = new NetCalculator(type).calculate(Number(correct), Number(wrong));
  res.json({ type, net });
});

module.exports = router;
