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
    const unreadClause = onlyUnread ? 'AND n.is_read = FALSE' : '';
    const { rows } = await db.query(
      `SELECT
         n.id,
         n.user_id,
         n.type,
         n.message,
         n.is_read,
         n.created_at,
         CASE
           WHEN n.type = 'mesaj' THEN (
             SELECT m.sender_id
             FROM messages m
             WHERE m.receiver_id = n.user_id
               AND m.created_at <= n.created_at + INTERVAL '10 seconds'
             ORDER BY ABS(EXTRACT(EPOCH FROM (m.created_at - n.created_at))) ASC
             LIMIT 1
           )
           ELSE NULL
         END AS sender_id
       FROM notifications n
       WHERE n.user_id = $1 ${unreadClause}
       ORDER BY n.created_at DESC, n.id DESC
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
