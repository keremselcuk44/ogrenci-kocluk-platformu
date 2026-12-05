// Sorumlu: Emir Ali — Sohbet Repository (messages tablosu)
const BaseRepository = require('../../shared/BaseRepository');
const db = require('../../config/db');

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

  async getContactsForUser(userId) {
    const uid = Number(userId);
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
       WHERE u.id <> $1 AND u.is_active = TRUE
       ORDER BY lm.created_at DESC NULLS LAST, u.name ASC`,
      [uid]
    );
    return rows;
  }
}

module.exports = ChatRepository;
