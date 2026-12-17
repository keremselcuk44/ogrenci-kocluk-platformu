// Sorumlu: Kerem — Auth iş mantığı (kayıt, giriş, oturumdaki kullanıcı)
// Route dosyası (auth.routes.js) yalnızca isteği alır ve bu servisi çağırır.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const db = require('../../config/db');
const BaseRepository = require('../../shared/BaseRepository');
const UserFactory = require('./UserFactory');

const users = new BaseRepository('users');

// Dışarıdan kayıtla alınabilecek roller (admin hesabı herkese açık kayıtla oluşturulamaz)
const PUBLIC_ROLES = ['student', 'coach'];
const MIN_PASSWORD_LENGTH = 6;
const NAME_MIN = 2;
const NAME_MAX = 100; // users.name VARCHAR(100)
const TOKEN_EXPIRES_IN = '7d';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hata nesnesine HTTP durum kodu ekler → errorHandler bunu kullanır
const httpError = (status, message) => Object.assign(new Error(message), { status });

// Veritabanı satırını Factory üzerinden rol nesnesine çevirir (password_hash dışarı çıkmaz)
const toUser = (row) => UserFactory.create(row.role, { id: row.id, name: row.name, email: row.email });

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });

// Ad kuralı kayıt ve profil güncellemede aynı: 2–100 karakter
function validateName(name) {
  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    throw httpError(400, `Ad ${NAME_MIN}–${NAME_MAX} karakter arasında olmalıdır`);
  }
}

// Giriş/kayıt sonrası istemciye dönen ortak yanıt
const session = (user) => ({ token: signToken(user), kullanici: user.toJSON() });

async function findByEmail(email) {
  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

async function register({ name, email, password, role = 'student' }) {
  name = String(name || '').trim();
  email = String(email || '').trim().toLowerCase();
  password = String(password || '');

  if (!name || !email || !password) throw httpError(400, 'Ad, e-posta ve şifre zorunludur');
  validateName(name);
  if (!EMAIL_REGEX.test(email)) throw httpError(400, 'Geçerli bir e-posta adresi girin');
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw httpError(400, `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır`);
  }

  // Rol doğrulaması Factory'de: bilinmeyen rol → hata
  try { UserFactory.create(role, { name, email }); } catch { throw httpError(400, `Geçersiz rol: ${role}`); }
  if (!PUBLIC_ROLES.includes(role)) throw httpError(403, 'Bu rolle kayıt olunamaz');

  if (await findByEmail(email)) throw httpError(409, 'Bu e-posta adresi zaten kayıtlı');

  try {
    const password_hash = await bcrypt.hash(password, 10);
    const row = await users.create({ name, email, password_hash, role });
    return session(toUser(row));
  } catch (err) {
    // Aynı anda iki kayıt isteği gelirse UNIQUE kısıtı yakalar
    if (err.code === '23505') throw httpError(409, 'Bu e-posta adresi zaten kayıtlı');
    throw err;
  }
}

async function login({ email, password }) {
  email = String(email || '').trim().toLowerCase();
  password = String(password || '');
  if (!email || !password) throw httpError(400, 'E-posta ve şifre zorunludur');

  const row = await findByEmail(email);
  // Kullanıcı yok / şifre yanlış ayrımı yapılmaz (hangi e-postaların kayıtlı olduğu sızmasın)
  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    throw httpError(401, 'E-posta veya şifre hatalı');
  }
  if (!row.is_active) throw httpError(403, 'Hesabınız askıya alınmış');

  return session(toUser(row));
}

async function getCurrentUser(id) {
  const row = await users.findById(id);
  if (!row || !row.is_active) throw httpError(401, 'Geçersiz oturum');
  return { kullanici: toUser(row).toJSON() };
}

// Profil güncelleme: şimdilik yalnızca ad değiştirilebilir (e-posta benzersiz kimliktir)
async function updateProfile(id, { name }) {
  name = String(name || '').trim();
  if (!name) throw httpError(400, 'Ad boş olamaz');
  validateName(name);
  const row = await users.update(id, { name });
  if (!row || !row.is_active) throw httpError(401, 'Geçersiz oturum');
  return { kullanici: toUser(row).toJSON() };
}

async function changePassword(id, { currentPassword, newPassword }) {
  currentPassword = String(currentPassword || '');
  newPassword = String(newPassword || '');
  if (!currentPassword || !newPassword) throw httpError(400, 'Mevcut ve yeni şifre zorunludur');
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    throw httpError(400, `Yeni şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır`);
  }
  const row = await users.findById(id);
  if (!row || !row.is_active) throw httpError(401, 'Geçersiz oturum');
  if (!(await bcrypt.compare(currentPassword, row.password_hash))) {
    throw httpError(400, 'Mevcut şifre hatalı');
  }
  await users.update(id, { password_hash: await bcrypt.hash(newPassword, 10) });
  return { mesaj: 'Şifreniz güncellendi' };
}

module.exports = { register, login, getCurrentUser, updateProfile, changePassword };
