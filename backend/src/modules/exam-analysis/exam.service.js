// Sorumlu: Kerem — Deneme iş mantığı (kayıt, net hesaplama, olay yayınlama)
// Route dosyası (exam.routes.js) yalnızca isteği alır ve bu servisi çağırır.
const db = require('../../config/db');
const EventBus = require('../../shared/EventBus');
const NetCalculator = require('./NetCalculator');

const { EVENTS } = EventBus;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// Hata nesnesine HTTP durum kodu ekler → errorHandler bunu kullanır
const httpError = (status, message) => Object.assign(new Error(message), { status });

const isCount = (n) => Number.isInteger(n) && n >= 0;

// İstek gövdesini doğrular ve temizlenmiş halini döndürür
function validate({ type, name, date, results }) {
  const examType = String(type || '').trim().toUpperCase();
  let calculator;
  try { calculator = new NetCalculator(examType); } catch { throw httpError(400, `Desteklenmeyen sınav türü: ${type}`); }

  const examName = name ? String(name).trim().slice(0, 150) : null;

  if (date !== undefined && date !== null && date !== '') {
    if (!DATE_REGEX.test(date) || Number.isNaN(Date.parse(date))) {
      throw httpError(400, 'Tarih YYYY-AA-GG biçiminde olmalıdır');
    }
  }

  if (!Array.isArray(results) || results.length === 0) {
    throw httpError(400, 'En az bir ders sonucu girilmelidir');
  }

  const seen = new Set();
  const rows = results.map((r, i) => {
    const subject = String(r?.subject || '').trim();
    const correct = Number(r?.correct ?? 0);
    const wrong = Number(r?.wrong ?? 0);
    const empty = Number(r?.empty ?? 0);

    if (!subject) throw httpError(400, `${i + 1}. satırda ders adı eksik`);
    if (subject.length > 50) throw httpError(400, `Ders adı en fazla 50 karakter olabilir: ${subject}`);
    if (seen.has(subject.toLocaleLowerCase('tr'))) throw httpError(400, `Aynı ders iki kez girilmiş: ${subject}`);
    seen.add(subject.toLocaleLowerCase('tr'));
    if (![correct, wrong, empty].every(isCount)) {
      throw httpError(400, `${subject}: doğru, yanlış ve boş sayıları 0 veya pozitif tam sayı olmalıdır`);
    }

    // STRATEGY: neti sınav türüne göre seçilen strateji hesaplar
    return { subject, correct, wrong, empty, net: calculator.calculate(correct, wrong) };
  });

  return { examType, examName, examDate: date || null, rows };
}

// Öğrencinin aktif koçları (talebi onaylanmış veya ödenmiş ilanların sahipleri)
async function findActiveCoachIds(studentId) {
  const { rows } = await db.query(
    `SELECT DISTINCT l.coach_id
       FROM requests r
       JOIN listings l ON l.id = r.listing_id
      WHERE r.student_id = $1 AND r.status IN ('APPROVED', 'PAID')`,
    [studentId]
  );
  return rows.map((r) => r.coach_id);
}

// Deneme bittikten sonra koçlara bildirim gitsin diye olay yayınlanır (Emir Ali dinler)
async function notifyCoaches(studentId, examName) {
  const [{ rows }, coachIds] = await Promise.all([
    db.query('SELECT name FROM users WHERE id = $1', [studentId]),
    findActiveCoachIds(studentId),
  ]);
  const studentName = rows[0]?.name;
  for (const coachId of coachIds) {
    EventBus.publish(EVENTS.EXAM_ADDED, { coachId, studentId, studentName, examName });
  }
}

// POST /api/exams → deneme + ders sonuçlarını tek işlemde (transaction) kaydeder
async function createExam(studentId, body) {
  const { examType, examName, examDate, rows } = validate(body || {});

  const client = await db.pool.connect();
  let exam;
  let results;
  try {
    await client.query('BEGIN');

    const examRes = await client.query(
      `INSERT INTO exams (student_id, exam_type, exam_name, exam_date)
       VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE))
       RETURNING id, exam_type, exam_name, to_char(exam_date, 'YYYY-MM-DD') AS exam_date, created_at`,
      [studentId, examType, examName, examDate]
    );
    exam = examRes.rows[0];

    results = [];
    for (const r of rows) {
      const { rows: saved } = await client.query(
        `INSERT INTO exam_results (exam_id, subject, correct, wrong, empty, net)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, subject, correct, wrong, empty, net`,
        [exam.id, r.subject, r.correct, r.wrong, r.empty, r.net]
      );
      results.push({ ...saved[0], net: Number(saved[0].net) }); // NUMERIC → sayı
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  // Bildirim hatası denemenin kaydını bozmasın
  notifyCoaches(studentId, examName || `${examType} denemesi`).catch((err) =>
    console.error('❌ EXAM_ADDED yayınlanamadı:', err.message)
  );

  const totalNet = Number(results.reduce((sum, r) => sum + r.net, 0).toFixed(2));
  return { deneme: { ...exam, total_net: totalNet, results } };
}

module.exports = { createExam };
