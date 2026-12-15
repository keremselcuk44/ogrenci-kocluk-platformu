// Sorumlu: Emir Ali — Sohbet Repository (messages tablosu)
const BaseRepository = require('../../shared/BaseRepository');
const db = require('../../config/db');

// Aktif koç-öğrenci eşleşmesi kabul edilen talep durumları (exam.service.js ile uyumlu)
const ACTIVE_PAIR_STATUSES = ['APPROVED', 'PAID'];

class ChatRepository extends BaseRepository {
  constructor() {
    super('messages');
  }

  async saveMessage({ senderId, receiverId, content }) {
    return this.create({
      sender_id: Number(senderId),
      receiver_id: Number(receiverId),
      content: String(content).trim(),
    });
  }

  async getConversation(userId, otherUserId, { limit = 100, offset = 0 } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    const { rows } = await db.query(
      `SELECT
         m.id,
         m.sender_id,
         m.receiver_id,
         m.content,
         m.is_read,
         m.created_at,
         u.name AS sender_name
       FROM messages m
       LEFT JOIN users u ON u.id = m.sender_id
       WHERE (m.sender_id = $1 AND m.receiver_id = $2)
          OR (m.sender_id = $2 AND m.receiver_id = $1)
       ORDER BY m.created_at ASC, m.id ASC
       LIMIT $3 OFFSET $4`,
      [Number(userId), Number(otherUserId), safeLimit, safeOffset]
    );

    return rows.map((row) => ({
      ...row,
      from: row.sender_id,
      to: row.receiver_id,
      text: row.content,
      at: row.created_at,
    }));
  }

  async markConversationAsRead(receiverId, senderId) {
    const { rows } = await db.query(
      `UPDATE messages
       SET is_read = TRUE
       WHERE receiver_id = $1 AND sender_id = $2 AND is_read = FALSE
       RETURNING id`,
      [Number(receiverId), Number(senderId)]
    );
    return rows.length;
  }

  async getUserSummary(userId) {
    const { rows } = await db.query(
      `SELECT id, name, email, role, is_active
       FROM users
       WHERE id = $1`,
      [Number(userId)]
    );
    return rows[0] || null;
  }

  /**
   * İki kullanıcının birbiriyle mesajlaşma yetkisi var mı?
   * - admin: aktif her kullanıcıyla mesajlaşabilir
   * - student: yalnızca aktif koçlarıyla (APPROVED/PAID talebi olan)
   * - coach: yalnızca aktif öğrencileriyle (APPROVED/PAID talebi olan)
   */
  async canChatWith(user, otherUserId) {
    const uid = Number(user?.id);
    const otherId = Number(otherUserId);
    if (!Number.isInteger(uid) || !Number.isInteger(otherId) || uid <= 0 || otherId <= 0 || uid === otherId) {
      return false;
    }

    const other = await this.getUserSummary(otherId);
    if (!other || !other.is_active) return false;

    if (user.role === 'admin') return true;

    if (user.role === 'student') {
      const { rows } = await db.query(
        `SELECT 1
         FROM requests r
         JOIN listings l ON l.id = r.listing_id
         WHERE r.student_id = $1
           AND l.coach_id = $2
           AND r.status = ANY($3)
         LIMIT 1`,
        [uid, otherId, ACTIVE_PAIR_STATUSES]
      );
      return rows.length > 0;
    }

    if (user.role === 'coach') {
      const { rows } = await db.query(
        `SELECT 1
         FROM requests r
         JOIN listings l ON l.id = r.listing_id
         WHERE l.coach_id = $1
           AND r.student_id = $2
           AND r.status = ANY($3)
         LIMIT 1`,
        [uid, otherId, ACTIVE_PAIR_STATUSES]
      );
      return rows.length > 0;
    }

    return false;
  }

  /**
   * Rol bazlı kişi listesi:
   * - student: yalnızca aktif koçları
   * - coach: yalnızca aktif öğrencileri
   * - admin: tüm aktif kullanıcılar
   */
  async getContactsForUser(user) {
    const uid = Number(typeof user === 'object' ? user.id : user);
    const role = typeof user === 'object' ? user.role : 'admin';

    let filterClause = 'WHERE u.id <> $1 AND u.is_active = TRUE';
    const params = [uid];

    if (role === 'student') {
      params.push(ACTIVE_PAIR_STATUSES);
      filterClause = `
        WHERE u.id <> $1
          AND u.is_active = TRUE
          AND u.id IN (
            SELECT DISTINCT l.coach_id
            FROM requests r
            JOIN listings l ON l.id = r.listing_id
            WHERE r.student_id = $1 AND r.status = ANY($2)
          )`;
    } else if (role === 'coach') {
      params.push(ACTIVE_PAIR_STATUSES);
      filterClause = `
        WHERE u.id <> $1
          AND u.is_active = TRUE
          AND u.id IN (
            SELECT DISTINCT r.student_id
            FROM requests r
            JOIN listings l ON l.id = r.listing_id
            WHERE l.coach_id = $1 AND r.status = ANY($2)
          )`;
    }

    const { rows } = await db.query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.role,
         lm.content AS last_message,
         lm.created_at AS last_message_at,
         COALESCE(unread.cnt, 0)::int AS unread_count
       FROM users u
       LEFT JOIN LATERAL (
         SELECT content, created_at
         FROM messages m
         WHERE (m.sender_id = $1 AND m.receiver_id = u.id)
            OR (m.sender_id = u.id AND m.receiver_id = $1)
         ORDER BY m.created_at DESC, m.id DESC
         LIMIT 1
       ) lm ON TRUE
       LEFT JOIN (
         SELECT sender_id, COUNT(*)::int AS cnt
         FROM messages
         WHERE receiver_id = $1 AND is_read = FALSE
         GROUP BY sender_id
       ) unread ON unread.sender_id = u.id
       ${filterClause}
       ORDER BY lm.created_at DESC NULLS LAST, u.name ASC`,
      params
    );
    return rows;
  }
}

module.exports = ChatRepository;
module.exports.ACTIVE_PAIR_STATUSES = ACTIVE_PAIR_STATUSES;
