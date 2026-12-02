// Sorumlu: Recep — REPOSITORY örneği
const BaseRepository = require('../../shared/BaseRepository');

class ListingRepository extends BaseRepository {
  constructor() { super('listings'); }
  // Modüle özel sorgular buraya: findByCoach(coachId) vb.
}

module.exports = ListingRepository;
