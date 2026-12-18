# 📄 Final Proje Raporu — Öğrenci Koçluk ve Gelişim Platformu (v2)

**Ders:** Yazılım ve Tasarım Mimarisi  
**Proje:** Öğrenci Koçluk ve Gelişim Platformu  
**Ekip:** Kerem · Recep · Kenan · Emir Ali  
**Dokümantasyon & Canlı Modüller Sorumlusu:** Emir Ali

---

## 1. Proje Özeti ve Amaç

**Öğrenci Koçluk ve Gelişim Platformu**, TYT, AYT ve LGS sınavlarına hazırlanan öğrencilerin bireysel koçlarla eşleşmesini, deneme net gelişimlerini grafiklerle takip etmesini, haftalık çalışma görevlerini yönetmesini ve koçlarıyla güvenli biçimde gerçek zamanlı iletişim kurmasını sağlayan **modüler monolit** mimarili bir web uygulamasıdır.

Platform dört erişim seviyesini destekler:
- **Ziyaretçi:** Tanıtım ana sayfasını (`/`) ve koç ilanlarını (`/listings`) inceler; `/register` üzerinden öğrenci veya koç hesabı açabilir.
- **Öğrenci (`student`):** İlanlara talep gönderir, demo ödeme yapar, deneme netlerini kaydeder, haftalık görevlerini tamamlar ve yalnızca eşleştiği aktif koçlarla anlık sohbet eder.
- **Koç (`coach`):** Koçluk ilanı yayınlar, gelen talepleri onaylar, yalnızca aktif öğrencilerinin denemelerini görür, görev atar ve aktif öğrencileriyle mesajlaşır.
- **Yönetici (`admin`):** Platform istatistiklerini izler, kullanıcıları filtreler/sayfalar, yeni koç hesabı oluşturur, rol değiştirir, engelleme anında kullanıcının oturumunu sonlandırır (`force-logout`) ve ilan denetimi yapar.

---

## 2. Sistem ve Frontend Mimarisi

### 2.1. Modüler Monolit Backend
Backend tek bir Node.js/Express + Socket.IO servisi olarak çalışır ancak iş alanları (`auth`, `exam-analysis`, `listings`, `requests`, `payment`, `study-plan`, `chat`, `notifications`, `admin`) klasör sınırlarıyla ayrılmıştır. Tüm korumalı REST uçları `authMiddleware.js` ile JWT + veritabanı (`is_active`, `role`) doğrulamasından geçer.

### 2.2. Frontend Katmanları (`AuthContext → ProtectedRoute → Layout → Sayfa`)
- **`AuthContext.jsx` (`useAuth`):** Tüm uygulama tek oturum kaynağından beslenir; açılışta `/api/auth/me` ile token doğrulanır, `401` veya Socket.IO `force-logout` geldiğinde otomatik çıkış yapılır.
- **`ProtectedRoute` / `GuestRoute`:** Giriş yapmayanları `/login`'e yönlendirir (giriş sonrası geri döner); yetkisiz rollere `403 Forbidden`, bilinmeyen yollara `404 NotFound` gösterir.
- **`PublicLayout`, `AdaptiveLayout`, `AppLayout`:** Ziyaretçiye tanıtım menüsü, giriş yapan kullanıcıya rol bazlı yan menü (`navigation.js`), profil/çıkış menüsü, mobil çekmece menü ve **🔔 Bildirim Merkezi** sunar.

*(Diyagramlar için bkz. [../mimari.md](../mimari.md), ER diyagramı için [../veritabani.md](../veritabani.md), rol-sayfa tablosu için [../kullanici-kilavuzu.md](../kullanici-kilavuzu.md).)*

---

## 3. Uygulanan 5 Tasarım Kalıbı

1. **Observer Kalıbı (`EventBus.js` + `notification.observers.js` — Emir Ali):**  
   `REQUEST_CREATED`, `REQUEST_STATUS_CHANGED`, `EXAM_ADDED`, `PAYMENT_COMPLETED`, `NEW_MESSAGE`, `TASK_COMPLETED` ve `USER_BANNED` olayları merkezi `EventBus` üzerinden yayınlanır. Gözlemciler bildirimi `notifications` tablosuna kaydeder, yönlendirme `link`'ini ekler, `Socket.IO` ile hedef odaya iletir ve `USER_BANNED` durumunda `force-logout` gönderip soketi kapatır.
