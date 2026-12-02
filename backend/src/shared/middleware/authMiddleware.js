// Sorumlu: Kerem — Giriş kontrolü (JWT)
// Kullanım:  router.get('/gizli', requireAuth, requireRole('admin'), handler)
const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ hata: 'Giriş yapmanız gerekiyor' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ hata: 'Geçersiz oturum' });
  }
}

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ hata: 'Yetkiniz yok' });

module.exports = { requireAuth, requireRole };
