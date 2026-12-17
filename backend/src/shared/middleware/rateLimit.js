// Sorumlu: Kerem — Giriş denemesi sınırı (kaba kuvvetle şifre denemeyi yavaşlatır)
// Aynı IP'den 15 dakika içinde 10 HATALI giriş denemesinden sonra 429 döner.
// Başarılı girişler sayılmaz (skipSuccessfulRequests), yani doğru şifreyle giren kullanıcı etkilenmez.
//
// Not: Sayaçlar bellekte tutulur; sunucu yeniden başlayınca sıfırlanır. Uygulama bir ters vekil
// (nginx vb.) arkasında yayına alınırsa server.js'te app.set('trust proxy', 1) gerekir, yoksa
// tüm istekler vekilin IP'sinden geliyormuş gibi sayılır.
const { rateLimit } = require('express-rate-limit');

const LOGIN_WINDOW_MINUTES = 15;
const LOGIN_MAX_FAILED = 10;

const loginLimiter = rateLimit({
  windowMs: LOGIN_WINDOW_MINUTES * 60 * 1000,
  limit: LOGIN_MAX_FAILED,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7', // RateLimit ve Retry-After başlıkları
  legacyHeaders: false,
  message: {
    hata: `Çok fazla deneme yaptınız. Lütfen ${LOGIN_WINDOW_MINUTES} dakika sonra tekrar deneyin.`,
  },
});

module.exports = { loginLimiter };
