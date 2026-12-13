// Sorumlu: Recep — REPOSITORY KALIBI
// Tüm modüller veritabanına bu sınıftan türeyen repository'ler üzerinden erişir.
// Örnek kullanım:
//   class ListingRepository extends BaseRepository { constructor() { super('listings'); } }
//   await listingRepo.findWhere({ coach_id: 2, is_active: true });
const db = require('../config/db');

// Kolon adları SQL'e gömüldüğü için sadece güvenli adlara izin veriyoruz.
const COLUMN_RE = /^[a-z_][a-z0-9_]*$/;

function checkColumns(keys) {
  for (const k of keys) {
    if (!COLUMN_RE.test(k)) throw new Error(`Gecersiz kolon adi: ${k}`);
  }
}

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

  // kosul: { kolon: deger }  ->  WHERE kolon = deger AND ...
  // deger null ise IS NULL olur. Boş kosul tüm kayıtları getirir.
  async findWhere(kosul = {}) {
    const keys = Object.keys(kosul);
    if (keys.length === 0) return this.findAll();
    checkColumns(keys);

    const values = [];
    const parts = keys.map((k) => {
      if (kosul[k] === null) return `${k} IS NULL`;
      values.push(kosul[k]);
      return `${k} = $${values.length}`;
    });

    const { rows } = await db.query(
      `SELECT * FROM ${this.table} WHERE ${parts.join(' AND ')} ORDER BY id`,
      values
    );
    return rows;
  }

  async create(data) {
    const keys = Object.keys(data);
    if (keys.length === 0) throw new Error('create icin veri bos olamaz');
    checkColumns(keys);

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
    if (keys.length === 0) throw new Error('update icin veri bos olamaz');
    checkColumns(keys);

    const set = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
    const { rows } = await db.query(
      `UPDATE ${this.table} SET ${set} WHERE id = $${keys.length + 1} RETURNING *`,
      [...Object.values(data), id]
    );
    return rows[0] || null;
  }

  // Silindiyse true, o id'de kayıt yoksa false döner.
  async delete(id) {
    const { rowCount } = await db.query(`DELETE FROM ${this.table} WHERE id = $1`, [id]);
    return rowCount > 0;
  }
}

module.exports = BaseRepository;