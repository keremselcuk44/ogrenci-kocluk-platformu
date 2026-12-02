// Sorumlu: Recep — REPOSITORY KALIBI
// Tüm modüller veritabanına bu sınıftan türeyen repository'ler üzerinden erişir.
// Örnek kullanım:
//   class ListingRepository extends BaseRepository { constructor() { super('listings'); } }
const db = require('../config/db');

class BaseRepository {
  constructor(tableName) {
    this.table = tableName;
  }

  async findAll() {
    const { rows } = await db.query(`SELECT * FROM ${this.table} ORDER BY id`);
    return rows;
  }

  async findById(id) {
    const { rows } = await db.query(`SELECT * FROM ${this.table} WHERE id = $1`, [id]);
    return rows[0] || null;
  }

  async create(data) {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await db.query(
      `INSERT INTO ${this.table} (${keys.join(', ')}) VALUES (${placeholders}) RETURNING *`,
      values
    );
    return rows[0];
  }

  async update(id, data) {
    const keys = Object.keys(data);
    const set = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
    const { rows } = await db.query(
      `UPDATE ${this.table} SET ${set} WHERE id = $${keys.length + 1} RETURNING *`,
      [...Object.values(data), id]
    );
    return rows[0];
  }

  async delete(id) {
    await db.query(`DELETE FROM ${this.table} WHERE id = $1`, [id]);
  }
}

module.exports = BaseRepository;
