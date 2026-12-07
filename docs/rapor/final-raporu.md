# 📄 Final Proje Raporu — Öğrenci Koçluk ve Gelişim Platformu

**Ders:** Yazılım ve Tasarım Mimarisi  
**Proje:** Öğrenci Koçluk ve Gelişim Platformu  
**Ekip:** Kerem · Recep · Kenan · Emir Ali  
**Dokümantasyon & Canlı Modüller Sorumlusu:** Emir Ali

---

## 1. Proje Özeti ve Amaç

**Öğrenci Koçluk ve Gelişim Platformu**, TYT, AYT ve LGS gibi sınavlara hazırlanan öğrencilerin bireysel koçlarla eşleşmesini, deneme net gelişimlerini grafiklerle takip etmesini, haftalık çalışma görevlerini yönetmesini ve koçlarıyla gerçek zamanlı iletişim kurmasını sağlayan **modüler monolit** mimarili bir web uygulamasıdır.

Platform üç kullanıcı rolünü destekler:
- **Öğrenci (`student`):** Koç ilanlarını inceler, koçluk talebi oluşturur, deneme netlerini kaydedip gelişim grafiğini izler, çalışma görevlerini tamamlar ve koçuyla anlık sohbet eder.
- **Koç (`coach`):** Koçluk ilanı yayınlar, gelen talepleri onaylar, öğrencilerine haftalık görev atar, deneme bildirimleri alır ve öğrencileriyle mesajlaşır.
- **Yönetici (`admin`):** Platform istatistiklerini izler, kullanıcıları denetler (engelleme / engel kaldırma) ve uygunsuz ilanları kaldırır.

---

## 2. Sistem Mimarisi ve Teknoloji Yığını

### 2.1. Neden Modüler Monolit?
Dört kişilik geliştirici ekibinin paralel çalışabilmesi, ortak dosyalar üzerinde çakışmaların en aza indirilmesi ve dağıtımın tek bir Docker Compose dosyasıyla kolayca yönetilebilmesi için **Modüler Monolit** mimarisi seçilmiştir. Her iş alanı kendi klasöründe (`backend/src/modules/<modul>`) yaşar; veritabanı erişimi `BaseRepository`, modüller arası olay iletişimi ise `EventBus` üzerinden soyutlanır.

### 2.2. Teknoloji Yığını

| Katman | Teknoloji | Görevi |
|---|---|---|
| **Frontend** | React 18, Vite, React Router, Axios, Recharts, Socket.IO Client | Tek sayfa uygulama (SPA), grafikler ve canlı sohbet/bildirim arayüzü |
| **Backend** | Node.js, Express 4, Socket.IO 4, JWT, bcryptjs | REST API, rol tabanlı yetkilendirme ve WebSocket sunucusu |
| **Veritabanı** | PostgreSQL 16 (`pg` Pool) | İlişkisel veri kalıcılığı (9 tablo) |
| **Altyapı & Süreç** | Docker Compose, GitHub Flow (`main ← dev ← feature/*`) | Tek komutla kurulum, PR incelemeli ekip geliştirme |

*(Sistem mimarisi ve sıra diyagramları için bkz. [../mimari.md](../mimari.md), ER diyagramı için bkz. [../veritabani.md](../veritabani.md).)*

---

## 3. Uygulanan 5 Tasarım Kalıbı

Projede nesne yönelimli tasarım prensiplerini (SOLID) somutlaştırmak amacıyla **5 farklı tasarım kalıbı** doğrudan çalışan koda entegre edilmiştir:

1. **Observer Kalıbı (`EventBus.js` + `notification.observers.js` — Emir Ali):**  
   Diğer modüller (`chat`, `requests`, `exam-analysis`, `payment`, `admin`) bildirim modülünü tanımadan yalnızca `EventBus.publish(EVENTS.<OLAY>, veri)` çağrısı yapar. Gözlemciler olayı yakalar, `notifications` tablosuna yazar ve `Socket.IO` ile hedef kullanıcının `user:<id>` odasına anlık iletir. Hata izolasyonu sayesinde bir dinleyicinin hata alması diğerlerini durdurmaz.
2. **Factory Kalıbı (`UserFactory.js` — Kerem):**  
   `UserFactory.create(role, data)` ile role göre `Student`, `Coach` veya `Admin` nesnesi ve rol bazlı yetki dizisi üretilir.
3. **Strategy Kalıbı (`NetCalculator.js` — Kerem):**  
   `TytStrategy`, `AytStrategy` (`d - y/4`) ve `LgsStrategy` (`d - y/3`) sınıfları ile net hesaplama algoritması çalışma zamanında değiştirilebilir.
4. **State Kalıbı (`RequestContext.js` — Recep):**  
   Talep yaşam döngüsündeki `PENDING → APPROVED → PAID → COMPLETED` ve `CANCELLED` geçişleri durum sınıfları tarafından denetlenir; geçersiz geçişler hata fırlatır.
