# 🎓 Öğrenci Koçluk ve Gelişim Platformu

Yazılım ve Tasarım Mimarisi dersi projesi: **modüler monolit** web uygulaması.

| Katman | Teknoloji |
|---|---|
| Frontend | React (Vite) + Recharts |
| Backend | Node.js + Express + Socket.IO |
| Veritabanı | PostgreSQL 16 |
| Altyapı | Docker Compose, GitHub |

## 🚀 Hızlı Başlangıç

```bash
git clone https://github.com/keremselcuk44/ogrenci-kocluk-platformu.git
cd ogrenci-kocluk-platformu
cp .env.example .env          # Windows PowerShell: copy .env.example .env
docker compose up --build
```

| Adres | Ne var? |
|---|---|
| http://localhost:3000 | Web sitesi |
| http://localhost:5000/api/health | Backend durumu |
| localhost:5432 | PostgreSQL (kullanıcı: `koc`, şifre: `koc123`) |

Test kullanıcıları (şifre `123456`): `admin@koc.com`, `ayse@koc.com` (koç), `mehmet@koc.com` (öğrenci)

## 👥 Ekip ve Modüller

| Kişi | Backend klasörü | Frontend klasörü | Tasarım kalıbı |
|---|---|---|---|
| Kerem | `modules/auth`, `modules/exam-analysis` | `pages/auth`, `pages/exams` | Factory, Strategy |
| Recep | `modules/listings`, `modules/requests`, `modules/payment`, `shared/BaseRepository.js`, `database/` | `pages/listings` | Repository, State |
| Kenan | `modules/study-plan` | `pages/study-plan`, `components/`, `charts/` | — |
| Emir Ali | `modules/chat`, `modules/notifications`, `modules/admin`, `shared/EventBus.js` | `pages/chat`, `pages/admin` | Observer |

## 🌿 Branch Yapısı

```
main  ← sadece teslim edilebilir sürüm (Kerem birleştirir)
 └─ dev  ← ortak geliştirme (sadece PR ile)
     └─ feature/<isim>-<modül>  ← herkesin kendi işi
```

Ayrıntılı kurallar: [CONTRIBUTING.md](CONTRIBUTING.md)

## 🧩 Tasarım Kalıpları

| Kalıp | Dosya |
|---|---|
| Factory | `backend/src/modules/auth/UserFactory.js` |
| Strategy | `backend/src/modules/exam-analysis/NetCalculator.js` |
| State | `backend/src/modules/requests/RequestContext.js` |
| Observer | `backend/src/shared/EventBus.js` + `modules/notifications/notification.observers.js` |
| Repository | `backend/src/shared/BaseRepository.js` |

## 🆘 Sık Sorunlar

| Sorun | Çözüm |
|---|---|
| `port is already allocated` | O portu kullanan programı kapatın (ör. bilgisayarınızda kurulu PostgreSQL). |
| Şema değişti ama tablo yok | `docker compose down -v` sonra `docker compose up --build` |
| Yeni npm paketi eklendi | `docker compose up --build` |
| Her şeyi sıfırla | `docker compose down -v` |
