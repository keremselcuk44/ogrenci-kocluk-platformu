// Sorumlu: Kerem — /api/exams
// İş mantığı exam.service.js içinde; burada yalnızca istek → servis → yanıt akışı var.
// Tüm uçlar giriş ister (Header: Authorization: Bearer <token>), /calculate hariç.
//
// POST /api/exams   (yalnızca öğrenci)
//   {
//     "type": "TYT",                      // TYT | AYT | LGS
//     "name": "Özdebir TYT-3",            // isteğe bağlı
//     "date": "2026-12-08",               // isteğe bağlı, varsayılan bugün
//     "results": [
//       { "subject": "Türkçe",    "correct": 32, "wrong": 6, "empty": 2 },
//       { "subject": "Matematik", "correct": 25, "wrong": 8 }          // empty verilmezse kalan sorular boş sayılır
//     ]
//   }
//   → 201 { deneme: { id, exam_type, exam_name, exam_date, total_net, results: [{ subject, correct, wrong, empty, net }] } }
//   Ders adları ve soru sayıları NetCalculator.js'teki stratejilerden doğrulanır
//   (ör. TYT: Türkçe 40, Sosyal Bilimler 20, Matematik 40, Fen Bilimleri 20).
//   Her dersin neti NetCalculator (Strategy) ile hesaplanır, öğrencinin aktif koçlarına EXAM_ADDED yayınlanır.
//
// GET /api/exams                    → { denemeler: [{ id, exam_type, exam_name, exam_date, total_net, subject_count }] }
//   Öğrenci: kendi denemeleri · Koç/Admin: ?studentId=3 zorunlu (koç yalnızca aktif öğrencisini görür)
//   İsteğe bağlı süzme: ?type=TYT
//
// GET /api/exams/stats              → seçilen türde analiz (yetki ve ?studentId kuralı listeyle aynı)
//   ?type=TYT isteğe bağlı; verilmezse en son girilen denemenin türü kullanılır.
//   {
//     istatistik: {
//       exam_type, exam_count, average_net,                      // ortalama toplam net
//       subjects: [{ subject, exam_count, average_net, question_count, success_rate }],  // ders ortalamaları
//       best_subject / worst_subject: { subject, average_net, success_rate },          // başarı yüzdesine göre
//       improvement: { first_net, last_net, difference, percent } | null,              // ilk → son deneme
//       grafik: [{ ad, net, tarih }]                                                   // Kenan'ın grafiği için
//     }
//   }
//
// GET /api/exams/:id                → { deneme: { ..., total_net, results: [...] } }  (ders bazında detay)
//
// GET /api/exams/students  (yalnızca koç) → { ogrenciler: [{ id, name, email }] }
//   Koçun denemelerini görebileceği aktif öğrencileri (talebi onaylanmış/ödenmiş) listeler.
//
// DELETE /api/exams/:id  (yalnızca denemenin sahibi öğrenci) → { silindi: id }
//
// GET /api/exams/subjects?type=TYT  → deneme formu için dersler ve soru sayıları
//   { type: "TYT", wrong_per_correct: 4, subjects: [{ subject: "Türkçe", questions: 40 }, ...] }
//
// POST /api/exams/calculate  { "type": "TYT", "correct": 80, "wrong": 20 }  → kayıt yapmadan net hesaplar
//
// NOT: Yeni GET uçları /:id'den ÖNCE tanımlanmalı, yoksa "stats" gibi yollar bir id sanılır.
const router = require('express').Router();
const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');
const NetCalculator = require('./NetCalculator');
const examService = require('./exam.service');

router.get('/', requireAuth, async (req, res, next) => {
  try { res.json(await examService.listExams(req.user, req.query)); } catch (err) { next(err); }
});

router.get('/stats', requireAuth, async (req, res, next) => {
  try { res.json(await examService.getStats(req.user, req.query)); } catch (err) { next(err); }
});

router.get('/students', requireAuth, requireRole('coach'), async (req, res, next) => {
  try { res.json(await examService.listStudents(req.user)); } catch (err) { next(err); }
});

router.get('/subjects', requireAuth, (req, res) => {
  const type = String(req.query.type || '').trim().toUpperCase();
  if (!NetCalculator.types.includes(type)) {
    return res.status(400).json({ hata: `Desteklenmeyen sınav türü: ${req.query.type ?? ''}. Geçerli türler: ${NetCalculator.types.join(', ')}` });
  }
  const calc = new NetCalculator(type);
  res.json({ type, wrong_per_correct: calc.wrongPerCorrect, subjects: calc.subjectList });
});

router.post('/', requireAuth, requireRole('student'), async (req, res, next) => {
  try { res.status(201).json(await examService.createExam(req.user.id, req.body)); } catch (err) { next(err); }
});

router.post('/calculate', (req, res) => {
  const { type, correct, wrong } = req.body;
  if (!NetCalculator.types.includes(type)) return res.status(400).json({ hata: `Desteklenmeyen sınav türü: ${type}` });
  const net = new NetCalculator(type).calculate(Number(correct), Number(wrong));
  res.json({ type, net });
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try { res.json(await examService.getExam(req.user, req.params.id)); } catch (err) { next(err); }
});

router.delete('/:id', requireAuth, requireRole('student'), async (req, res, next) => {
  try { res.json(await examService.deleteExam(req.user, req.params.id)); } catch (err) { next(err); }
});

module.exports = router;
