// Sorumlu: Kerem — Giriş kontrolü (JWT)
// Kullanım:  router.get('/gizli', requireAuth, requireRole('admin'), handler)
const jwt = require('jsonwebtoken');
const db = require('../../config/db');

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ hata: 'Giriş yapmanız gerekiyor' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ hata: 'Oturumunuzun süresi doldu, lütfen tekrar giriş yapın' });
  }

  // Token geçerli olsa bile hesap sonradan engellenmiş/silinmiş olabilir; rol de değişmiş olabilir.
  try {
    const { rows } = await db.query('SELECT id, role, is_active FROM users WHERE id = $1', [payload.id]);
    const row = rows[0];
    if (!row) return res.status(401).json({ hata: 'Geçersiz oturum' });
    // 401: oturum artık geçersiz → api/client.js bunu görünce kullanıcıyı otomatik çıkış yaptırır.
    // (403 dönseydi engellenen kullanıcının sayfası açık kalır, sadece istekleri hata verirdi.)
    if (!row.is_active) return res.status(401).json({ hata: 'Hesabınız askıya alınmış' });
    req.user = { id: row.id, role: row.role };
    next();
  } catch (err) {
    next(err);
  }
}

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ hata: 'Bu işlem için yetkiniz yok' });

module.exports = { requireAuth, requireRole };
