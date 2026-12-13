// Sorumlu: Emir Ali — Yönetici Paneli Repository
const db = require('../../config/db');

class AdminRepository {
  async getUsers({ role, search, isActive } = {}) {
    const conditions = [];
    const params = [];

    if (role && ['student', 'coach', 'admin'].includes(role)) {
      params.push(role);
      conditions.push(`role = $${params.length}`);
    }

    if (typeof isActive === 'boolean') {
      params.push(isActive);
      conditions.push(`is_active = $${params.length}`);
    }

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      conditions.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await db.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       ${where}
       ORDER BY id ASC`,
      params
    );
    return rows;
  }

  async findUserById(id) {
    const { rows } = await db.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       WHERE id = $1`,
      [Number(id)]
    );
    return rows[0] || null;
  }

  async setUserActive(id, isActive) {
    const { rows } = await db.query(
      `UPDATE users
       SET is_active = $1
       WHERE id = $2
       RETURNING id, name, email, role, is_active, created_at`,
      [Boolean(isActive), Number(id)]
    );
    return rows[0] || null;
  }

  async getStats() {
    const [usersRes, listingsRes, requestsRes, extrasRes] = await Promise.all([
      db.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE role = 'student')::int AS students,
          COUNT(*) FILTER (WHERE role = 'coach')::int AS coaches,
          COUNT(*) FILTER (WHERE role = 'admin')::int AS admins,
          COUNT(*) FILTER (WHERE is_active = TRUE)::int AS active,
          COUNT(*) FILTER (WHERE is_active = FALSE)::int AS banned
        FROM users
      `),
      db.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE is_active = TRUE)::int AS active
        FROM listings
      `),
      db.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending,
          COUNT(*) FILTER (WHERE status = 'APPROVED')::int AS approved,
          COUNT(*) FILTER (WHERE status = 'PAID')::int AS paid,
          COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS completed,
          COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled
        FROM requests
      `),
      db.query(`
        SELECT
          (SELECT COUNT(*)::int FROM exams) AS exams,
          (SELECT COUNT(*)::int FROM messages) AS messages,
          (SELECT COUNT(*)::int FROM notifications) AS notifications,
          (SELECT COUNT(*)::int FROM payments) AS payments,
          (SELECT COALESCE(SUM(amount), 0)::numeric(12,2) FROM payments WHERE status = 'SUCCESS') AS total_revenue
      `),
    ]);

    return {
      users: usersRes.rows[0],
      listings: listingsRes.rows[0],
      requests: requestsRes.rows[0],
      activity: extrasRes.rows[0],
    };
  }

  async getListings() {
    const { rows } = await db.query(
      `SELECT
         l.id,
         l.coach_id,
         u.name AS coach_name,
         u.email AS coach_email,
         l.title,
         l.description,
         l.price,
         l.is_active,
         l.created_at
       FROM listings l
       LEFT JOIN users u ON u.id = l.coach_id
       ORDER BY l.created_at DESC, l.id DESC`
    );
    return rows;
  }

  async deleteListing(id) {
    const { rows } = await db.query(
      `DELETE FROM listings
       WHERE id = $1
       RETURNING id, coach_id, title`,
      [Number(id)]
    );
    return rows[0] || null;
  }
}

module.exports = AdminRepository;
