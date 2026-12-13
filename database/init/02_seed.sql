-- Sorumlu: Recep — Örnek veriler (test için)
-- Şifrelerin hepsi: 123456  (bcrypt hash)
-- id sırası: 1 admin, 2-3 Ayşe/Mehmet, 4-7 diğer koçlar, 8-16 diğer öğrenciler
INSERT INTO users (name, email, password_hash, role) VALUES
('Yönetici',       'admin@koc.com',   '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'admin'),
('Ayşe Koç',       'ayse@koc.com',    '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'coach'),
('Mehmet Öğrenci', 'mehmet@koc.com',  '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student'),
('Can Koç',        'can@koc.com',     '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'coach'),
('Elif Koç',       'elif@koc.com',    '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'coach'),
('Burak Koç',      'burak@koc.com',   '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'coach'),
('Selin Koç',      'selin@koc.com',   '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'coach'),
('Zeynep Öğrenci', 'zeynep@koc.com',  '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student'),
('Ali Öğrenci',    'ali@koc.com',     '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student'),
('Fatma Öğrenci',  'fatma@koc.com',   '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student'),
('Emre Öğrenci',   'emre@koc.com',    '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student'),
('Deniz Öğrenci',  'deniz@koc.com',   '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student'),
('Merve Öğrenci',  'merve@koc.com',   '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student'),
('Kaan Öğrenci',   'kaan@koc.com',    '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student'),
('Ece Öğrenci',    'ece@koc.com',     '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student'),
('Burcu Öğrenci',  'burcu@koc.com',   '$2a$10$/T4i.Eqm4XL66qpOddQ5R.Nv6MZIVsGwYH.5nfOtASJPmIsaZjwB2', 'student');

INSERT INTO listings (coach_id, title, description, subject, price) VALUES
(2, 'TYT Matematik Koçluğu',            'Haftalık 2 görüşme + deneme analizi',       'Matematik', 1500),
(2, 'AYT Fen Koçluğu',                  'Konu takibi ve çalışma planı',              'Fen',       2000),
(4, 'TYT Türkçe ve Paragraf Koçluğu',   'Günlük paragraf rutini ve net takibi',      'Türkçe',    1200),
(4, 'LGS Matematik Koçluğu',            'Soru çözüm teknikleri, haftalık deneme',    'Matematik', 1400),
(5, 'AYT Edebiyat Koçluğu',             'Edebiyat konu anlatımı ve soru analizi',    'Edebiyat',  1600),
(6, 'TYT Geometri Koçluğu',             'Sıfırdan geometri, bol soru çözümü',        'Geometri',  1300),
(7, 'Sınav Stratejisi ve Motivasyon',   'Zaman yönetimi, plan ve motivasyon desteği','Genel',      900);

INSERT INTO exams (student_id, exam_type, exam_name, exam_date) VALUES
(3, 'TYT', 'Deneme 1', '2026-11-01'),
(3, 'TYT', 'Deneme 2', '2026-11-15');

INSERT INTO exam_results (exam_id, subject, correct, wrong, empty, net) VALUES
(1, 'Türkçe', 28, 8, 4, 26.00), (1, 'Matematik', 20, 12, 8, 17.00),
(2, 'Türkçe', 31, 6, 3, 29.50), (2, 'Matematik', 24, 8, 8, 22.00);

INSERT INTO study_tasks (student_id, coach_id, title, subject, due_date) VALUES
(3, 2, 'Türev 40 soru',    'Matematik', '2026-12-10'),
(3, 2, 'Paragraf 50 soru', 'Türkçe',    '2026-12-11');