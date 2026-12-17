// Sorumlu: Recep — REPOSITORY (talepler)
const BaseRepository = require('../../shared/BaseRepository');
const db = require('../../config/db');

// "Aktif koçluk ilişkisi" sayılan talep durumları — TEK YER.
// Koçun öğrencileri, öğrencinin koçları, sohbet kişileri ve deneme görme yetkisi bu kuralı kullanmalı.
// (Kerem'in exam.service.js > findActiveCoachIds şu an APPROVED, PAID kullanıyor; birlikte netleştirip
//  oradan da bu sabiti kullanın:  const { ACTIVE_STATUSES } = require('../requests/request.repository');)
const ACTIVE_STATUSES = ['APPROVED', 'PAID', 'COMPLETED'];

const DETAIL_SQL = `
  SELECT r.*, l.title AS listing_title, l.price AS listing_price, l.subject AS listing_subject, l.coach_id,
         s.name AS student_name, c.name AS coach_name
  FROM requests r
  JOIN listings l ON l.id = r.listing_id
  JOIN users s ON s.id = r.student_id
  JOIN users c ON c.id = l.coach_id`;

class RequestRepository extends BaseRepository {
  constructor() { super('requests'); }

  async findDetail(id) {
    const { rows } = await db.query(`${DETAIL_SQL} WHERE r.id = $1`, [id]);
    return rows[0] || null;
  }

  async findAllDetailed() {
    const { rows } = await db.query(`${DETAIL_SQL} ORDER BY r.created_at DESC`);
    return rows;
  }

  async findByStudent(studentId) {
    const { rows } = await db.query(`${DETAIL_SQL} WHERE r.student_id = $1 ORDER BY r.created_at DESC`, [studentId]);
    return rows;
  }

  async findByCoach(coachId) {
    const { rows } = await db.query(`${DETAIL_SQL} WHERE l.coach_id = $1 ORDER BY r.created_at DESC`, [coachId]);
    return rows;
  }

  // Koçun aktif öğrencileri: bu koçun ilanına talebi onaylanmış/ödenmiş/tamamlanmış öğrenciler
  // Dönen: [{ id, name, email }]
  async findActiveStudentsOfCoach(coachId) {
    const { rows } = await db.query(
      `SELECT DISTINCT u.id, u.name, u.email
         FROM requests r
         JOIN listings l ON l.id = r.listing_id
         JOIN users u ON u.id = r.student_id
        WHERE l.coach_id = $1
          AND r.status = ANY($2::text[])
          AND u.is_active = TRUE
        ORDER BY u.name`,
      [coachId, ACTIVE_STATUSES]
    );
    return rows;
  }

  // Öğrencinin aktif koçları. Dönen: [{ id, name, email }]
  async findActiveCoachesOfStudent(studentId) {
    const { rows } = await db.query(
      `SELECT DISTINCT u.id, u.name, u.email
         FROM requests r
         JOIN listings l ON l.id = r.listing_id
         JOIN users u ON u.id = l.coach_id
        WHERE r.student_id = $1
          AND r.status = ANY($2::text[])
          AND u.is_active = TRUE
        ORDER BY u.name`,
      [studentId, ACTIVE_STATUSES]
    );
    return rows;
  }

  // İki kullanıcı arasında aktif koçluk ilişkisi var mı? (diğer modüller yetki kontrolü için kullanabilir)
  async isActivePair(coachId, studentId) {
    const { rows } = await db.query(
      `SELECT 1
         FROM requests r
         JOIN listings l ON l.id = r.listing_id
        WHERE l.coach_id = $1 AND r.student_id = $2
          AND r.status = ANY($3::text[])
        LIMIT 1`,
      [coachId, studentId, ACTIVE_STATUSES]
    );
    return rows.length > 0;
  }

  // Durumu sadece hâlâ "from" ise günceller (iki kişi aynı anda işlem yaparsa biri kaybeder)
  async changeStatus(id, from, to) {
    const { rows } = await db.query(
      'UPDATE requests SET status = $1, updated_at = NOW() WHERE id = $2 AND status = $3 RETURNING *',
      [to, id, from]
    );
    return rows[0] || null;
  }
}

RequestRepository.ACTIVE_STATUSES = ACTIVE_STATUSES;

module.exports = RequestRepository;
module.exports.ACTIVE_STATUSES = ACTIVE_STATUSES;
