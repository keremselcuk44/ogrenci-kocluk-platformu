// Sorumlu: Kerem — Deneme iş mantığı (kayıt, listeleme, detay, net hesaplama, olay yayınlama)
// Route dosyası (exam.routes.js) yalnızca isteği alır ve bu servisi çağırır.
const db = require('../../config/db');
const EventBus = require('../../shared/EventBus');
const NetCalculator = require('./NetCalculator');

const { EVENTS } = EventBus;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ID_REGEX = /^\d+$/;

// Hata nesnesine HTTP durum kodu ekler → errorHandler bunu kullanır
const httpError = (status, message) => Object.assign(new Error(message), { status });

const isCount = (n) => Number.isInteger(n) && n >= 0;

const parseId = (value, label) => {
  if (!ID_REGEX.test(String(value))) throw httpError(400, `Geçersiz ${label}`);
  return Number(value);
};

const parseType = (type) => {
  const examType = String(type || '').trim().toUpperCase();
  if (!NetCalculator.types.includes(examType)) throw httpError(400, `Desteklenmeyen sınav türü: ${type}`);
  return examType;
};

// İstek gövdesini doğrular ve temizlenmiş halini döndürür
function validate({ type, name, date, results }) {
  const examType = parseType(type);
  const calculator = new NetCalculator(examType);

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
    // Ders adı stratejinin listesinden doğrulanır, kayıtta resmi adı kullanılır ("türkçe" → "Türkçe")
    const found = calculator.findSubject(r?.subject);
    if (!found) {
      const label = r?.subject ? `"${r.subject}"` : `${i + 1}. satırdaki ders`;
      throw httpError(400, `${label} ${examType} dersleri arasında yok. Geçerli dersler: ${Object.keys(calculator.subjects).join(', ')}`);
    }
    const subject = found.name;
    if (seen.has(subject)) throw httpError(400, `Aynı ders iki kez girilmiş: ${subject}`);
    seen.add(subject);

    const correct = Number(r.correct ?? 0);
    const wrong = Number(r.wrong ?? 0);
    if (!isCount(correct) || !isCount(wrong)) {
      throw httpError(400, `${subject}: doğru ve yanlış sayıları 0 veya pozitif tam sayı olmalıdır`);
    }
    // Boş verilmezse kalan sorular boş sayılır
    const empty = r.empty === undefined || r.empty === null || r.empty === ''
      ? found.questions - correct - wrong
      : Number(r.empty);
    if (!isCount(empty) || correct + wrong + empty > found.questions) {
      throw httpError(400, `${subject}: doğru + yanlış + boş toplamı ${found.questions} soruyu geçemez`);
    }

    // STRATEGY: neti sınav türüne göre seçilen strateji hesaplar
    return { subject, correct, wrong, empty, net: calculator.calculate(correct, wrong) };
  });

  return { examType, examName, examDate: date || null, rows };
}

// Bir koçun "aktif" saydığı talep durumları. canView, bildirim ve öğrenci listesi aynı kuralı kullanır.
const ACTIVE_STATUSES = ['APPROVED', 'PAID'];

// Öğrencinin aktif koçları (talebi onaylanmış veya ödenmiş ilanların sahipleri)
async function findActiveCoachIds(studentId) {
  const { rows } = await db.query(
    `SELECT DISTINCT l.coach_id
       FROM requests r
       JOIN listings l ON l.id = r.listing_id
      WHERE r.student_id = $1 AND r.status = ANY($2)`,
    [studentId, ACTIVE_STATUSES]
  );
  return rows.map((r) => r.coach_id);
}

// GET /api/exams/students → koçun denemelerini görebileceği aktif öğrenciler (engellenenler hariç)
// canView ile aynı kural: koç burada listelenmeyen öğrencinin denemesini göremez.
async function listStudents(user) {
  if (user.role !== 'coach') throw httpError(403, 'Bu işlem için yetkiniz yok');
  const { rows } = await db.query(
    `SELECT DISTINCT u.id, u.name, u.email
       FROM requests r
       JOIN listings l ON l.id = r.listing_id
       JOIN users u ON u.id = r.student_id
      WHERE l.coach_id = $1 AND r.status = ANY($2) AND u.is_active = TRUE
      ORDER BY u.name ASC`,
    [user.id, ACTIVE_STATUSES]
  );
  return { ogrenciler: rows };
}

