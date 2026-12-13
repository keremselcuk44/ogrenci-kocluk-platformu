# 📡 API ve Socket.IO Referansı

**Sorumlu:** Emir Ali  
**Temel URL:** `http://localhost:5000`  
**Kimlik Doğrulama:** JWT Bearer Token (`Authorization: Bearer <token>`)

---

## 1. Sistem Sağlık Kontrolü

| Metot | Uç Nokta | Yetki | Açıklama |
|---|---|---|---|
| `GET` | `/api/health` | Herkese açık | Backend ve PostgreSQL bağlantı durumunu döndürür |

**Örnek Yanıt (`200 OK`):**
```json
{ "durum": "çalışıyor", "veritabani": "bağlı" }
```

---

## 2. Sohbet Modülü (`/api/chat`) — Emir Ali

| Metot | Uç Nokta | Yetki | Açıklama |
|---|---|---|---|
| `GET` | `/api/chat` | Herkese açık | Modül sağlık ve uç nokta özeti |
| `GET` | `/api/chat/contacts` | `requireAuth` | Aktif kullanıcı listesi, son mesaj önizlemesi ve okunmamış mesaj sayıları |
| `GET` | `/api/chat/:otherUserId` | `requireAuth` | Giriş yapan kullanıcı ile `:otherUserId` arasındaki kronolojik mesaj geçmişi (`?limit=100&offset=0`) |
| `POST` | `/api/chat/:otherUserId` | `requireAuth` | REST üzerinden yeni mesaj gönderme (`messages` tablosuna kayıt + `NEW_MESSAGE` olayı) |
| `PATCH` | `/api/chat/:otherUserId/read` | `requireAuth` | Karşı kullanıcıdan gelen okunmamış mesajları okundu işaretler |

**Örnek İstek (`POST /api/chat/2`):**
```json
{ "text": "Merhaba hocam, haftalık program hakkında sorum var." }
```

**Örnek Yanıt (`200 OK` — `GET /api/chat/2`):**
```json
{
  "otherUser": { "id": 2, "name": "Ayşe Koç", "email": "ayse@koc.com", "role": "coach", "is_active": true },
  "messages": [
    {
      "id": 1,
      "sender_id": 3,
      "receiver_id": 2,
      "from": 3,
      "to": 2,
      "sender_name": "Mehmet Öğrenci",
      "content": "Merhaba hocam",
      "text": "Merhaba hocam",
      "is_read": true,
      "created_at": "2026-12-05T18:30:00.000Z",
      "at": "2026-12-05T18:30:00.000Z"
    }
  ]
}
```

---

## 3. Bildirimler Modülü (`/api/notifications`) — Emir Ali

| Metot | Uç Nokta | Yetki | Açıklama |
|---|---|---|---|
| `GET` | `/api/notifications` | Herkese açık | Modül durum bilgisi |
| `GET` | `/api/notifications/me` | `requireAuth` | Giriş yapan kullanıcının bildirimleri ve `unreadCount` (`?unreadOnly=true&limit=50`) |
| `PATCH` | `/api/notifications/:id/read` | `requireAuth` | Belirtilen bildirimi okundu işaretler (yalnızca bildirimin sahibi) |
| `PATCH` | `/api/notifications/read-all` | `requireAuth` | Kullanıcının tüm okunmamış bildirimlerini okundu işaretler |
| `POST` | `/api/notifications/test-event` | `requireAuth` | Observer (`EventBus`) akışını canlı test etmek için örnek olay yayınlar |

**Örnek Yanıt (`200 OK` — `GET /api/notifications/me`):**
```json
{
  "unreadCount": 1,
  "notifications": [
    {
      "id": 4,
      "user_id": 3,
      "type": "talep",
      "message": "\"TYT Matematik Koçluğu\" talebinizin durumu güncellendi: Onaylandı",
      "is_read": false,
      "created_at": "2026-12-05T18:45:00.000Z"
    }
  ]
}
```

---

## 4. Yönetici Paneli Modülü (`/api/admin`) — Emir Ali

> Tüm uç noktalar `requireAuth` ve `requireRole('admin')` ara katmanları ile korunmaktadır. Admin rolüne sahip olmayan istekler `403 Forbidden`, oturumsuz istekler `401 Unauthorized` döner.

