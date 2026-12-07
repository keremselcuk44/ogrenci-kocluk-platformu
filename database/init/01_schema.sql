-- Sorumlu: Recep — Veritabanı şeması
-- NOT: Bu dosya sadece veritabanı İLK KEZ oluşturulurken çalışır.
-- Değiştirdikten sonra:  docker compose down -v  &&  docker compose up --build

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20)  NOT NULL CHECK (role IN ('student','coach','admin')),
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT NOW()
);

-- Kerem: deneme sonuçları
CREATE TABLE exams (
  id          SERIAL PRIMARY KEY,
  student_id  INT REFERENCES users(id) ON DELETE CASCADE,
  exam_type   VARCHAR(10) NOT NULL,         -- TYT, AYT, LGS
  exam_name   VARCHAR(150),
  exam_date   DATE DEFAULT CURRENT_DATE,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE exam_results (
  id       SERIAL PRIMARY KEY,
  exam_id  INT REFERENCES exams(id) ON DELETE CASCADE,
  subject  VARCHAR(50) NOT NULL,            -- Türkçe, Matematik...
  correct  INT DEFAULT 0,
  wrong    INT DEFAULT 0,
  empty    INT DEFAULT 0,
  net      NUMERIC(5,2)
);

-- Recep: ilanlar, talepler, ödemeler
CREATE TABLE listings (
  id          SERIAL PRIMARY KEY,
  coach_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(150) NOT NULL,
  description TEXT,
  subject     VARCHAR(50),
  price       NUMERIC(10,2) DEFAULT 0 CHECK (price >= 0),
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMP DEFAULT NOW(),
  updated_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE requests (
  id          SERIAL PRIMARY KEY,
  listing_id  INT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  student_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status      VARCHAR(20) DEFAULT 'PENDING'
              CHECK (status IN ('PENDING','APPROVED','PAID','COMPLETED','CANCELLED')),
  note        TEXT,
  created_at  TIMESTAMP DEFAULT NOW(),
  updated_at  TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX one_active_request
  ON requests (listing_id, student_id)
  WHERE status IN ('PENDING','APPROVED','PAID');

CREATE TABLE payments (
  id          SERIAL PRIMARY KEY,
  request_id  INT NOT NULL UNIQUE REFERENCES requests(id) ON DELETE CASCADE,
  amount      NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  status      VARCHAR(20) DEFAULT 'SUCCESS',
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Kenan: çalışma planı / görevler
CREATE TABLE study_tasks (
  id          SERIAL PRIMARY KEY,
  student_id  INT REFERENCES users(id) ON DELETE CASCADE,
  coach_id    INT REFERENCES users(id) ON DELETE SET NULL,
  title       VARCHAR(200) NOT NULL,
  subject     VARCHAR(50),
  due_date    DATE,
  is_done     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Emir Ali: mesajlar ve bildirimler
CREATE TABLE messages (
  id          SERIAL PRIMARY KEY,
  sender_id   INT REFERENCES users(id) ON DELETE CASCADE,
  receiver_id INT REFERENCES users(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  is_read     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notifications (
  id          SERIAL PRIMARY KEY,
  user_id     INT REFERENCES users(id) ON DELETE CASCADE,
  type        VARCHAR(30),
  message     TEXT NOT NULL,
  is_read     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT NOW()
);
