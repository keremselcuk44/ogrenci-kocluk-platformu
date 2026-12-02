// Sorumlu: Emir Ali — /api/admin (sadece yönetici)
const router = require('express').Router();

router.get('/', (req, res) => res.json({ modul: 'admin', durum: 'iskelet hazır' }));

// TODO (Emir Ali): requireAuth + requireRole('admin') ekleyin
// GET /users, PATCH /users/:id/ban, GET /stats, DELETE /listings/:id

module.exports = router;
