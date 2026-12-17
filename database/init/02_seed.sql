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

-- Talepler: her öğrencinin en az bir talebi var, bazıları ödenmiş → koç panelleri dolu görünür.
-- İlan id'leri: 1-2 Ayşe, 3-4 Can, 5 Elif, 6 Burak, 7 Selin
-- Ayşe'nin aktif öğrencileri (APPROVED/PAID/COMPLETED): Mehmet, Zeynep, Ali, Emre
--   (Fatma bekliyor, Deniz iptal → listede görünmez)
INSERT INTO requests (listing_id, student_id, status, note, created_at, updated_at) VALUES
(1,  3, 'PAID',      'TYT matematikte 20 netin üstüne çıkmak istiyorum.',  NOW() - INTERVAL '20 days', NOW() - INTERVAL '18 days'), -- 1
(3,  3, 'PENDING',   'Paragrafta süre yetmiyor, rutin oluşturmak istiyorum.', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),  -- 2
(1,  8, 'PAID',      'Problemler konusunda çok eksiğim var.',               NOW() - INTERVAL '15 days', NOW() - INTERVAL '14 days'), -- 3
(2,  9, 'APPROVED',  'AYT fizikte konu takibi istiyorum.',                  NOW() - INTERVAL '3 days',  NOW() - INTERVAL '2 days'),  -- 4
(2, 10, 'PENDING',   'Kimya ve biyoloji için plan lazım.',                  NOW() - INTERVAL '2 days',  NOW() - INTERVAL '2 days'),  -- 5
(1, 11, 'COMPLETED', 'Geçen dönem birlikte çalıştık, çok faydalı oldu.',     NOW() - INTERVAL '60 days', NOW() - INTERVAL '30 days'), -- 6
(1, 12, 'CANCELLED', 'Başka bir koçla devam etmeye karar verdim.',          NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days'),  -- 7
(3, 13, 'PAID',      'Türkçe netlerim sabit kaldı.',                        NOW() - INTERVAL '12 days', NOW() - INTERVAL '11 days'), -- 8
(4, 14, 'APPROVED',  'LGS matematik için haftalık deneme istiyorum.',       NOW() - INTERVAL '4 days',  NOW() - INTERVAL '3 days'),  -- 9
(5, 15, 'PAID',      'Edebiyat akımlarını karıştırıyorum.',                 NOW() - INTERVAL '9 days',  NOW() - INTERVAL '8 days'),  -- 10
(6, 16, 'PENDING',   'Geometriye sıfırdan başlamak istiyorum.',             NOW() - INTERVAL '1 day',   NOW() - INTERVAL '1 day'),   -- 11
(7,  9, 'PAID',      'Sınav kaygısı ve zaman yönetimi.',                    NOW() - INTERVAL '7 days',  NOW() - INTERVAL '6 days'),  -- 12
(5, 10, 'COMPLETED', 'Paragraf ve şiir bilgisi.',                           NOW() - INTERVAL '45 days', NOW() - INTERVAL '20 days'), -- 13
(6, 12, 'PAID',      'Üçgenler ve çemberde zorlanıyorum.',                  NOW() - INTERVAL '8 days',  NOW() - INTERVAL '7 days');  -- 14

-- Ödenmiş / tamamlanmış taleplerin demo ödemeleri (tutar = ilan fiyatı)
INSERT INTO payments (request_id, amount, status, created_at) VALUES
(1,  1500, 'SUCCESS', NOW() - INTERVAL '18 days'),
(3,  1500, 'SUCCESS', NOW() - INTERVAL '14 days'),
(6,  1500, 'SUCCESS', NOW() - INTERVAL '58 days'),
(8,  1200, 'SUCCESS', NOW() - INTERVAL '11 days'),
(10, 1600, 'SUCCESS', NOW() - INTERVAL '8 days'),
(12,  900, 'SUCCESS', NOW() - INTERVAL '6 days'),
(13, 1600, 'SUCCESS', NOW() - INTERVAL '43 days'),
(14, 1300, 'SUCCESS', NOW() - INTERVAL '7 days');