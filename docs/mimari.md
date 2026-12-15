# 🏗️ Sistem Mimarisi — Öğrenci Koçluk ve Gelişim Platformu (v2)

**Sorumlu:** Emir Ali  
**Mimari Yaklaşım:** Modüler Monolit (Modular Monolith) + Olay Güdümlü İç İletişim (EventBus / Observer) + JWT Korumalı Gerçek Zamanlı WebSocket (Socket.IO)

---

## 1. Yüksek Düzey Sistem ve Konteyner Mimarisi

Uygulama Docker Compose üzerinde üç ana servis olarak çalışır.

```mermaid
flowchart LR
    Browser["Tarayıcı (React SPA)"]
    Frontend["Frontend Konteyneri\nReact + Vite\nlocalhost:3000"]
    Backend["Backend Konteyneri\nNode.js + Express + Socket.IO\nlocalhost:5000"]
    DB[("PostgreSQL 16\nkoc_db\nlocalhost:5432")]

    Browser -- "HTTP / SPA" --> Frontend
    Browser -- "REST API (Axios + JWT)" --> Backend
    Browser <-- "Socket.IO (JWT Handshake + Sohbet + Bildirim + force-logout)" --> Backend
    Backend -- "pg Pool (SQL)" --> DB
```

---

## 2. Frontend Katman Mimarisi (`AuthContext → ProtectedRoute → Layout → Sayfa`)

Tüm uygulama tek bir `AuthProvider` ile sarılıdır; sayfa erişimleri `ProtectedRoute` ve `GuestRoute` üzerinden rol bazlı olarak korunur, yerleşim ise oturum durumuna göre (`PublicLayout`, `AdaptiveLayout`, `AppLayout`) seçilir.

```mermaid
flowchart TD
    Main["main.jsx (BrowserRouter + AuthProvider)"]
    AuthCtx["AuthContext.jsx\nuseAuth() · /api/auth/me doğrulama\n401 & force-logout → otomatik çıkış"]
    App["App.jsx (Routes)"]

    subgraph Guards["Erişim ve Düzen Katmanı"]
        PubLayout["PublicLayout\nÜst menü + Alt bilgi"]
        GuestGuard["GuestRoute\nSadece giriş yapmamış ziyaretçi"]
        AdaptLayout["AdaptiveLayout\nZiyaretçi → PublicLayout\nGirişli → AppLayout"]
        ProtGuard["ProtectedRoute\nGiriş zorunlu → yoksa /login\nYanlış rol → 403 Forbidden"]
        AppLayout["AppLayout\nRol bazlı yan menü (navigation.js)\nÜst çubuk + Profil/Çıkış + NotificationCenter 🔔"]
    end

    subgraph Pages["Sayfalar"]
        PLand["/ → Landing.jsx\n* → NotFound (404)"]
        PAuth["/login, /register → Login, Register"]
        PList["/listings → Listings.jsx"]
        PCommon["/profile → Profile.jsx\n/chat → Chat.jsx (?user=)"]
        PStuCoach["/panel → Home.jsx\n/requests → Requests.jsx\n/plan → StudyPlan.jsx\n/exams → Exams.jsx"]
        PStudent["/payment/:requestId → Payment.jsx"]
        PAdmin["/admin → Admin.jsx"]
    end

    Main --> AuthCtx --> App
    App --> PubLayout --> PLand
    App --> GuestGuard --> PAuth
    App --> AdaptLayout --> PList
    App --> ProtGuard --> AppLayout
    AppLayout --> PCommon
    AppLayout --> PStuCoach
    AppLayout --> PStudent
    AppLayout --> PAdmin
```

---

## 3. Modüler Monolit Backend Yapısı

Backend tek bir dağıtılabilir servis olarak çalışır ancak iş alanları (`modules/`) birbirinden kesin sınırlarla ayrılmıştır. `authMiddleware.js` her istekte kullanıcıyı veritabanından (`is_active`, `role`) doğrular; `chat.socket.js` aynı doğrulamayı Socket.IO `io.use()` ara katmanında uygular.

