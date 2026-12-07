# 🎤 Sunum Slayt Planı ve Canlı Demo Senaryosu

**Proje:** Öğrenci Koçluk ve Gelişim Platformu  
**Hazırlayan:** Emir Ali  
**Hedef Süre:** ~12–15 Dakika (Sunum: 9 dk + Canlı Demo: 5 dk)

---

## Bölüm 1: Slayt Planı (12 Slayt)

### Slayt 1 — Kapak
- **Başlık:** Öğrenci Koçluk ve Gelişim Platformu
- **Alt Başlık:** Yazılım ve Tasarım Mimarisi — Modüler Monolit Web Uygulaması
- **Ekip:** Kerem · Recep · Kenan · Emir Ali

### Slayt 2 — Problem Tanımı ve Amaç
- Sınav hazırlık sürecinde öğrencilerin net takibi, çalışma planı ve koç iletişiminin dağınık araçlarda (Excel, WhatsApp vb.) yürütülmesi.
- **Çözüm:** İlan, talep, deneme analizi, çalışma planı, anlık sohbet ve otomatik bildirimleri tek platformda toplayan bütünleşik sistem.

### Slayt 3 — Sistem Mimarisi (Modüler Monolit + Docker)
- Görsel: `docs/mimari.md` içindeki konteyner akış diyagramı (`Tarayıcı → Frontend:3000 ⇄ Backend:5000 ⇄ PostgreSQL:5432`).
- Neden Modüler Monolit? Bağımsız geliştirme klasörleri, düşük kurulum maliyeti, PR tabanlı güvenli entegrasyon.

### Slayt 4 — Veritabanı Tasarımı (9 Tablo)
- Görsel: `docs/veritabani.md` ER diyagramı.
- Tabloların ekiplere göre dağılımı (`users`, `exams`, `exam_results`, `listings`, `requests`, `payments`, `study_tasks`, `messages`, `notifications`).

### Slayt 5 — Tasarım Kalıplarına Genel Bakış (5 Kalıp)
- Özet tablo:
  - **Factory** (`UserFactory`) — Kerem
  - **Strategy** (`NetCalculator`) — Kerem
  - **State** (`RequestContext`) — Recep
  - **Repository** (`BaseRepository`) — Recep
  - **Observer** (`EventBus` + `notification.observers.js`) — **Emir Ali**

### Slayt 6 — Factory & Strategy Kalıpları (Kerem)
- `UserFactory.create(role, data)` ile role özel izinler.
- `NetCalculator` ile TYT/AYT (4 yanlış 1 doğru) ve LGS (3 yanlış 1 doğru) net hesaplama stratejileri.

### Slayt 7 — State & Repository Kalıpları (Recep)
- `RequestContext` durum diyagramı (`PENDING → APPROVED → PAID → COMPLETED / CANCELLED`).
- `BaseRepository` ile SQL soyutlama ve kod tekrarının önlenmesi.

### Slayt 8 — Observer Kalıbı: Derinlemesine İnceleme (Emir Ali)
- **Anlatım Analojisi:** *"YouTube aboneliği gibi çalışır: Bir kanal yeni video (olay) yayınlar; aboneler (dinleyiciler) anında haberdar olur. Kanal aboneleri tek tek tanımak zorunda değildir."*
- Kod kesiti:
  ```js
  // Yayınlayıcı (ör. requests veya exams modülü)
  EventBus.publish(EventBus.EVENTS.REQUEST_STATUS_CHANGED, { userId: 3, status: 'APPROVED' });

  // Dinleyici (notification.observers.js)
  EventBus.subscribe(EVENTS.REQUEST_STATUS_CHANGED, async ({ userId, status }) => {
    await repo.createNotification({ userId, type: 'talep', message: ... });
    io.to(`user:${userId}`).emit('notification', ...);
  });
  ```
- **Mimari Kazanç:** Gevşek bağlılık (low coupling), tek yerden yönetilen `EVENTS` sabitleri, hata izolasyonu.

