// Sorumlu: Kerem — /api/auth
// Yapılacak: register, login (bcrypt + JWT), me
const router = require('express').Router();
const UserFactory = require('./UserFactory');

router.get('/', (req, res) => res.json({ modul: 'auth', durum: 'iskelet hazır' }));

// Örnek: Factory ile rol nesnesi oluşturma (gerçek kayıt işlemini auth.service.js'e taşıyın)
router.post('/register', (req, res) => {
  const { name, email, role } = req.body;
  const user = UserFactory.create(role, { name, email });
  res.status(201).json({ mesaj: 'TODO: veritabanına kaydet', kullanici: user.toJSON() });
});

router.post('/login', (req, res) => res.status(501).json({ mesaj: 'TODO: Kerem' }));

module.exports = router;
