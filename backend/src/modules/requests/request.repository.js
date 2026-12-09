// Sorumlu: Recep — REPOSITORY (talepler)
const BaseRepository = require('../../shared/BaseRepository');
const db = require('../../config/db');

const DETAIL_SQL = `
  SELECT r.*, l.title AS listing_title, l.price AS listing_price, l.coach_id,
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

  async findByStudent(studentId) {
    const { rows } = await db.query(`${DETAIL_SQL} WHERE r.student_id = $1 ORDER BY r.created_at DESC`, [studentId]);
    return rows;
  }

  async findByCoach(coachId) {
    const { rows } = await db.query(`${DETAIL_SQL} WHERE l.coach_id = $1 ORDER BY r.created_at DESC`, [coachId]);
    return rows;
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

module.exports = RequestRepository;