```mermaid
flowchart TD
    Server["server.js (HTTP + Express + Socket.IO)"]

    subgraph Shared["Ortak Katman (shared/ & config/)"]
        DB["config/db.js (PostgreSQL Pool)"]
        AuthMW["middleware/authMiddleware.js (JWT + DB is_active & RBAC)"]
        ErrMW["middleware/errorHandler.js"]
        BaseRepo["BaseRepository.js (Repository Kalıbı)"]
        Bus["EventBus.js (Observer Kalıbı)"]
    end

    subgraph Modules["İş Modülleri (modules/)"]
        MAuth["auth (Kerem)\nUserFactory + profile/password"]
        MExam["exam-analysis (Kerem)\nNetCalculator (Strategy)"]
        MList["listings (Recep)\nListingRepository"]
        MReq["requests (Recep)\nRequestContext (State)"]
        MPay["payment (Recep)"]
        MPlan["study-plan (Kenan)"]
        MChat["chat (Emir Ali)\nJWT Socket.IO + Rol Bazlı Kişiler"]
        MNotif["notifications (Emir Ali)\nObserver + link + force-logout"]
        MAdmin["admin (Emir Ali)\npublic-stats + Yönetim API"]
    end

    Server --> AuthMW
    Server --> Modules
    Server --> ErrMW

    MAuth --> DB
    MExam --> Bus
    MList --> BaseRepo
    MReq --> Bus
    MPay --> Bus
    MPlan --> Bus
    MChat --> BaseRepo
    MChat --> Bus
    MNotif --> BaseRepo
    Bus --> MNotif
    MAdmin --> DB
    MAdmin --> Bus
    BaseRepo --> DB
```

---

## 4. JWT Korumalı Sohbet, Observer Bildirim ve `force-logout` Akışı

```mermaid
sequenceDiagram
    actor Istemci as İstemci Tarayıcı (Chat / AppLayout)
    participant SocketMW as chat.socket.js (io.use JWT)
    participant ChatRepo as ChatRepository
    participant DB as PostgreSQL
    participant Bus as EventBus (Observer)
    participant NotifObs as notification.observers.js
    actor Alici as Hedef Kullanıcı Tarayıcı

    Istemci->>SocketMW: socket.connect() { auth: { token } }
    SocketMW->>DB: SELECT id, name, role, is_active FROM users WHERE id = $1
    alt Token geçersiz veya is_active = FALSE
        SocketMW-->>Istemci: connect_error (Bağlantı reddedilir)
    else Doğrulama başarılı
        SocketMW->>SocketMW: socket.data.userId = user.id & socket.join("user:" + id)
        SocketMW-->>Istemci: joined { userId, room }
    end

    Istemci->>SocketMW: socket.emit("message", { to, text })
    Note over SocketMW: from her zaman socket.data.userId'dir; canChatWith() yetki kontrolü yapılır
    SocketMW->>ChatRepo: saveMessage({ senderId, receiverId, content })
    ChatRepo->>DB: INSERT INTO messages (...)
    SocketMW->>Alici: io.to("user:to").emit("message", payload)
    SocketMW->>Bus: EventBus.publish(EVENTS.NEW_MESSAGE, ...)
    Bus->>NotifObs: Observer tetiklenir (notifications tablosuna yazar + link ekler)
    NotifObs->>Alici: io.to("user:to").emit("notification", { ..., link: "/chat?user=..." })

    Note over Bus,Alici: Admin kullanıcıyı engellerse (PATCH /api/admin/users/:id/ban)
    Bus->>NotifObs: EventBus.publish(EVENTS.USER_BANNED, { userId, isActive: false })
    NotifObs->>Alici: io.to("user:id").emit("force-logout") + disconnectSockets(true)
    Note over Alici: socket.js → window.dispatchEvent('auth:logout') → AuthContext çıkış yaptırır (/login)
```

---

## 5. Ekip Sorumluluk Haritası

| Katman / Klasör | Sorumlu | Açıklama |
|---|---|---|
| `backend/src/modules/auth`, `exam-analysis`, `frontend/src/context/AuthContext.jsx`, `components/ProtectedRoute.jsx` | Kerem | JWT + DB doğrulama, AuthContext, route guard, Factory & Strategy kalıpları |
| `backend/src/modules/listings`, `requests`, `payment`, `database/` | Recep | Veritabanı şeması, Repository & State kalıpları, ilan/talep/ödeme |
| `backend/src/modules/study-plan`, `frontend/src/App.jsx`, `layouts/`, `components/`, `charts/`, `pages/Landing.jsx`, `Home.jsx` | Kenan | Site yerleşimi, rol bazlı menü, tanıtım & panel ekranları, çalışma planı |
| `backend/src/modules/chat`, `notifications`, `admin`, `shared/EventBus.js` | Emir Ali | JWT korumalı Socket.IO sohbet, Observer bildirimler, `force-logout`, yönetici & `public-stats` API |
| `frontend/src/api/socket.js`, `pages/chat`, `pages/admin`, `docs/` | Emir Ali | Sohbet & bildirim arayüzü, yönetici paneli ekranı, tüm dokümantasyon |
