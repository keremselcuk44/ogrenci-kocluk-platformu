// Ortak hata yakalayıcı — controller'larda next(err) çağırmanız yeterli.
module.exports = (err, req, res, next) => {
  console.error('❌', err.message);
  res.status(err.status || 500).json({ hata: err.message || 'Sunucu hatası' });
};
