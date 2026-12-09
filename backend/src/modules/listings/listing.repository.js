// Sorumlu: Recep — REPOSITORY örneği
const BaseRepository = require('../../shared/BaseRepository');
const db = require('../../config/db');

class ListingRepository extends BaseRepository {
  constructor() { super('listings'); }

  async findByCoach(coachId) {
    return this.findWhere({ coach_id: coachId });
  }

  // Aktif ilanlar; search başlık/açıklamada aranır, maxPrice üst fiyat sınırıdır.
  async search({ search, maxPrice } = {}) {
    const conds = ['is_active = TRUE'];
    const values = [];

    if (search && String(search).trim()) {
      values.push(`%${String(search).trim()}%`);
      conds.push(`(title ILIKE $${values.length} OR description ILIKE $${values.length})`);
    }

    if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      values.push(Number(maxPrice));
      conds.push(`price <= $${values.length}`);
    }

    const { rows } = await db.query(
      `SELECT * FROM listings WHERE ${conds.join(' AND ')} ORDER BY created_at DESC`,
      values
    );
    return rows;
  }
  async hasRequests(id) {
    const { rows } = await db.query('SELECT 1 FROM requests WHERE listing_id = $1 LIMIT 1', [id]);
    return rows.length > 0;
  }
  // Her güncellemede updated_at otomatik yenilenir.
  async update(id, data) {
    return super.update(id, { ...data, updated_at: new Date() });
  }
}

module.exports = ListingRepository;