2. **Factory Kalıbı (`UserFactory.js` — Kerem):** Role göre `Student`, `Coach`, `Admin` nesnesi ve yetki listesi üretir.
3. **Strategy Kalıbı (`NetCalculator.js` — Kerem):** TYT/AYT (4 yanlış 1 doğru) ve LGS (3 yanlış 1 doğru) net hesaplamasını ve ders soru sınırlarını ayırır.
4. **State Kalıbı (`RequestContext.js` — Recep):** `PENDING → APPROVED → PAID → COMPLETED / CANCELLED` talep geçişlerini kurallı biçimde yönetir.
5. **Repository Kalıbı (`BaseRepository.js` + modül repository'leri — Recep ve Ekip):** Veritabanı erişimini iş mantığından ayırır.

*(UML sınıf diyagramları için bkz. [../tasarim-kaliplari.md](../tasarim-kaliplari.md).)*

---

## 4. Emir Ali Tarafından Geliştirilen Güvenlik ve Modül Güncellemeleri (v2)

### 4.1. Socket.IO Kimlik Doğrulama ve Rol Bazlı Sohbet (`E1`, `E2`)
- `chat.socket.js`: `io.use()` ara katmanında `socket.handshake.auth.token` `jwt.verify` ve veritabanı `is_active` kontrolünden geçer; geçersiz veya engellenmiş token'la bağlantı reddedilir.
- Sunucu bağlanan kullanıcıyı kendisi `user:<socket.data.userId>` odasına alır; istemciden gelen `join(userId)` ve `message.from` alanlarına kesinlikle güvenilmez.
- `ChatRepository.canChatWith()` ve `/api/chat/contacts`: öğrenci yalnızca aktif koçlarını, koç yalnızca aktif öğrencilerini, admin herkesi görür; yetkisiz eşleşmelerde API `403` ve Socket.IO hata döner.
- `Chat.jsx`: demo kodları kaldırıldı, `useAuth()` ve `errorMessage()` kullanıldı, `/chat?user=<id>` parametresiyle doğrudan sohbet açma ve boş durum ("Koç Bul") eklendi.

### 4.2. Bildirim Merkezi ve Anlık Çıkış (`E3`, `E4`)
- `NotificationCenter.jsx`: test butonları ve `POST /api/notifications/test-event` kaldırıldı, `useAuth()` kullanıldı, bildirimlere tıklanınca okundu işaretleme + ilgili sayfaya (`/requests`, `/exams`, `/plan`, `/chat?user=...`) yönlendirme eklendi.
- `TASK_COMPLETED` olayı dinlenerek koça görev tamamlama bildirimi gönderilir.
- `USER_BANNED` olayında `force-logout` yayınlanır, kullanıcının soketi kesilir ve `socket.js` üzerinden `window.dispatchEvent(new Event('auth:logout'))` ile açık sekme anında giriş ekranına düşer.

### 4.3. Yönetici Paneli ve Herkese Açık İstatistikler (`E5`, `E6`)
- `Admin.jsx`: `useAuth()`, `errorMessage()`, ortak `<Modal>` onay penceresi (`window.confirm` kaldırıldı), rol + durum filtresi, kayıt tarihi, "Daha Fazla Yükle" sayfalama, rol değiştirme ve yeni koç hesabı oluşturma eklendi.
- `GET /api/admin/stats`: aktif talep sayısı, toplam ödeme tutarı ve son 7 günde yeni kayıt olan kullanıcı sayısı eklendi.
- `GET /api/admin/public-stats`: giriş gerektirmeyen, ana sayfa için yalnızca özet sayıları (`coaches`, `students`, `activeListings`) döndüren uç eklendi.

---

## 5. Teslim Öncesi Uçtan Uca Test Senaryosu (10 Adım)

Temiz kurulum (`docker compose down -v && docker compose up --build`) sonrasında tüm ekiple doğrulanan kabul senaryosu:

| # | Test Adımı | Beklenen Sonuç |
|---|---|---|
| 1 | Ziyaretçi `/`, `/listings` gezer; `/panel`, `/exams`, `/admin` dener | Tanıtım ve ilanlar açılır; korumalı sayfalar `/login`'e yönlendirir |
| 2 | Yeni öğrenci kayıt olur (`/register`) | Otomatik giriş → `/panel`; menüde yalnızca öğrenci sayfaları vardır |
| 3 | Öğrenci ilana talep gönderir; koç (`ayse@koc.com`) onaylar | Öğrenciye anlık bildirim (Toast + 🔔) gelir; tıklayınca `/requests` açılır |
| 4 | Öğrenci demo ödemeyi tamamlar (`/payment/:requestId`) | Talep `PAID` olur, koça ödeme bildirimi gider |
| 5 | Koç "Öğrencilerim" ekranında bu öğrenciyi görür, görev atar | Başka koçların öğrencilerini göremez; öğrenciye görev eklenir |
| 6 | Öğrenci görevi tamamlar ve TYT denemesi ekler | Net otomatik hesaplanır, grafik güncellenir, koça bildirim gider |
| 7 | Koç öğrencinin denemelerini görür; iki tarayıcıda sohbet ederler | JWT korumalı Socket.IO ile anlık mesajlaşma çalışır; başka öğrenciye `403` döner |
| 8 | Yönetici (`admin@koc.com`) öğrenciyi engeller | Öğrencinin açık sekmesi `force-logout` ile anında `/login`'e düşer, tekrar giremez |
| 9 | Kullanıcı `/profile`'da ad/şifre günceller ve "Çıkış Yap" der | Güncelleme kalıcıdır; çıkış sonrası korumalı sayfalar açılmaz |
| 10 | Dar ekranda (mobil) tüm akış denenir | Çekmece menü ve tüm sayfalar taşma olmadan kullanılır |

---

## 6. Ekran Görüntüleri

Ekran görüntüsü yerleşim listesi [../kullanici-kilavuzu.md](../kullanici-kilavuzu.md#4-ekran-görüntüsü-yerleşim-planı-docker-çalıştırıldığında-eklenecek) dosyasında tanımlanmıştır (`docs/rapor/screenshots/`).
