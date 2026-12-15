# 🎤 Sunum Slayt Planı ve 10 Adımlık Canlı Demo Senaryosu (v2)

**Proje:** Öğrenci Koçluk ve Gelişim Platformu  
**Hazırlayan:** Emir Ali  
**Hedef Süre:** ~12–15 Dakika (Sunum: 8 dk + Canlı Demo: 6 dk)

---

## Bölüm 1: Slayt Planı (12 Slayt)

### Slayt 1 — Kapak
- **Başlık:** Öğrenci Koçluk ve Gelişim Platformu
- **Alt Başlık:** Yazılım ve Tasarım Mimarisi — Modüler Monolit Web Uygulaması (v2)
- **Ekip:** Kerem · Recep · Kenan · Emir Ali

### Slayt 2 — Problem Tanımı ve Amaç
- Sınav hazırlık sürecinde ilan, talep, deneme analizi, çalışma planı ve koç iletişiminin tek ve güvenli platformda birleştirilmesi.

### Slayt 3 — Sistem ve Frontend Mimarisi
- Konteyner akışı (`Frontend:3000 ⇄ Backend:5000 ⇄ PostgreSQL:5432`) ve Frontend katmanları (`AuthContext → ProtectedRoute → Layout → Sayfa` — bkz. `docs/mimari.md`).

### Slayt 4 — Veritabanı Tasarımı (9 Tablo)
- `docs/veritabani.md` ER diyagramı ve bütünlük kuralları (`one_active_request`, `payments.request_id` tekilliği).

### Slayt 5 — Tasarım Kalıplarına Genel Bakış (5 Kalıp)
- **Observer** (`EventBus` + `notification.observers.js` — **Emir Ali**), **Factory** (`UserFactory`), **Strategy** (`NetCalculator`), **State** (`RequestContext`), **Repository** (`BaseRepository`).

### Slayt 6 — Factory & Strategy Kalıpları (Kerem)
- Rol nesneleri ve TYT/AYT/LGS net stratejileri.

### Slayt 7 — State & Repository Kalıpları (Recep)
- Talep durum makinesi (`PENDING → APPROVED → PAID → COMPLETED / CANCELLED`) ve ortak CRUD katmanı.

### Slayt 8 — Observer Kalıbı ve Anlık Bildirimler (Emir Ali)
- `EventBus.publish(...)` → `notification.observers.js` → PostgreSQL kaydı + `link` eşleme + Socket.IO anlık Toast & 🔔 rozeti.
- Dinlenen 7 olay: `REQUEST_CREATED`, `REQUEST_STATUS_CHANGED`, `EXAM_ADDED`, `PAYMENT_COMPLETED`, `NEW_MESSAGE`, `TASK_COMPLETED`, `USER_BANNED`.

### Slayt 9 — Socket.IO Güvenliği ve `force-logout` (Emir Ali)
- `io.use()` ara katmanında JWT + veritabanı `is_active` doğrulaması.
- Sunucu tarafı oda ataması (`user:<socket.data.userId>`) ve `from` sahteciliğinin engellenmesi.
- Rol bazlı sohbet yetkisi (`canChatWith` → yetkisiz erişimde `403`).
- Yönetici engellemesinde `USER_BANNED` → `force-logout` → açık tarayıcı sekmesinin anında `/login`'e düşmesi.

### Slayt 10 — Yönetici Paneli ve Rol Bazlı Erişim (Emir Ali)
- "Kim nereye girebilir?" rol-sayfa matrisi (`docs/kullanici-kilavuzu.md`).
- İstatistik kartları (son 7 gün yeni kayıt, aktif talep, toplam ödeme tutarı), filtreli/sayfalamalı kullanıcı yönetimi, onay modalı ve herkese açık `GET /api/admin/public-stats`.

### Slayt 11 — Ekip Çalışma Süreci (GitHub Flow)
- `feature/* → PR + Code Review → dev → main` ve dosya sahipliği disiplini.

### Slayt 12 — Canlı Demo ve Soru-Cevap
- 10 adımlık uçtan uca canlı demo geçişi.

---

## Bölüm 2: 10 Adımlık Uçtan Uca Canlı Demo Senaryosu

### Hazırlık
1. Temiz ortamı başlat:
   ```bash
   docker compose down -v
   docker compose up --build
   ```
2. İki tarayıcı penceresi (Normal + Gizli) hazırla; adres: `http://localhost:3000`.

### Demo Adımları
1. **Ziyaretçi ve Route Koruması:** Ana sayfayı (`/`) ve ilanları (`/listings`) gez; `/panel`, `/exams`, `/admin` adreslerine girmeye çalış → `/login`'e yönlendiğini göster.
2. **Öğrenci Kaydı ve Rol Menüsü:** `/register` üzerinden yeni öğrenci hesabı oluştur → otomatik girişle `/panel` açılır; yan menüde yalnızca öğrenci sayfaları vardır.
3. **Talep ve Onay Bildirimi:** Öğrenci bir koç ilanına talep gönderir. Gizli pencerede `ayse@koc.com` (şifre `123456`) ile giriş yapıp "Gelen Talepler"den onaylar → öğrenci ekranında anlık bildirim Toast'ı çıkar ve 🔔 sayacı artar; tıklayınca `/requests` açılır.
4. **Demo Ödeme:** Öğrenci onaylanan talep için demo ödemeyi tamamlar (`/payment/:requestId`) → talep `PAID` olur, koça anlık ödeme bildirimi gider.
5. **Koçun Öğrencileri ve Görev Atama:** Koç panelde yalnızca bu aktif öğrenciyi görür (başka koçların öğrencilerini görmez) ve `/plan` üzerinden görev atar.
6. **Görev Tamamlama ve Deneme Analizi:** Öğrenci görevi tamamlar (`TASK_COMPLETED` bildirimi) ve yeni bir TYT denemesi ekler → net otomatik hesaplanır, grafik güncellenir, koça deneme bildirimi gider.
7. **Güvenli Sohbet (İki Pencere):** Koç öğrencinin denemelerini inceler; `/chat?user=<id>` üzerinden iki pencerede anlık mesajlaşırlar (JWT korumalı Socket.IO; yetkisiz kullanıcıya `403`).
8. **Yönetici Engelleme ve `force-logout`:** `admin@koc.com` ile `/admin` ekranına gir; istatistik kartlarını (son 7 gün, aktif talep, toplam ödeme) göster ve öğrenciyi onay modalıyla engelle → öğrencinin açık sekmesi anında `/login`'e düşer ve tekrar giriş yapamaz.
9. **Profil ve Çıkış:** `/profile` sayfasından ad ve şifre değiştir, ardından "Çıkış Yap"a tıkla ve korumalı sayfaların artık açılmadığını doğrula.
10. **Mobil Uyumluluk:** Tarayıcıyı daraltarak çekmece menünün (drawer) ve sayfaların mobilde sorunsuz çalıştığını göster.
