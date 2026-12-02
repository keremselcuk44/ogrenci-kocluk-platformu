// Sorumlu: Recep — /api/listings (koç ilanları)
const router = require('express').Router();
const ListingRepository = require('./listing.repository');
const repo = new ListingRepository();

router.get('/', async (req, res, next) => {
  try { res.json(await repo.findAll()); } catch (e) { next(e); }
});

// TODO (Recep): POST / (sadece koç), PUT /:id, DELETE /:id

module.exports = router;
