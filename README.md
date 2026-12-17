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

Test kullanıcıları (şifre `123456`): `admin@koc.com` (yönetici), `ayse@koc.com` (koç), `mehmet@koc.com` (öğrenci).
Giriş ekranındaki demo düğmeleri bu hesapları tek tıkla doldurur.

> `.env` dosyası zorunludur: `JWT_SECRET` tanımlı değilse backend açılışta hata verip durur.

## 🗺️ Sayfalar ve Kim Nereye Girebilir?

| Adres | Sayfa | Ziyaretçi | Öğrenci | Koç | Yönetici |
|---|---|:-:|:-:|:-:|:-:|
| `/` | Tanıtım sayfası | ✅ | ✅ | ✅ | ✅ |
| `/listings`, `/listings/:id` | Koç ilanları, ilan detayı | ✅ | ✅ | ✅ | ✅ |
| `/login`, `/register` | Giriş, kayıt | ✅ | — | — | — |
| `/panel` | Panel | — | ✅ | ✅ | — |
| `/requests` | Taleplerim / Gelen Talepler | — | ✅ | ✅ | — |
| `/plan` | Çalışma planı / Öğrenci planları | — | ✅ | ✅ | — |
| `/exams` | Denemelerim / Öğrenci Denemeleri | — | ✅ ekler, siler | 👁️ yalnızca aktif öğrencisini görür | — |
| `/payment/:requestId` | Demo ödeme | — | ✅ | — | — |
| `/chat` | Mesajlar | — | ✅ | ✅ | ✅ |
| `/profile` | Profilim (ad, şifre) | — | ✅ | ✅ | ✅ |
| `/admin` | Yönetim paneli | — | — | — | ✅ |

- Giriş yapmadan korumalı bir sayfaya girilirse giriş ekranına yönlendirilir; girişten sonra o sayfaya dönülür.
- Rolü uymayan kullanıcı **403**, olmayan adres **404** sayfası görür. Giriş yapmış kullanıcı `/login`'e girerse kendi paneline gider (yönetici: `/admin`).
- **Aktif öğrenci:** talebi koç tarafından onaylanmış, ödenmiş veya tamamlanmış öğrenci
  (`backend/src/modules/requests/request.repository.js` → `ACTIVE_STATUSES`, tek yerde tanımlı).

### Yetki kuralları (geliştiriciler için)

- Sayfaya kimin girebileceğini **yalnızca** `frontend/src/App.jsx` (`ProtectedRoute roles={[...]}`) belirler; yeni sayfa = route + `layouts/navigation.js` menü satırı.
- Giriş yapan kullanıcı her yerde `useAuth()` ile okunur (`user`, `hasRole`, `logout`). `localStorage`'dan kullanıcı okunmaz.
- Backend'de her uç kendi yetkisini kontrol eder: `requireAuth` + `requireRole(...)` + "bu kayıt bu kullanıcının mı?". Arayüzde buton gizlemek güvenlik değildir.
- Hata mesajı: `import api, { errorMessage } from '../../api/client'` → `errorMessage(err)`. Sunucu iç hataları kullanıcıya yalnızca "Sunucu hatası" olarak döner.
- Engellenen kullanıcının token'ı bir sonraki istekte geçersiz olur (401) ve oturumu otomatik kapanır.
- Aynı IP'den 15 dakikada 10 hatalı girişten sonra giriş 429 "Çok fazla deneme" ile geçici olarak kilitlenir.

## 👥 Ekip ve Modüller

| Kişi | Backend klasörü | Frontend klasörü | Tasarım kalıbı |
|---|---|---|---|
| Kerem | `modules/auth`, `modules/exam-analysis`, `shared/middleware/`, `server.js` | `context/AuthContext.jsx`, `components/ProtectedRoute.jsx`, `pages/auth`, `pages/profile`, `pages/errors`, `pages/exams` | Factory, Strategy |
| Recep | `modules/listings`, `modules/requests`, `modules/payment`, `shared/BaseRepository.js`, `database/` | `pages/listings` | Repository, State |
| Kenan | `modules/study-plan` | `App.jsx`, `layouts/`, `pages/study-plan`, `components/`, `charts/` | — |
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
| Windows: `bind: An attempt was made to access a socket in a way forbidden` (ör. port 3000) | Port Windows tarafından ayrılmış. Yönetici PowerShell'de: `net stop winnat` → `net start winnat` |
| Backend `JWT_SECRET tanımlı değil` deyip duruyor | Proje kökünde `.env` yok: `cp .env.example .env` |
| Şema değişti ama tablo yok | `docker compose down -v` sonra `docker compose up --build` |
| Yeni npm paketi eklendi / `Cannot find module` | `docker compose down` → `docker compose up --build` (veya `docker compose up --build -V`). Yalnızca `up --build` yetmez: eski `node_modules` volume'u geri bağlanır. |
| "Çok fazla deneme" yüzünden giriş yapılamıyor | 15 dakika bekleyin veya `docker compose restart backend` (sayaç bellekte tutulur) |
| Her şeyi sıfırla | `docker compose down -v` |
