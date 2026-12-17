// Sorumlu: Recep — REPOSITORY örneği
const BaseRepository = require('../../shared/BaseRepository');
const db = require('../../config/db');

// Her ilan sorgusu koç adını da getirir (kartlar, detay sayfası ve Landing coach_name bekliyor)
const BASE_SQL = `
  SELECT l.*, u.name AS coach_name
  FROM listings l
  JOIN users u ON u.id = l.coach_id`;

// ?sort= değerleri → ORDER BY (kullanıcı girdisi SQL'e doğrudan gömülmez, sadece bu listeden seçilir)
const SORTS = {
  newest: 'l.created_at DESC, l.id DESC',
  price_asc: 'l.price ASC, l.id DESC',
  price_desc: 'l.price DESC, l.id DESC',
};

class ListingRepository extends BaseRepository {
  constructor() { super('listings'); }

  // İlan arama.
  //   search          → başlık/açıklamada geçen metin
  //   subject         → branş (tam eşleşme, büyük/küçük harf duyarsız)
  //   maxPrice        → üst fiyat sınırı
  //   sort            → newest | price_asc | price_desc
  //   coachId         → yalnızca bu koçun ilanları (koçun "İlanlarım" ekranı)
  //   includeInactive → pasif ilanlar da gelsin mi (koçun kendi ilanları ve yönetici için)
  async search({ search, subject, maxPrice, sort, coachId, includeInactive = false } = {}) {
    const conds = [];
    const values = [];

    if (!includeInactive) {
      // Ziyaretçi/öğrenci: yalnızca yayındaki ilanlar ve engellenmemiş koçlar
      conds.push('l.is_active = TRUE', 'u.is_active = TRUE');
    }

    if (coachId !== undefined && coachId !== null) {
      values.push(Number(coachId));
      conds.push(`l.coach_id = $${values.length}`);
    }

    if (search && String(search).trim()) {
      values.push(`%${String(search).trim()}%`);
      conds.push(`(l.title ILIKE $${values.length} OR l.description ILIKE $${values.length})`);
    }

    if (subject && String(subject).trim()) {
      values.push(String(subject).trim());
      conds.push(`LOWER(l.subject) = LOWER($${values.length})`);
    }

    if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      values.push(Number(maxPrice));
      conds.push(`l.price <= $${values.length}`);
    }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const orderBy = SORTS[sort] || SORTS.newest;

    const { rows } = await db.query(`${BASE_SQL} ${where} ORDER BY ${orderBy}`, values);
    return rows;
  }

  // Koçun kendi ilanları (pasifler dahil)
  async findByCoach(coachId, filters = {}) {
    return this.search({ ...filters, coachId, includeInactive: true });
  }

  // Tek ilan + koç adı
  async findDetail(id) {
    const { rows } = await db.query(`${BASE_SQL} WHERE l.id = $1`, [id]);
    return rows[0] || null;
  }

  // Filtre açılır listesi için yayındaki ilanların branşları
  async findSubjects() {
    const { rows } = await db.query(
      `SELECT DISTINCT l.subject
         FROM listings l
         JOIN users u ON u.id = l.coach_id
        WHERE l.is_active = TRUE AND u.is_active = TRUE
          AND l.subject IS NOT NULL AND l.subject <> ''
        ORDER BY l.subject`
    );
    return rows.map((r) => r.subject);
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
