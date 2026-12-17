// Sorumlu: Kerem — Ortak hata yakalayıcı. Controller'larda next(err) çağırmanız yeterli.
//
//   - Bilinçli hatalar (err.status 400–499): mesaj olduğu gibi kullanıcıya gider.
//     Örnek: throw Object.assign(new Error('Deneme bulunamadı'), { status: 404 })
//   - Beklenmeyen hatalar (status yok veya 5xx): kullanıcıya yalnızca "Sunucu hatası" gider;
//     SQL hatası, dosya yolu gibi iç ayrıntılar sadece sunucu konsoluna yazılır.
module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  // express.json(): bozuk veya çok büyük istek gövdesi
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ hata: 'İstek gövdesi geçerli bir JSON değil' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ hata: 'İstek gövdesi çok büyük' });
  }

  const status = Number(err.status || err.statusCode);
  if (status >= 400 && status < 500) {
    return res.status(status).json({ hata: err.message || 'İstek işlenemedi' });
  }

  console.error(`❌ ${req.method} ${req.originalUrl}`, err);
  res.status(status >= 500 && status < 600 ? status : 500).json({ hata: 'Sunucu hatası' });
};
