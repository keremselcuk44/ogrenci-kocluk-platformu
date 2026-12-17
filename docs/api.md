# 📡 API ve Socket.IO Referansı (v2)

**Sorumlu:** Emir Ali  
**Temel URL:** `http://localhost:5000`  
**Kimlik Doğrulama:** JWT Bearer Token (`Authorization: Bearer <token>`) — `requireAuth` her istekte kullanıcının veritabanında aktif (`is_active = TRUE`) olduğunu ve güncel rolünü doğrular; engellenen kullanıcının eski token'ı `403` döner.

---

## 1. Sistem Sağlık Kontrolü

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `GET` | `/api/health` | Herkese açık | Backend ve PostgreSQL bağlantı durumu |

---

## 2. Kimlik Doğrulama ve Profil (`/api/auth`) — Kerem

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `POST` | `/api/auth/register` | Herkese açık | Yeni öğrenci veya koç kaydı (`UserFactory`; `admin` açılamaz) → `{ token, kullanici }` |
| `POST` | `/api/auth/login` | Herkese açık | E-posta + şifre ile giriş → `{ token, kullanici }` |
| `GET` | `/api/auth/me` | Giriş gerekli (`student`, `coach`, `admin`) | Aktif oturumdaki kullanıcı bilgisi (`AuthContext` açılış doğrulaması) |
| `PATCH` | `/api/auth/me` | Giriş gerekli (`student`, `coach`, `admin`) | Kullanıcı adını günceller (`{ "name": "..." }`) → `{ kullanici }` |
| `PATCH` | `/api/auth/password` | Giriş gerekli (`student`, `coach`, `admin`) | Şifre değiştirir (`{ "currentPassword", "newPassword" }`) → `{ mesaj }` |

---

## 3. Deneme Analizi (`/api/exams`) — Kerem

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `POST` | `/api/exams/calculate` | Herkese açık | Kayıt yapmadan net hesaplar (`NetCalculator` Strategy: `TYT`, `AYT`, `LGS`) |
| `GET` | `/api/exams/subjects?type=TYT` | Giriş gerekli | Sınav türüne göre ders listesi ve soru sayıları |
| `GET` | `/api/exams/students` | `coach` | Koçun aktif öğrencilerinin listesi (`APPROVED` / `PAID` talebi olanlar) |
| `GET` | `/api/exams` | `student`, `coach`, `admin` | Deneme listesi (koç/admin için `?studentId=`, opsiyonel `?type=`) |
| `GET` | `/api/exams/stats` | `student`, `coach`, `admin` | Ortalama net, en güçlü/zayıf ders, gelişim ve grafik verisi |
| `GET` | `/api/exams/:id` | `student`, `coach`, `admin` | Tek denemenin ders bazlı detayı (yetki kontrollü) |
| `POST` | `/api/exams` | `student` | Yeni deneme ekler ve aktif koçlara `EXAM_ADDED` olayı yayınlar |
| `DELETE` | `/api/exams/:id` | `student` (kendi kaydı) | Deneme kaydını siler |

---

## 4. Koç İlanları (`/api/listings`) — Recep

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `GET` | `/api/listings` | Herkese açık | Aktif ilanları arar/listeler (`?search=&maxPrice=`) |
| `GET` | `/api/listings/mine` | `coach` | Koçun kendi ilanları (pasifler dahil) |
| `GET` | `/api/listings/:id` | Herkese açık | Tek ilan detayı |
| `POST` | `/api/listings` | `coach` | Yeni koçluk ilanı oluşturur (`title`, `description`, `subject`, `price`) |
| `PUT` | `/api/listings/:id` | `coach` (ilanın sahibi) | İlanı günceller |
| `DELETE` | `/api/listings/:id` | `coach` (ilanın sahibi) | Talebi yoksa siler, talebi varsa pasife alır |

---