### Slayt 9 — Gerçek Zamanlı Sohbet ve Bildirim Mimarisi (Emir Ali)
- Görsel: `docs/mimari.md` Socket.IO Sequence Diagram.
- Her kullanıcı bağlandığında kendi odasına katılır (`user:<id>`).
- Mesaj hem PostgreSQL `messages` tablosuna kaydedilir hem de `EventBus` üzerinden `NEW_MESSAGE` olayıyla karşı tarafa bildirim üretir.

### Slayt 10 — Yönetici Paneli ve Güvenlik (Emir Ali)
- `requireAuth` + `requireRole('admin')` ile çift katmanlı yetkilendirme.
- İstatistik kartları, kullanıcı arama/filtreleme, ban/engel kaldırma ve ilan denetimi.

### Slayt 11 — Ekip Çalışma Süreci (GitHub Flow)
- `feature/* → PR + Code Review + Approve → dev → main` akışı.
- Dosya sahipliği disiplini ile sıfır çakışma (merge conflict) hedefi.

### Slayt 12 — Canlı Demo ve Soru-Cevap
- Canlı demo geçişi.

---

## Bölüm 2: Adım Adım Canlı Demo Senaryosu

### Hazırlık (Sunumdan 5 Dakika Önce)
1. Docker Desktop açık olmalı.
2. Proje klasöründe servisleri başlat:
   ```bash
   docker compose up --build
   ```
3. Sağlık kontrollerini doğrula:
   - `http://localhost:5000/api/health` → `{"durum":"çalışıyor","veritabani":"bağlı"}`
   - `http://localhost:3000` → "Backend: çalışıyor · Veritabanı: bağlı"
4. İki tarayıcı penceresi yan yana aç:
   - **Sol Pencere (Normal):** Mehmet Öğrenci (`mehmet@koc.com` / `123456`)
   - **Sağ Pencere (Gizli):** Ayşe Koç (`ayse@koc.com` / `123456`)

### Demo Akışı (5 Dakika)

1. **Sistem Sağlık ve İlanlar (30 sn):**
   - Ana sayfada veritabanı bağlantısını ve `/listings` sayfasında koç ilanlarını göster.
2. **Gerçek Zamanlı Sohbet — Socket.IO (90 sn):**
   - Sol pencerede (`/chat`) Mehmet Öğrenci olarak Ayşe Koç'u seç ve `"Merhaba hocam, bu haftaki türev ödevini bitirdim."` mesajını gönder.
   - Sağ pencerede (Ayşe Koç) mesajın sayfa yenilenmeden anında belirdiğini, yazarken `"yazıyor..."` göstergesinin çalıştığını ve sağ altta **Yeni Mesaj Toast** bildiriminin açıldığını göster.
   - Sayfayı yenileyerek mesajın PostgreSQL `messages` tablosundan geri yüklendiğini kanıtla.
3. **Observer Kalıbı ve Anlık Bildirimler (90 sn):**
   - Üst bardaki **🔔 Bildirimler** butonuna tıkla; okunmamış sayısını ve bildirim listesini göster.
   - Açılır pencerenin altındaki **Test: Talep Onayı** veya **Test: Yeni Deneme** butonuna basarak `EventBus → Observer → PostgreSQL → Socket.IO → Toast + 🔔 Sayacı` akışını canlı göster.
   - Bir bildirime tıklayarak okundu işaretlenmesini (`PATCH /api/notifications/:id/read`) ve rozetin 1 azalmasını göster.
4. **Yönetici Paneli ve Rol Koruması (60 sn):**
   - Öğrenci oturumuyla `/admin` sayfasına girildiğinde `403` yetkisiz erişim uyarısını göster.
   - `admin@koc.com` ile giriş yap; `/admin` ekranında kullanıcı/ilan/talep istatistik kartlarını, kullanıcı arama/filtrelemeyi ve bir kullanıcının durumunu `Engelle` / `Engeli Kaldır` ile değiştirmeyi göster.
5. **Kapanış (30 sn):**
   - GitHub üzerindeki `docs/` klasöründe otomatik çizilen Mermaid mimari, ER ve UML sınıf diyagramlarını göstererek sunumu sonlandır.
