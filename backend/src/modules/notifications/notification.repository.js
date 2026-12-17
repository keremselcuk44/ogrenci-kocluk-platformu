// Sorumlu: Emir Ali — Bildirimler Repository (notifications tablosu)
const BaseRepository = require('../../shared/BaseRepository');
const db = require('../../config/db');

class NotificationRepository extends BaseRepository {
  constructor() {
    super('notifications');
  }

  async createNotification({ userId, type, message }) {
    return this.create({
      user_id: Number(userId),
      type: String(type || 'genel').slice(0, 30),
      message: String(message),
    });
  }

  async findByUser(userId, { limit = 50, onlyUnread = false } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const params = [Number(userId), safeLimit];
    const unreadClause = onlyUnread ? 'AND is_read = FALSE' : '';
    const { rows } = await db.query(
      `SELECT id, user_id, type, message, is_read, created_at
       FROM notifications
       WHERE user_id = $1 ${unreadClause}
       ORDER BY created_at DESC, id DESC
       LIMIT $2`,
      params
    );
    return rows;
  }

  async countUnread(userId) {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS count
       FROM notifications
       WHERE user_id = $1 AND is_read = FALSE`,
      [Number(userId)]
    );
    return rows[0]?.count ?? 0;
  }

  async markAsRead(id, userId) {
    const { rows } = await db.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING id, user_id, type, message, is_read, created_at`,
      [Number(id), Number(userId)]
    );
    return rows[0] || null;
  }

  async markAllAsRead(userId) {
    const { rows } = await db.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1 AND is_read = FALSE
       RETURNING id`,
      [Number(userId)]
    );
    return rows.length;
  }

  async markByTypeAsRead(userId, type) {
    const { rows } = await db.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1 AND type = $2 AND is_read = FALSE
       RETURNING id`,
      [Number(userId), String(type)]
    );
    return rows.length;
  }
}

module.exports = NotificationRepository;