## 5. Koçluk Talepleri (`/api/requests`) — Recep

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `GET` | `/api/requests` | `student`, `coach`, `admin` | Öğrenci: kendi talepleri · Koç: gelen talepler · Admin: tümü |
| `POST` | `/api/requests` | `student` | Yeni talep açar (`{ listingId, note }`) ve `REQUEST_CREATED` yayınlar |
| `PATCH` | `/api/requests/:id/approve` | `coach` (ilanın sahibi) | Talebi `PENDING → APPROVED` yapar ve `REQUEST_STATUS_CHANGED` yayınlar |
| `PATCH` | `/api/requests/:id/cancel` | `student` (sahibi) / `coach` (ilan sahibi) | Talebi `CANCELLED` durumuna geçirir ve `REQUEST_STATUS_CHANGED` yayınlar |
| `PATCH` | `/api/requests/:id/complete` | `coach` (ilanın sahibi) | Ödenmiş talebi `PAID → COMPLETED` yapar ve `REQUEST_STATUS_CHANGED` yayınlar |

---

## 6. Demo Ödeme (`/api/payments`) — Recep

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `GET` | `/api/payments` | `student`, `admin` | Öğrenci: kendi ödemeleri · Admin: tüm ödemeler |
| `POST` | `/api/payments` | `student` (talebin sahibi) | Onaylı talebi `PAID` yapar (`{ requestId }`), ödeme kaydı açar ve `PAYMENT_COMPLETED` yayınlar |

---

## 7. Çalışma Planı (`/api/study-plan`) — Kenan

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `GET` | `/api/study-plan/students` | `coach`, `admin` | Görev atanabilecek öğrenci listesi |
| `GET` | `/api/study-plan/tasks` | `student`, `coach`, `admin` | Görev listesi (opsiyonel `?studentId=`) |
| `POST` | `/api/study-plan/tasks` | `student`, `coach`, `admin` | Yeni görev oluşturur (`title`, `subject`, `due_date`, koç/admin için `student_id`) |
| `PATCH` | `/api/study-plan/tasks/:id` | Görev sahibi / atayan koç / `admin` | Görevi tamamlandı/bekliyor işaretler veya günceller (`TASK_COMPLETED` olayı) |
| `DELETE` | `/api/study-plan/tasks/:id` | Görev sahibi / atayan koç / `admin` | Görevi siler |

---

## 8. Sohbet Modülü (`/api/chat`) — Emir Ali

> Tüm korumalı uç noktalar rol bazlı eşleşme yetkisini doğrular: öğrenci yalnızca aktif koçlarıyla (`APPROVED`/`PAID`), koç yalnızca aktif öğrencileriyle, admin herkesle sohbet edebilir. Yetkisiz eşleşmede **`403 Forbidden`** döner.

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `GET` | `/api/chat` | Herkese açık | Modül durum bilgisi |
| `GET` | `/api/chat/contacts` | `student`, `coach`, `admin` | Rol bazlı sohbet kişileri + son mesaj + okunmamış sayısı |
| `GET` | `/api/chat/:otherUserId` | `student`, `coach`, `admin` (eşleşme kontrollü) | İki kullanıcı arasındaki kronolojik mesaj geçmişi (`?limit=100&offset=0`) |
| `POST` | `/api/chat/:otherUserId` | `student`, `coach`, `admin` (eşleşme kontrollü) | REST üzerinden mesaj gönderir (`messages` kayıt + `NEW_MESSAGE` olayı) |
| `PATCH` | `/api/chat/:otherUserId/read` | `student`, `coach`, `admin` (eşleşme kontrollü) | Karşı taraftan gelen mesajları okundu işaretler |

---

## 9. Bildirimler Modülü (`/api/notifications`) — Emir Ali

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `GET` | `/api/notifications` | Herkese açık | Modül durum bilgisi |
| `GET` | `/api/notifications/me` | `student`, `coach`, `admin` | Kullanıcının bildirimleri (`link` alanı dahil) ve `unreadCount` (`?unreadOnly=true&limit=50`) |
| `PATCH` | `/api/notifications/:id/read` | `student`, `coach`, `admin` (yalnızca kendi bildirimi) | Tek bildirimi okundu işaretler |
| `PATCH` | `/api/notifications/read-all` | `student`, `coach`, `admin` | Tüm okunmamış bildirimleri okundu işaretler |