5. **Repository Kalıbı (`BaseRepository.js` + modül repository'leri — Recep ve Ekip):**  
   Ortak CRUD sorguları `BaseRepository` içinde merkezileştirilmiş; `ListingRepository`, `ChatRepository` ve `NotificationRepository` bu sınıftan kalıtım alarak kendi alan sorgularını eklemiştir.

*(Tüm UML sınıf diyagramları için bkz. [../tasarim-kaliplari.md](../tasarim-kaliplari.md).)*

---

## 4. Emir Ali Tarafından Geliştirilen Modüller

### 4.1. Gerçek Zamanlı Sohbet (`chat`)
- **Backend:** `ChatRepository`, `chat.socket.js` (`join`, `message`, `typing` olayları + DB kayıt + `NEW_MESSAGE` olayı yayınlama) ve `chat.routes.js` (`GET /contacts`, `GET /:otherUserId`, `POST /:otherUserId`, `PATCH /:otherUserId/read`).
- **Frontend:** `socket.js` bağlantı yöneticisi ve `Chat.jsx` ekranı (kişi listesi, arama, okunmamış rozeti, anlık mesaj balonları, yazıyor göstergesi, otomatik kaydırma ve çift mesaj koruması).

### 4.2. Observer Tabanlı Bildirim Sistemi (`notifications` + `EventBus`)
- **Backend:** `EventBus.js` (6 olay türü, güvenli async hata izolasyonu), `NotificationRepository`, `notification.observers.js` (DB kaydı + Socket.IO `notification` yayını) ve `notifications.routes.js` (`GET /me`, `PATCH /:id/read`, `PATCH /read-all`, `POST /test-event`).
- **Frontend:** `NotificationCenter.jsx` — 🔔 bildirim zili, okunmamış sayacı rozeti, açılır bildirim geçmişi listesi, tekil/toplu okundu işaretleme, sağ alt köşede açılan anlık **Toast** kutuları ve canlı Observer test butonları.

### 4.3. Yönetici Paneli (`admin`)
- **Backend:** `AdminRepository` ve `admin.routes.js` — tamamı `requireAuth, requireRole('admin')` ile korunan kullanıcı listeleme/filtreleme, engelleme/engel kaldırma (`PATCH /users/:id/ban` + kendini engelleme koruması + `USER_BANNED` olayı), platform istatistikleri (`GET /stats`) ve ilan denetimi (`GET /listings`, `DELETE /listings/:id`).
- **Frontend:** `Admin.jsx` — 4 istatistik kartı, arama ve rol filtreli kullanıcı tablosu, engelleme/engel kaldırma aksiyonları, ilan denetim sekmesi ve yetkisiz erişim uyarıları.

---

## 5. Güvenlik ve Yetkilendirme

- Tüm korumalı uç noktalar `authMiddleware.js` (`requireAuth`) üzerinden JWT doğrulaması yapar.
- Yönetici uç noktaları ek olarak `requireRole('admin')` ile rol kontrolünden geçer.
- SQL enjeksiyonuna karşı tüm sorgular PostgreSQL parametreli sorgular (`$1, $2, ...`) ile yazılmıştır.
- `AdminRepository` hiçbir sorguda `password_hash` sütununu döndürmez.
- Gizli ortam değişkenleri `.env` dosyasında tutulur ve `.gitignore` ile sürüm kontrolü dışında bırakılır.

---

## 6. Test ve Doğrulama Senaryoları

| # | Test Senaryosu | Beklenen Sonuç |
|---|---|---|
| T1 | İki farklı tarayıcıda (`Ayşe Koç` ve `Mehmet Öğrenci`) `/chat` ekranını açıp mesaj gönderme | Mesaj karşı ekranda sayfa yenilenmeden görünür, `messages` tablosuna kaydedilir |
| T2 | Sayfa yenilendiğinde `GET /api/chat/:otherUserId` çağrısı | Önceki mesaj geçmişi kronolojik sırada eksiksiz yüklenir |
| T3 | `EventBus.publish(EVENTS.REQUEST_STATUS_CHANGED, ...)` tetiklenmesi | Bildirim `notifications` tablosuna yazılır, alıcı ekranında Toast açılır ve 🔔 sayacı +1 artar |
| T4 | Bildirime tıklanarak `PATCH /api/notifications/:id/read` çağrılması | Bildirim okundu olarak işaretlenir, okunmamış sayacı 1 azalır |
| T5 | Öğrenci token'ı ile `GET /api/admin/users` isteği | `403 Forbidden` (`Yetkiniz yok`) döner |
| T6 | Admin token'ı ile `GET /api/admin/stats` ve `PATCH /api/admin/users/3/ban` | İstatistikler gelir, kullanıcı `is_active = false` olur ve `USER_BANNED` bildirimi üretilir |

---

## 7. Ekran Görüntüleri (Docker Ortamı Çalıştırıldığında Eklenecek)

> Aşağıdaki görseller, `docker compose up --build` ile sistem ayağa kaldırıldıktan sonra `docs/rapor/screenshots/` klasörüne kaydedilerek bu bölüme eklenebilir:

1. `01-ana-sayfa.png` — `http://localhost:3000` (Backend & Veritabanı bağlı durumu)
2. `02-sohbet-iki-pencere.png` — Normal ve gizli tarayıcı penceresinde anlık Socket.IO mesajlaşma
3. `03-bildirim-toast-ve-zil.png` — 🔔 okunmamış sayacı, açılır bildirim listesi ve sağ altta anlık Toast
4. `04-yonetici-paneli-istatistik.png` — İstatistik kartları ve kullanıcı yönetimi tablosu
5. `05-yonetici-ilan-denetimi.png` — İlan denetimi sekmesi ve silme işlemi
