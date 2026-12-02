-- Sorumlu: Recep — Örnek veriler (test için)
-- Şifrelerin hepsi: 123456  (bcrypt hash)
INSERT INTO users (name, email, password_hash, role) VALUES
('Yönetici',      'admin@koc.com',   '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'admin'),
('Ayşe Koç',      'ayse@koc.com',    '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'coach'),
('Mehmet Öğrenci','mehmet@koc.com',  '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student');

INSERT INTO listings (coach_id, title, description, price) VALUES
(2, 'TYT Matematik Koçluğu', 'Haftalık 2 görüşme + deneme analizi', 1500),
(2, 'AYT Fen Koçluğu',       'Konu takibi ve çalışma planı',         2000);

INSERT INTO exams (student_id, exam_type, exam_name, exam_date) VALUES
(3, 'TYT', 'Deneme 1', '2026-11-01'),
(3, 'TYT', 'Deneme 2', '2026-11-15');

INSERT INTO exam_results (exam_id, subject, correct, wrong, empty, net) VALUES
(1, 'Türkçe', 28, 8, 4, 26.00), (1, 'Matematik', 20, 12, 8, 17.00),
(2, 'Türkçe', 31, 6, 3, 29.50), (2, 'Matematik', 24, 8, 8, 22.00);

INSERT INTO study_tasks (student_id, coach_id, title, subject, due_date) VALUES
(3, 2, 'Türev 40 soru',      'Matematik', '2026-12-10'),
(3, 2, 'Paragraf 50 soru',   'Türkçe',    '2026-12-11');