| Metot | Uç Nokta | Yetki | Açıklama |
|---|---|---|---|
| `GET` | `/api/admin` | `admin` | Yönetici modülü durum bilgisi |
| `GET` | `/api/admin/users` | `admin` | Tüm kullanıcılar (`password_hash` hariç; `?role=`, `?search=`, `?isActive=` filtreli) |
| `PATCH` | `/api/admin/users/:id/ban` | `admin` | Kullanıcıyı engeller veya engelini kaldırır (`{ "is_active": false }` veya toggle); kendi hesabını engellemeye izin vermez |
| `GET` | `/api/admin/stats` | `admin` | Kullanıcı, ilan, talep (durum kırılımlı) ve aktivite (deneme, mesaj, bildirim, gelir) istatistikleri |
| `GET` | `/api/admin/listings` | `admin` | Denetim amaçlı tüm ilan listesi (koç adı/e-posta dahil) |
| `DELETE` | `/api/admin/listings/:id` | `admin` | Uygunsuz ilanı kalıcı olarak siler |

**Örnek Yanıt (`200 OK` — `GET /api/admin/stats`):**
```json
{
  "users": { "total": 3, "students": 1, "coaches": 1, "admins": 1, "active": 3, "banned": 0 },
  "listings": { "total": 2, "active": 2 },
  "requests": { "total": 0, "pending": 0, "approved": 0, "paid": 0, "completed": 0, "cancelled": 0 },
  "activity": { "exams": 2, "messages": 5, "notifications": 4, "payments": 0, "total_revenue": "0.00" }
}
```

---

## 5. Diğer Ekip Modülleri (Proje Genel Haritası)

| Modül | Sorumlu | Uç Noktalar |
|---|---|---|
| **Auth** (`/api/auth`) | Kerem | `POST /register` (UserFactory), `POST /login` (JWT), `GET /me` |
| **Exam Analysis** (`/api/exams`) | Kerem | `GET /`, `POST /calculate` (NetCalculator Strategy), deneme CRUD |
| **Listings** (`/api/listings`) | Recep | `GET /` (ListingRepository), `POST /`, `PUT /:id`, `DELETE /:id` |
| **Requests** (`/api/requests`) | Recep | `GET /`, `POST /demo-akis` (RequestContext State), talep durum geçişleri |
| **Payments** (`/api/payments`) | Recep | `GET /`, `POST /` (demo ödeme + `PAYMENT_COMPLETED` olayı) |
| **Study Plan** (`/api/study-plan`) | Kenan | `GET /tasks`, `POST /tasks`, `PATCH /tasks/:id` |

---

## 6. Socket.IO Olay Sözleşmesi (`http://localhost:5000`)

### İstemciden Sunucuya (Client → Server)

| Olay | Yük (Payload) | Açıklama |
|---|---|---|
| `join` | `userId` (number) | Kullanıcıyı `user:<userId>` odasına dahil eder |
| `message` | `{ to, from, text, senderName? }` | Mesajı `messages` tablosuna yazar, alıcıya iletir, `NEW_MESSAGE` olayını yayınlar |
| `typing` | `{ to, from, isTyping }` | Karşı tarafa "yazıyor..." durumunu bildirir |

### Sunucudan İstemciye (Server → Client)

| Olay | Yük (Payload) | Açıklama |
|---|---|---|
| `joined` | `{ userId, room }` | Oda katılım onayı |
| `message` | `{ id, from, to, text, sender_name, at, ... }` | Yeni gelen sohbet mesajı |
| `message:sent` | `{ id, from, to, text, at, ... }` | Gönderilen mesajın sunucu kaydı onayı |
| `message:error` | `{ ok: false, hata }` | Geçersiz mesaj hatası |
| `typing` | `{ from, isTyping }` | Karşı tarafın yazma durumu |
| `notification` | `{ id, user_id, type, tip, message, mesaj, is_read, created_at }` | Observer kalıbıyla üretilen anlık bildirim |

---

## 7. Standart HTTP Durum Kodları

| Kod | Anlamı |
|---|---|
| `200 OK` | İstek başarıyla tamamlandı |
| `201 Created` | Yeni kayıt oluşturuldu |
| `400 Bad Request` | Eksik veya geçersiz parametre / iş kuralı ihlali |
| `401 Unauthorized` | JWT token eksik veya geçersiz |
| `403 Forbidden` | Kullanıcının rolü bu işlem için yetkili değil |
| `404 Not Found` | İstenen kayıt bulunamadı |
| `500 Internal Server Error` | Beklenmeyen sunucu hatası (`errorHandler.js` üzerinden JSON döner) |