// Kim kimin denemesini görebilir: öğrenci kendisininkini, koç aktif öğrencisininkini, admin herkesinkini
async function canView(user, studentId) {
  if (user.role === 'admin') return true;
  if (user.role === 'student') return user.id === studentId;
  if (user.role === 'coach') return (await findActiveCoachIds(studentId)).includes(user.id);
  return false;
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

const RESULT_COLUMNS = 'id, subject, correct, wrong, empty, net::float AS net';
const totalOf = (results) => Number(results.reduce((sum, r) => sum + r.net, 0).toFixed(2));

// POST /api/exams → deneme + ders sonuçlarını tek işlemde (transaction) kaydeder
async function createExam(studentId, body) {
  const { examType, examName, examDate, rows } = validate(body || {});

  const client = await db.pool.connect();
  let exam;
  const results = [];
  try {
    await client.query('BEGIN');

    const examRes = await client.query(
      `INSERT INTO exams (student_id, exam_type, exam_name, exam_date)
       VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE))
       RETURNING id, exam_type, exam_name, to_char(exam_date, 'YYYY-MM-DD') AS exam_date, created_at`,
      [studentId, examType, examName, examDate]
    );
    exam = examRes.rows[0];

    for (const r of rows) {
      const { rows: saved } = await client.query(
        `INSERT INTO exam_results (exam_id, subject, correct, wrong, empty, net)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${RESULT_COLUMNS}`,
        [exam.id, r.subject, r.correct, r.wrong, r.empty, r.net]
      );
      results.push(saved[0]);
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

  return { deneme: { ...exam, total_net: totalOf(results), results } };
}

// Öğrenci kendisine bakar; koç/admin ?studentId= ile bir öğrenciye bakar (yetkisi varsa)
async function resolveStudentId(user, query) {
  let studentId = user.id;
  if (user.role !== 'student') {
    if (query.studentId === undefined) throw httpError(400, 'studentId parametresi gereklidir');
    studentId = parseId(query.studentId, 'öğrenci numarası');
  }
  if (!(await canView(user, studentId))) throw httpError(403, 'Bu öğrencinin denemelerini görme yetkiniz yok');
  return studentId;
}

// GET /api/exams → öğrencinin denemeleri (yeniden eskiye) ve toplam netleri
// Öğrenci kendi denemelerini görür; koç/admin ?studentId= ile bir öğrencinin denemelerini görür.
// ?type=TYT gibi sınav türüne göre süzülebilir.
async function listExams(user, query = {}) {
  const studentId = await resolveStudentId(user, query);

  const params = [studentId];
  let typeFilter = '';
  if (query.type) {
    params.push(parseType(query.type));
    typeFilter = 'AND e.exam_type = $2';
  }

  const { rows } = await db.query(
    `SELECT e.id, e.exam_type, e.exam_name,
            to_char(e.exam_date, 'YYYY-MM-DD') AS exam_date,
            COALESCE(ROUND(SUM(r.net), 2), 0)::float AS total_net,
            COUNT(r.id)::int AS subject_count
       FROM exams e
       LEFT JOIN exam_results r ON r.exam_id = e.id
      WHERE e.student_id = $1 ${typeFilter}
      GROUP BY e.id
      ORDER BY e.exam_date DESC, e.id DESC`,
    params
  );
  return { denemeler: rows };
}

// GET /api/exams/:id → tek denemenin ders bazında detayı
async function getExam(user, id) {
  const examId = parseId(id, 'deneme numarası');
  const { rows } = await db.query(
    `SELECT id, student_id, exam_type, exam_name,
            to_char(exam_date, 'YYYY-MM-DD') AS exam_date, created_at
       FROM exams WHERE id = $1`,
    [examId]
  );
  const exam = rows[0];
  // Yetkisi olmayan kişiye "yok" denir; böylece başkasının denemesinin var olduğu da sızmaz
  if (!exam || !(await canView(user, exam.student_id))) throw httpError(404, 'Deneme bulunamadı');

  const { rows: results } = await db.query(
    `SELECT ${RESULT_COLUMNS} FROM exam_results WHERE exam_id = $1 ORDER BY id`,
    [examId]
  );
  return { deneme: { ...exam, total_net: totalOf(results), results } };
}

// DELETE /api/exams/:id → yalnızca denemenin sahibi öğrenci siler (ders sonuçları CASCADE ile gider)
async function deleteExam(user, id) {
  const examId = parseId(id, 'deneme numarası');
  // Sahiplik sorgunun içinde: başkasının denemesi için de "bulunamadı" denir, varlığı sızmaz
  const { rowCount } = await db.query('DELETE FROM exams WHERE id = $1 AND student_id = $2', [examId, user.id]);
  if (rowCount === 0) throw httpError(404, 'Deneme bulunamadı');
  return { silindi: examId };
}

const round2 = (n) => Number(n.toFixed(2));
const average = (nums) => round2(nums.reduce((a, b) => a + b, 0) / nums.length);

// GET /api/exams/stats → seçilen sınav türünde ders ortalamaları, en iyi/kötü ders, gelişim yüzdesi
// Farklı türlerin netleri karşılaştırılamaz; ?type verilmezse en son girilen denemenin türü kullanılır.
async function getStats(user, query = {}) {
  const studentId = await resolveStudentId(user, query);

  let examType = query.type ? parseType(query.type) : null;
  if (!examType) {
    const { rows } = await db.query(
      'SELECT exam_type FROM exams WHERE student_id = $1 ORDER BY exam_date DESC, id DESC LIMIT 1',
      [studentId]
    );
    examType = rows[0]?.exam_type;
  }
  const empty = { exam_type: examType || null, exam_count: 0, average_net: null, subjects: [], best_subject: null, worst_subject: null, improvement: null, grafik: [] };
  if (!examType) return { istatistik: empty };

  // Denemeler eskiden yeniye (gelişim ve grafik için) ve ders satırları
  const { rows: exams } = await db.query(
    `SELECT e.id, e.exam_name, to_char(e.exam_date, 'YYYY-MM-DD') AS exam_date,
            COALESCE(ROUND(SUM(r.net), 2), 0)::float AS total_net
       FROM exams e
       LEFT JOIN exam_results r ON r.exam_id = e.id
      WHERE e.student_id = $1 AND e.exam_type = $2
      GROUP BY e.id
      ORDER BY e.exam_date ASC, e.id ASC`,
    [studentId, examType]
  );
  if (exams.length === 0) return { istatistik: empty };

  const { rows: results } = await db.query(
    `SELECT r.subject, r.net::float AS net
       FROM exam_results r
       JOIN exams e ON e.id = r.exam_id
      WHERE e.student_id = $1 AND e.exam_type = $2`,
    [studentId, examType]
  );

  // Ders ortalamaları. Soru sayıları farklı olduğu için (ör. Türkçe 40, Fen 20) dersler
  // ham nete göre değil başarı yüzdesine (ortalama net / soru sayısı) göre karşılaştırılır.
  const calculator = new NetCalculator(examType);
  const bySubject = {};
  for (const r of results) (bySubject[r.subject] ||= []).push(r.net);

  const subjects = Object.entries(bySubject).map(([subject, nets]) => {
    const questions = calculator.findSubject(subject)?.questions ?? null;
    const average_net = average(nets);
    return {
      subject,
      exam_count: nets.length,
      average_net,
      question_count: questions,
      success_rate: questions ? round2((average_net / questions) * 100) : null,
    };
  }).sort((a, b) => (b.success_rate ?? -Infinity) - (a.success_rate ?? -Infinity));

  const ranked = subjects.filter((s) => s.success_rate !== null);
  const pick = (s) => (s ? { subject: s.subject, average_net: s.average_net, success_rate: s.success_rate } : null);

  // Gelişim yüzdesi: ilk denemeden son denemeye toplam netteki değişim
  let improvement = null;
  if (exams.length >= 2) {
    const first = exams[0].total_net;
    const last = exams[exams.length - 1].total_net;
    improvement = {
      first_net: first,
      last_net: last,
      difference: round2(last - first),
      percent: first > 0 ? round2(((last - first) / first) * 100) : null, // ilk net 0 veya negatifse yüzde anlamsız
    };
  }

  return {
    istatistik: {
      exam_type: examType,
      exam_count: exams.length,
      average_net: average(exams.map((e) => e.total_net)),
      subjects,
      best_subject: pick(ranked[0]),
      worst_subject: ranked.length > 1 ? pick(ranked[ranked.length - 1]) : null,
      improvement,
      // Kenan'ın grafiği için: [{ ad, net, tarih }] eskiden yeniye
      grafik: exams.map((e) => ({ ad: e.exam_name || `${examType} denemesi`, net: e.total_net, tarih: e.exam_date })),
    },
  };
}

module.exports = { createExam, listExams, getExam, getStats, deleteExam, listStudents };
