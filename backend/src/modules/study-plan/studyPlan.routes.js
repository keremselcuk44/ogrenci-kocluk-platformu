// Sorumlu: Kenan — /api/study-plan (haftalık çalışma planı ve görevler API'si)
const router = require('express').Router();
const db = require('../../config/db');
const { requireAuth, requireRole } = require('../../shared/middleware/authMiddleware');

router.get('/', (req, res) => {
  res.json({ modul: 'study-plan', durum: 'çalışıyor' });
});

// Koç/Admin'in görev atarken öğrenci seçebilmesi için aktif öğrenci listesi
router.get('/students', requireAuth, requireRole('coach', 'admin'), async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT id, name, email
       FROM users
       WHERE role = 'student' AND is_active = TRUE
       ORDER BY name ASC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/study-plan/tasks
// Öğrenci: kendi görevleri | Koç: ?studentId= verilmişse o öğrencinin, yoksa kendi atadığı görevler | Admin: tümü veya ?studentId=
router.get('/tasks', requireAuth, async (req, res, next) => {
  try {
    const { id: userId, role } = req.user;
    const studentIdParam = req.query.studentId ? Number(req.query.studentId) : null;

    let sql = `
      SELECT t.id, t.student_id, t.coach_id, t.title, t.subject,
             TO_CHAR(t.due_date, 'YYYY-MM-DD') AS due_date,
             t.is_done, t.created_at,
             s.name AS student_name,
             c.name AS coach_name
      FROM study_tasks t
      LEFT JOIN users s ON s.id = t.student_id
      LEFT JOIN users c ON c.id = t.coach_id
    `;
    const params = [];

    if (role === 'student') {
      sql += ' WHERE t.student_id = $1';
      params.push(userId);
    } else if (role === 'coach') {
      if (studentIdParam) {
        sql += ' WHERE t.student_id = $1';
        params.push(studentIdParam);
      } else {
        sql += ' WHERE t.coach_id = $1';
        params.push(userId);
      }
    } else if (role === 'admin' && studentIdParam) {
      sql += ' WHERE t.student_id = $1';
      params.push(studentIdParam);
    }

    sql += ' ORDER BY t.due_date ASC NULLS LAST, t.created_at DESC';

    const { rows } = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/study-plan/tasks
// Koç/Admin: student_id ile öğrenciye görev atar | Öğrenci: kendi planına görev ekler
router.post('/tasks', requireAuth, async (req, res, next) => {
  try {
    const { title, subject, due_date, student_id } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ hata: 'Görev başlığı (title) zorunludur' });
    }

    let targetStudentId;
    let coachId = null;

    if (req.user.role === 'student') {
      targetStudentId = req.user.id;
    } else {
      targetStudentId = Number(student_id);
      if (!targetStudentId) {
        return res.status(400).json({ hata: 'Koç görev atarken student_id belirtmelidir' });
      }
      const studentCheck = await db.query(
        `SELECT id FROM users WHERE id = $1 AND role = 'student'`,
        [targetStudentId]
      );
      if (studentCheck.rows.length === 0) {
        return res.status(404).json({ hata: 'Belirtilen öğrenci bulunamadı' });
      }
      coachId = req.user.id;
    }

    const { rows } = await db.query(
      `INSERT INTO study_tasks (student_id, coach_id, title, subject, due_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, student_id, coach_id, title, subject,
                 TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
                 is_done, created_at`,
      [
        targetStudentId,
        coachId,
        String(title).trim(),
        subject ? String(subject).trim() : null,
        due_date || null,
      ]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/study-plan/tasks/:id
// Görevi tamamlandı/bekliyor olarak işaretler (veya başlık/ders/tarih günceller)
router.patch('/tasks/:id', requireAuth, async (req, res, next) => {
  try {
    const taskId = Number(req.params.id);
    if (!taskId) {
      return res.status(400).json({ hata: 'Geçersiz görev id' });
    }

    const existing = await db.query('SELECT * FROM study_tasks WHERE id = $1', [taskId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ hata: 'Görev bulunamadı' });
    }

    const task = existing.rows[0];
    const isOwner = task.student_id === req.user.id;
    const isAssignedCoach = task.coach_id === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAssignedCoach && !isAdmin) {
      return res.status(403).json({ hata: 'Bu görevi güncelleme yetkiniz yok' });
    }

    const nextIsDone =
      typeof req.body.is_done === 'boolean' ? req.body.is_done : !task.is_done;
    const nextTitle =
      req.body.title !== undefined && String(req.body.title).trim()
        ? String(req.body.title).trim()
        : task.title;
    const nextSubject =
      req.body.subject !== undefined ? req.body.subject : task.subject;
    const nextDueDate =
      req.body.due_date !== undefined ? req.body.due_date || null : task.due_date;

    const { rows } = await db.query(
      `UPDATE study_tasks
       SET is_done = $1, title = $2, subject = $3, due_date = $4
       WHERE id = $5
       RETURNING id, student_id, coach_id, title, subject,
                 TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
                 is_done, created_at`,
      [nextIsDone, nextTitle, nextSubject, nextDueDate, taskId]
    );

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/study-plan/tasks/:id
router.delete('/tasks/:id', requireAuth, async (req, res, next) => {
  try {
    const taskId = Number(req.params.id);
    if (!taskId) {
      return res.status(400).json({ hata: 'Geçersiz görev id' });
    }

    const existing = await db.query('SELECT * FROM study_tasks WHERE id = $1', [taskId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ hata: 'Görev bulunamadı' });
    }

    const task = existing.rows[0];
    if (
      task.student_id !== req.user.id &&
      task.coach_id !== req.user.id &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ hata: 'Bu görevi silme yetkiniz yok' });
    }

    await db.query('DELETE FROM study_tasks WHERE id = $1', [taskId]);
    res.json({ silindi: true, id: taskId });
  } catch (err) {
    next(err);
  }
});

module.exports = router;