// Sorumlu: Emir Ali — Yönetici Paneli Repository
const db = require('../../config/db');

class AdminRepository {
  // E6: Herkese açık ana sayfa istatistikleri (yalnızca özet sayılar)
  async getPublicStats() {
    const { rows } = await db.query(`
      SELECT
        (SELECT COUNT(*)::int FROM users WHERE role = 'coach' AND is_active = TRUE) AS coaches,
        (SELECT COUNT(*)::int FROM users WHERE role = 'student' AND is_active = TRUE) AS students,
        (SELECT COUNT(*)::int FROM listings WHERE is_active = TRUE) AS active_listings
    `);
    const row = rows[0] || { coaches: 0, students: 0, active_listings: 0 };
    return {
      coaches: row.coaches,
      students: row.students,
      activeListings: row.active_listings,
    };
  }

  async getUsers({ role, search, isActive, page = 1, limit = 10 } = {}) {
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
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const offset = (safePage - 1) * safeLimit;

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total FROM users ${where}`,
      params
    );
    const total = countRes.rows[0]?.total ?? 0;

    const dataParams = [...params, safeLimit, offset];
    const { rows } = await db.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       ${where}
       ORDER BY created_at DESC, id DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      dataParams
    );

    return {
      users: rows,
      total,
      page: safePage,
      limit: safeLimit,
      hasMore: offset + rows.length < total,
    };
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

  async setUserRole(id, role) {
    const { rows } = await db.query(
      `UPDATE users
       SET role = $1
       WHERE id = $2
       RETURNING id, name, email, role, is_active, created_at`,
      [role, Number(id)]
    );
    return rows[0] || null;
  }

  async createCoach({ name, email, passwordHash }) {
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'coach', TRUE)
       RETURNING id, name, email, role, is_active, created_at`,
      [name, email, passwordHash]
    );
    return rows[0];
  }

  async deleteUser(id) {
    const { rows } = await db.query(
      `DELETE FROM users
       WHERE id = $1
       RETURNING id, name, email, role`,
      [Number(id)]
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
          COUNT(*) FILTER (WHERE is_active = FALSE)::int AS banned,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS new_last_7_days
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
          COUNT(*) FILTER (WHERE status IN ('PENDING', 'APPROVED', 'PAID'))::int AS active,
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
         l.subject,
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
