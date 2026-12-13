# 🗄️ Veritabanı Tasarımı ve ER Diyagramı

**Sorumlu:** Emir Ali (Dokümantasyon) · Recep (`database/init/01_schema.sql`)  
**Veritabanı Motoru:** PostgreSQL 16 (`koc_db`)

---

## 1. Varlık-İlişki (ER) Diyagramı

```mermaid
erDiagram
    USERS ||--o{ EXAMS : "olusturur (student_id)"
    EXAMS ||--o{ EXAM_RESULTS : "icerir (exam_id)"
    USERS ||--o{ LISTINGS : "yayinlar (coach_id)"
    LISTINGS ||--o{ REQUESTS : "alir (listing_id)"
    USERS ||--o{ REQUESTS : "gonderir (student_id)"
    REQUESTS ||--o{ PAYMENTS : "odeme_yapilir (request_id)"
    USERS ||--o{ STUDY_TASKS : "ogrenci_gorevi (student_id)"
    USERS ||--o{ STUDY_TASKS : "koc_atamasi (coach_id)"
    USERS ||--o{ MESSAGES : "gonderir (sender_id)"
    USERS ||--o{ MESSAGES : "alir (receiver_id)"
    USERS ||--o{ NOTIFICATIONS : "bildirim_alir (user_id)"

    USERS {
        int id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role "student | coach | admin"
        boolean is_active
        timestamp created_at
    }

    EXAMS {
        int id PK
        int student_id FK
        varchar exam_type "TYT | AYT | LGS"
        varchar exam_name
        date exam_date
        timestamp created_at
    }

    EXAM_RESULTS {
        int id PK
        int exam_id FK
        varchar subject
        int correct
        int wrong
        int empty
        numeric net
    }

    LISTINGS {
        int id PK
        int coach_id FK
        varchar title
        text description
        varchar subject
        numeric price
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    REQUESTS {
        int id PK
        int listing_id FK
        int student_id FK
        varchar status "PENDING | APPROVED | PAID | COMPLETED | CANCELLED"
        text note
        timestamp created_at
        timestamp updated_at
    }

    PAYMENTS {
        int id PK
        int request_id FK, UK
        numeric amount
        varchar status
        timestamp created_at
    }

    STUDY_TASKS {
        int id PK
        int student_id FK
        int coach_id FK
        varchar title
        varchar subject
        date due_date
        boolean is_done
        timestamp created_at
    }

    MESSAGES {
        int id PK
        int sender_id FK
        int receiver_id FK
        text content
        boolean is_read
        timestamp created_at
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        varchar type
        text message
        boolean is_read
        timestamp created_at
    }
```

---

## 2. Tablo Özeti ve Modül Sahipliği

| Tablo | Modül | Sorumlu | Amaç |
|---|---|---|---|
| `users` | `auth` / `admin` | Kerem / Emir Ali | Öğrenci, koç ve yönetici hesapları (`is_active` ban kontrolü içerir) |
| `exams` | `exam-analysis` | Kerem | Öğrencilerin girdiği TYT/AYT/LGS deneme başlıkları |
| `exam_results` | `exam-analysis` | Kerem | Her denemenin ders bazlı doğru, yanlış, boş ve hesaplanan net verileri |
| `listings` | `listings` / `admin` | Recep / Emir Ali | Koçların yayınladığı koçluk paket ilanları |
| `requests` | `requests` | Recep | Öğrencilerin koç ilanlarına gönderdiği durum makineli koçluk talepleri |
| `payments` | `payment` | Recep | Demo ödeme kayıtları |
| `study_tasks` | `study-plan` | Kenan | Haftalık çalışma planı görevleri |
| `messages` | `chat` | Emir Ali | İki kullanıcı arasındaki gerçek zamanlı ve kalıcı sohbet mesajları |
| `notifications` | `notifications` | Emir Ali | Observer kalıbıyla otomatik oluşturulan ve okundu takip edilen bildirimler |

---

## 3. Emir Ali'nin Kullandığı Tablolara İlişkin Notlar

- **`messages` tablosu:** `sender_id` ve `receiver_id` sütunları `users(id) ON DELETE CASCADE` ile bağlıdır. İki kişi arasındaki konuşma geçmişi `(sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1)` sorgusuyla kronolojik olarak getirilir; `is_read` alanı okunmamış mesaj sayacı için kullanılır.
- **`notifications` tablosu:** `EventBus` üzerinden tetiklenen tüm olaylar (`talep`, `deneme`, `odeme`, `mesaj`, `sistem`) kalıcı olarak bu tabloya yazılır ve `is_read = FALSE` olan kayıtlar kullanıcı arayüzündeki 🔔 okunmamış sayacını besler.
- **`users` & `listings` (Yönetici Paneli):** `AdminRepository`, `users` tablosundan hiçbir zaman `password_hash` alanını döndürmez; ban işlemi `is_active` sütununu günceller.
