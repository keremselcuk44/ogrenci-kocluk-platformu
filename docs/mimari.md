# 🏗️ Sistem Mimarisi — Öğrenci Koçluk ve Gelişim Platformu

**Sorumlu:** Emir Ali  
**Mimari Yaklaşım:** Modüler Monolit (Modular Monolith) + Olay Güdümlü İç İletişim (EventBus / Observer) + Gerçek Zamanlı WebSocket (Socket.IO)

---

## 1. Yüksek Düzey Sistem ve Konteyner Mimarisi

Uygulama Docker Compose üzerinde üç ana servis olarak çalışır. Geliştiricilerin yerel makinelerine Node.js veya PostgreSQL kurmasına gerek kalmadan tüm ortam izole konteynerlerde ayağa kalkar.

```mermaid
flowchart LR
    Browser["Tarayıcı (React SPA)"]
    Frontend["Frontend Konteyneri\nReact + Vite\nlocalhost:3000"]
    Backend["Backend Konteyneri\nNode.js + Express + Socket.IO\nlocalhost:5000"]
    DB[("PostgreSQL 16\nkoc_db\nlocalhost:5432")]

    Browser -- "HTTP / WebSocket" --> Frontend
    Browser -- "REST API (Axios + JWT)" --> Backend
    Browser <-- "Socket.IO (Sohbet + Bildirim)" --> Backend
    Backend -- "pg Pool (SQL)" --> DB
```

---

## 2. Modüler Monolit Backend Yapısı

Backend tek bir dağıtılabilir servis olarak çalışır ancak iş alanları (`modules/`) birbirinden kesin sınırlarla ayrılmıştır. Modüller doğrudan birbirini çağırmak yerine ortak `EventBus` üzerinden gevşek bağlı (loosely coupled) şekilde haberleşir.

```mermaid
flowchart TD
    Server["server.js (HTTP + Express + Socket.IO)"]

    subgraph Shared["Ortak Katman (shared/ & config/)"]
        DB["config/db.js (PostgreSQL Pool)"]
        AuthMW["middleware/authMiddleware.js (JWT & RBAC)"]
        ErrMW["middleware/errorHandler.js"]
        BaseRepo["BaseRepository.js (Repository Kalıbı)"]
        Bus["EventBus.js (Observer Kalıbı)"]
    end

    subgraph Modules["İş Modülleri (modules/)"]
        MAuth["auth (Kerem)\nUserFactory"]
        MExam["exam-analysis (Kerem)\nNetCalculator"]
        MList["listings (Recep)\nListingRepository"]
        MReq["requests (Recep)\nRequestContext"]
        MPay["payment (Recep)"]
        MPlan["study-plan (Kenan)"]
        MChat["chat (Emir Ali)\nREST + Socket.IO"]
        MNotif["notifications (Emir Ali)\nObserver Dinleyicileri"]
        MAdmin["admin (Emir Ali)\nYönetici API"]
    end

    Server --> AuthMW
    Server --> Modules
    Server --> ErrMW

    MAuth --> DB
    MExam --> Bus
    MList --> BaseRepo
    MReq --> Bus
    MPay --> Bus
    MPlan --> DB
    MChat --> BaseRepo
    MChat --> Bus
    MNotif --> BaseRepo
    Bus --> MNotif
    MAdmin --> DB
    MAdmin --> Bus
    BaseRepo --> DB
```

---

## 3. Gerçek Zamanlı Sohbet ve Observer Bildirim Akışı

Aşağıdaki sıra diyagramı, bir öğrencinin koçuna mesaj göndermesi veya başka bir modülün (`requests`, `exam-analysis`, `payment`) olay yayınlaması durumunda `EventBus`, `PostgreSQL` ve `Socket.IO` bileşenlerinin nasıl birlikte çalıştığını gösterir.

```mermaid
sequenceDiagram
    actor Ogrenci as Öğrenci Tarayıcı (Chat.jsx)
    participant ChatSocket as chat.socket.js
    participant ChatRepo as ChatRepository
    participant DB as PostgreSQL
    participant Bus as EventBus (Observer)
    participant NotifObs as notification.observers.js
    participant NotifRepo as NotificationRepository
    actor Koc as Koç Tarayıcı (Chat.jsx + NotificationCenter)

    Note over Ogrenci,Koc: Her iki kullanıcı bağlandığında socket.emit("join", userId) çağırır.
    Ogrenci->>ChatSocket: socket.emit("message", { to, from, text })
    ChatSocket->>ChatRepo: saveMessage({ senderId, receiverId, content })
    ChatRepo->>DB: INSERT INTO messages (...) RETURNING *
    DB-->>ChatRepo: Kaydedilen mesaj satırı
    ChatRepo-->>ChatSocket: Mesaj nesnesi
    ChatSocket->>Koc: io.to("user:2").emit("message", payload)
    ChatSocket-->>Ogrenci: ack({ ok: true, message })

    ChatSocket->>Bus: EventBus.publish(EVENTS.NEW_MESSAGE, { to, from, senderName, text })
    Bus->>NotifObs: Abone dinleyici tetiklenir
    NotifObs->>NotifRepo: createNotification({ userId: 2, type: "mesaj", message })
    NotifRepo->>DB: INSERT INTO notifications (...) RETURNING *
    DB-->>NotifRepo: Bildirim satırı
    NotifObs->>Koc: io.to("user:2").emit("notification", payload)
    Note over Koc: Sağ altta Toast açılır ve 🔔 okunmamış sayacı +1 artar.
```

---

## 4. Katmanlar ve Ekip Sorumluluk Haritası

| Katman / Klasör | Sorumlu | Açıklama |
|---|---|---|
| `backend/src/modules/auth`, `exam-analysis` | Kerem | JWT kimlik doğrulama, Factory & Strategy kalıpları |
| `backend/src/modules/listings`, `requests`, `payment`, `database/` | Recep | Veritabanı şeması, Repository & State kalıpları |
| `backend/src/modules/study-plan`, `frontend/src/App.jsx`, `pages/study-plan` | Kenan | Çalışma planı, genel yerleşim ve Recharts grafikleri |
| `backend/src/modules/chat`, `notifications`, `admin`, `shared/EventBus.js` | Emir Ali | Anlık sohbet, Observer bildirim altyapısı, yönetici API |
| `frontend/src/api/socket.js`, `pages/chat`, `pages/admin`, `docs/` | Emir Ali | Sohbet & bildirim arayüzü, yönetici paneli, tüm dokümantasyon |

---

## 5. Ortak `App.jsx` Menü Entegrasyonu Notu

Bildirim zili ve anlık Toast bileşeni (`frontend/src/pages/chat/NotificationCenter.jsx`), ortak dosya çakışmasını önlemek amacıyla `Chat.jsx` ve `Admin.jsx` üst çubuklarına doğrudan bağlanmıştır. Kenan ile ortak dosya (`App.jsx`) üzerinde mutabakat sağlandığında tüm sayfalarda görünmesi için yan menüye yalnızca iki satır eklenmesi yeterlidir:

```jsx
import NotificationCenter from './pages/chat/NotificationCenter';
// <nav className="nav"> içine:
<NotificationCenter />
```
