// Sorumlu: Kenan — /api/study-plan (haftalık plan + görevler)
const router = require('express').Router();

router.get('/', (req, res) => res.json({ modul: 'study-plan', durum: 'iskelet hazır' }));

// TODO (Kenan): GET /tasks, POST /tasks, PATCH /tasks/:id (tamamlandı işaretle)
// Veritabanı için: study_tasks tablosu (database/init/01_schema.sql)

module.exports = router;