**Bildirim Türü → Yönlendirme Linki (`link`):**
- `talep` / `odeme` → `/requests`
- `deneme` → `/exams`
- `gorev` → `/plan`
- `mesaj` → `/chat?user=<senderId>` (veya `/chat`)
- `sistem` → `/profile`

---

## 10. Yönetici Paneli ve Herkese Açık İstatistikler (`/api/admin`) — Emir Ali

| Metot | Uç Nokta | Yetki / Roller | Açıklama |
|---|---|---|---|
| `GET` | `/api/admin/public-stats` | **Herkese açık** | Ana sayfa için yalnızca özet sayılar: `{ coaches, students, activeListings }` |
| `GET` | `/api/admin/users` | `admin` | Sayfalamalı ve filtreli kullanıcı listesi (`?role=&isActive=&search=&page=1&limit=10`); `password_hash` dönmez |
| `PATCH` | `/api/admin/users/:id/ban` | `admin` | Kullanıcıyı engeller/açar; kendi hesabını engelleyemez; engellemede `USER_BANNED` → `force-logout` tetikler |
| `PATCH` | `/api/admin/users/:id/role` | `admin` | Kullanıcının rolünü değiştirir (`student` / `coach` / `admin`); kendi rolünü değiştiremez |
| `DELETE` | `/api/admin/users/:id` | `admin` | Kullanıcı hesabını kalıcı olarak siler; kendi hesabını silemez (açık oturuma `force-logout` gönderir) |
| `POST` | `/api/admin/coaches` | `admin` | Yeni koç hesabı oluşturur (`{ name, email, password }`) |
| `GET` | `/api/admin/stats` | `admin` | Kullanıcı (son 7 gün dahil), ilan, aktif talep ve toplam ödeme tutarı istatistikleri |
| `GET` | `/api/admin/listings` | `admin` | Denetim amaçlı tüm ilanlar (koç bilgisi ve branş dahil) |
| `DELETE` | `/api/admin/listings/:id` | `admin` | Uygunsuz ilanı kalıcı olarak siler |

**Örnek Yanıt (`GET /api/admin/public-stats`):**
```json
{ "coaches": 5, "students": 10, "activeListings": 7 }
```

---

## 11. Socket.IO Olay Sözleşmesi (`http://localhost:5000`)

### Bağlantı Kimlik Doğrulaması (`io.use`)
İstemci bağlanmadan önce JWT token'ı `socket.auth = { token }` içine koyar. Sunucu `jwt.verify` ile doğrular ve veritabanından `is_active = TRUE` kontrolü yapar; geçersiz/token'sız/engelli bağlantılar reddedilir. Başarılı bağlantıda sunucu kullanıcıyı kendisi `user:<socket.data.userId>` odasına alır.

### İstemciden Sunucuya (Client → Server)

| Olay | Yük (Payload) | Açıklama |
|---|---|---|
| `message` | `{ to, text }` | `from` her zaman sunucudaki `socket.data.userId`'dir; eşleşme yetkisi doğrulanır, DB'ye kaydedilir, alıcıya iletilir ve `NEW_MESSAGE` yayınlanır |
| `typing` | `{ to, isTyping }` | `from` her zaman `socket.data.userId`'dir; yetkili karşı tarafa yazma durumunu iletir |

### Sunucudan İstemciye (Server → Client)

| Olay | Yük (Payload) | Açıklama |
|---|---|---|
| `joined` | `{ userId, room }` | Sunucu tarafından otomatik oda katılım onayı |
| `message` | `{ id, from, to, text, sender_name, at, ... }` | Yeni gelen sohbet mesajı |
| `message:sent` | `{ id, from, to, text, at, ... }` | Gönderilen mesajın sunucu kaydı onayı |
| `message:error` | `{ ok: false, status?, hata }` | Yetkisiz veya geçersiz mesaj hatası |
| `typing` | `{ from, isTyping }` | Karşı tarafın yazma durumu |
| `notification` | `{ id, user_id, type, message, link, is_read, created_at }` | Observer kalıbıyla üretilen anlık bildirim |
| `force-logout` | `{ reason }` | Yönetici kullanıcıyı engellediğinde anında gönderilir; istemci `auth:logout` yayınlayıp oturumu kapatır ve sunucu soketi keser |
