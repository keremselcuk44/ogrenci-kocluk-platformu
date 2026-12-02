// Sorumlu: Emir Ali — /api/notifications
const router = require('express').Router();

router.get('/', (req, res) => res.json({ modul: 'notifications', durum: 'iskelet hazır' }));

// TODO (Emir Ali): GET /me (kullanıcının bildirimleri), PATCH /:id/read

module.exports = router;
