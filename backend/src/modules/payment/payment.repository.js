// Sorumlu: Recep — REPOSITORY (ödemeler)
const BaseRepository = require('../../shared/BaseRepository');
const db = require('../../config/db');

class PaymentRepository extends BaseRepository {
  constructor() { super('payments'); }

  async findByStudent(studentId) {
    const { rows } = await db.query(
      `SELECT p.*, l.title AS listing_title
       FROM payments p
       JOIN requests r ON r.id = p.request_id
       JOIN listings l ON l.id = r.listing_id
       WHERE r.student_id = $1
       ORDER BY p.created_at DESC`,
      [studentId]
    );
    return rows;
  }

  // Talebi APPROVED -> PAID yapar ve ödeme kaydı atar (tek transaction).
  // Talep artık APPROVED değilse null döner.
  async payRequest(requestId, amount) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const upd = await client.query(
        `UPDATE requests SET status = 'PAID', updated_at = NOW()
         WHERE id = $1 AND status = 'APPROVED' RETURNING *`,
        [requestId]
      );
      if (upd.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const pay = await client.query(
        `INSERT INTO payments (request_id, amount, status)
         VALUES ($1, $2, 'SUCCESS') RETURNING *`,
        [requestId, amount]
      );
      await client.query('COMMIT');
      return { request: upd.rows[0], payment: pay.rows[0] };
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }
}

module.exports = PaymentRepository;