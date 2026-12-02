// Sorumlu: Emir Ali — /api/chat (geçmiş mesajlar)
const router = require('express').Router();

router.get('/', (req, res) => res.json({ modul: 'chat', durum: 'iskelet hazır' }));

// TODO (Emir Ali): GET /:otherUserId  -> iki kullanıcı arasındaki mesaj geçmişi

module.exports = router;
