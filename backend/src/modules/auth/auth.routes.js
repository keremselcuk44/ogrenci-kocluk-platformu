// Sorumlu: Kerem — /api/auth
// İş mantığı auth.service.js içinde; burada yalnızca istek → servis → yanıt akışı var.
//
// ┌─────────────────────────────────────────────────────────────────────┐
// │ VARSAYILAN TEST HESAPLARI (database/init/02_seed.sql)                │
// │ Hepsinin şifresi: 123456                                             │
// │                                                                      │
// │   admin@koc.com   → admin   (Yönetici)                               │
// │   ayse@koc.com    → coach   (Ayşe Koç)                               │
// │   mehmet@koc.com  → student (Mehmet Öğrenci)                         │
// │                                                                      │
// │ Not: admin hesabı kayıt ekranından AÇILAMAZ; yalnızca seed ile gelir.│
// │ Hesaplar görünmüyorsa: docker compose down -v && docker compose up   │
// └─────────────────────────────────────────────────────────────────────┘
//
// Kullanım örnekleri:
//   POST /api/auth/register  { "name", "email", "password", "role": "student" | "coach" }
//   POST /api/auth/login     { "email": "ayse@koc.com", "password": "123456" }
//        → { token, kullanici }
//   GET  /api/auth/me        Header → Authorization: Bearer <token>
//   PATCH /api/auth/me       { "name" }                          → { kullanici }
//   PATCH /api/auth/password { "currentPassword", "newPassword" } → { mesaj }
//
// Diğer modüllerde korumalı route yazmak için:
//   const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');
//   router.post('/', requireAuth, requireRole('coach'), handler);   // req.user = { id, role }
const router = require('express').Router();
const { requireAuth } = require('../../shared/middleware/authMiddleware');
const { loginLimiter } = require('../../shared/middleware/rateLimit');
const authService = require('./auth.service');

router.get('/', (req, res) => res.json({ modul: 'auth', durum: 'çalışıyor' }));

router.post('/register', async (req, res, next) => {
  try { res.status(201).json(await authService.register(req.body)); } catch (err) { next(err); }
});

// Aynı IP'den 15 dakikada 10 hatalı denemeden sonra 429 "Çok fazla deneme" (rateLimit.js)
router.post('/login', loginLimiter, async (req, res, next) => {
  try { res.json(await authService.login(req.body)); } catch (err) { next(err); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try { res.json(await authService.getCurrentUser(req.user.id)); } catch (err) { next(err); }
});

router.patch('/me', requireAuth, async (req, res, next) => {
  try { res.json(await authService.updateProfile(req.user.id, req.body)); } catch (err) { next(err); }
});

router.patch('/password', requireAuth, async (req, res, next) => {
  try { res.json(await authService.changePassword(req.user.id, req.body)); } catch (err) { next(err); }
});

module.exports = router;
