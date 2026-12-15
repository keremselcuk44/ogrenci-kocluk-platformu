# 🧩 Tasarım Kalıpları ve UML Sınıf Diyagramları

**Sorumlu:** Emir Ali  
Proje kapsamında **5 temel yazılım tasarım kalıbı** (Factory, Strategy, State, Observer, Repository) somut iş problemlerini çözmek amacıyla uygulanmıştır.

---

## Genel Bakış

| # | Tasarım Kalıbı | Kategori | Dosya Konumu | Sorumlu | Çözdüğü Problem |
|---|---|---|---|---|---|
| 1 | **Observer** | Davranışsal | `backend/src/shared/EventBus.js` & `modules/notifications/notification.observers.js` | **Emir Ali** | Modüller arası sıkı bağımlılık olmadan otomatik ve anlık bildirim üretmek |
| 2 | **Factory Method** | Yaratımsal | `backend/src/modules/auth/UserFactory.js` | Kerem | Kullanıcı rolüne göre doğru nesne ve yetki setini merkezi olarak üretmek |
| 3 | **Strategy** | Davranışsal | `backend/src/modules/exam-analysis/NetCalculator.js` | Kerem | Sınav türüne (TYT/AYT/LGS) göre değişen net hesaplama algoritmalarını ayırmak |
| 4 | **State** | Davranışsal | `backend/src/modules/requests/RequestContext.js` | Recep | Koçluk talebi yaşam döngüsündeki izinli durum geçişlerini kontrol etmek |
| 5 | **Repository** | Mimari | `backend/src/shared/BaseRepository.js` & `*.repository.js` | Recep (+ ekip) | SQL sorgularını iş mantığından soyutlamak ve ortak CRUD işlemlerini tek yerde toplamak |

---

## 1. Observer Kalıbı (Emir Ali'nin Tasarım Kalıbı)

### Problem ve Çözüm
Koçluk platformunda bir deneme eklendiğinde, talep onaylandığında, ödeme tamamlandığında veya yeni bir mesaj gönderildiğinde ilgili kullanıcıya anlık bildirim gitmesi gerekir. Eğer `requests`, `exams`, `payment` ve `chat` modülleri doğrudan bildirim ve Socket.IO kodlarını çağırırsa modüller birbirine sıkı sıkıya bağlanır (high coupling).

**Çözüm:** `EventBus` (Subject / Publisher) merkezi bir olay veri yolu görevi görür. Diğer modüller yalnızca `EventBus.publish(EVENTS.XYZ, veri)` çağrısı yapar. `notification.observers.js` içindeki gözlemciler (Observers) bu olaylara abone olur (`subscribe`), bildirimi `notifications` tablosuna kaydeder ve `Socket.IO` üzerinden ilgili kullanıcının odasına (`user:<id>`) iletir. Ayrıca bir gözlemcinin hata fırlatması diğer gözlemcileri veya yayınlayıcı modülü etkilemez.

### UML Sınıf Diyagramı

```mermaid
classDiagram
    class EventBus {
        -EventEmitter emitter
        +subscribe(event, handler) Function
        +once(event, handler) void
        +unsubscribe(event, handler) void
        +publish(event, payload) number
        +listenerCount(event) number
        +clear(event) void
    }

    class EVENTS {
        <<enumeration>>
        +REQUEST_CREATED
        +REQUEST_STATUS_CHANGED
        +EXAM_ADDED
        +PAYMENT_COMPLETED
        +NEW_MESSAGE
        +USER_BANNED
        +TASK_COMPLETED
    }

    class NotificationObservers {
        -SocketIOServer io
        -NotificationRepository repo
        +register(io) Function
        +resolveNotificationLink(type, meta) string
        -saveAndEmit(payload) Promise
        -emitForceLogout(userId) void
    }

    class NotificationRepository {
        +createNotification(data) Promise
        +findByUser(userId, opts) Promise
        +countUnread(userId) Promise
        +markAsRead(id, userId) Promise
        +markAllAsRead(userId) Promise
    }

    class PublisherModules {
        <<publishers>>
        +chat.socket.js
        +requests / RequestContext.js
        +exam-analysis / exam.routes.js
        +payment / payment.routes.js
        +admin / admin.routes.js
    }

    PublisherModules ..> EventBus : publish(event, payload)
    EventBus ..> EVENTS : kullanır
    NotificationObservers --> EventBus : subscribe(event, handler)
    NotificationObservers --> NotificationRepository : veritabanına kaydeder
```

---

## 2. Factory Kalıbı (Kerem)

### Problem ve Çözüm
Sistemde `student`, `coach` ve `admin` olmak üzere farklı yetkileri olan kullanıcı rolleri vardır. `UserFactory.create(role, data)` metodu, rol adına göre uygun alt sınıfı (`Student`, `Coach`, `Admin`) üretir. Yeni bir rol eklendiğinde mevcut iş mantığına dokunmadan yeni bir sınıf eklemek yeterlidir (Open/Closed Principle).

### UML Sınıf Diyagramı

```mermaid
classDiagram
    class User {
        <<abstract>>
        +int id
        +string name
        +string email
        +role() string
        +permissions() string[]
        +toJSON() Object
    }

    class Student {
        +role() "student"
        +permissions() ["exam:create", "request:create", "plan:view"]
    }

    class Coach {
        +role() "coach"
        +permissions() ["listing:create", "request:respond", "plan:edit"]
    }

    class Admin {
        +role() "admin"
        +permissions() ["*"]
    }

    class UserFactory {
        +create(role, data)$ User
    }

    User <|-- Student
    User <|-- Coach
    User <|-- Admin
    UserFactory ..> User : üretir
```

---

## 3. Strategy Kalıbı (Kerem)

### Problem ve Çözüm
Farklı sınav türlerinin net hesaplama formülleri farklıdır (TYT ve AYT'de 4 yanlış 1 doğruyu, LGS'de 3 yanlış 1 doğruyu götürür). `NetCalculator` bağlam sınıfı, çalışma zamanında seçilen stratejiye (`TytStrategy`, `AytStrategy`, `LgsStrategy`) hesaplamayı devreder; böylece `if/else` blokları ortadan kalkar.

### UML Sınıf Diyagramı

```mermaid
classDiagram
    class NetStrategy {
        <<interface>>
        +calculate(correct, wrong) number
    }

    class TytStrategy {
        +calculate(d, y) number
    }

    class AytStrategy {
        +calculate(d, y) number
    }

    class LgsStrategy {
        +calculate(d, y) number
    }

    class NetCalculator {
        -NetStrategy strategy
        +constructor(type)
        +setStrategy(type) void
        +calculate(correct, wrong) number
    }

    NetStrategy <|.. TytStrategy
    NetStrategy <|.. AytStrategy
    NetStrategy <|.. LgsStrategy
    NetCalculator o--> NetStrategy : delege eder
```

---

## 4. State Kalıbı (Recep)

### Problem ve Çözüm
Bir koçluk talebi `PENDING → APPROVED → PAID → COMPLETED` (veya `PENDING/APPROVED → CANCELLED`) yaşam döngüsünü izler. Geçersiz geçişler (örneğin `PENDING` durumundaki bir talebin doğrudan tamamlanması) engellenmelidir. Her durum sınıfı yalnızca kendi izin verdiği geçişleri uygular.

### UML Sınıf Diyagramı ve Durum Diyagramı

```mermaid
classDiagram
    class RequestContext {
        -State state
        +status() string
        +setState(status) void
        +approve() void
        +pay() void
        +complete() void
        +cancel() void
    }

    class State {
        <<abstract>>
        #RequestContext ctx
        +approve() void
        +pay() void
        +complete() void
        +cancel() void
    }

    class PendingState {
        +name() "PENDING"
        +approve() void
        +cancel() void
    }
    class ApprovedState {
        +name() "APPROVED"
        +pay() void
        +cancel() void
    }
    class PaidState {
        +name() "PAID"
        +complete() void
    }
    class CompletedState {
        +name() "COMPLETED"
    }
    class CancelledState {
        +name() "CANCELLED"
    }

    RequestContext o--> State
    State <|-- PendingState
    State <|-- ApprovedState
    State <|-- PaidState
    State <|-- CompletedState
    State <|-- CancelledState
```

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> APPROVED : approve()
    PENDING --> CANCELLED : cancel()
    APPROVED --> PAID : pay()
    APPROVED --> CANCELLED : cancel()
    PAID --> COMPLETED : complete()
    COMPLETED --> [*]
    CANCELLED --> [*]
```

---

## 5. Repository Kalıbı (Recep ve Ekip)

### Problem ve Çözüm
Route ve servis katmanlarının doğrudan ham SQL sorgularına bağımlı olması bakımı zorlaştırır. `BaseRepository`, tüm tablolar için standart CRUD (`findAll`, `findById`, `create`, `update`, `delete`) işlemlerini sağlar; modüllere özel repository sınıfları (`ListingRepository`, `ChatRepository`, `NotificationRepository`) bu sınıftan kalıtım alarak kendi alan sorgularını ekler.

### UML Sınıf Diyagramı

```mermaid
classDiagram
    class BaseRepository {
        #string table
        +constructor(tableName)
        +findAll() Promise
        +findById(id) Promise
        +create(data) Promise
        +update(id, data) Promise
        +delete(id) Promise
    }

    class ListingRepository {
        +constructor()
    }

    class ChatRepository {
        +saveMessage(data) Promise
        +getConversation(userId, otherUserId, opts) Promise
        +markConversationAsRead(receiverId, senderId) Promise
        +canChatWith(user, otherUserId) Promise
        +getContactsForUser(user) Promise
    }

    class NotificationRepository {
        +createNotification(data) Promise
        +findByUser(userId, opts) Promise
        +countUnread(userId) Promise
        +markAsRead(id, userId) Promise
        +markAllAsRead(userId) Promise
    }

    BaseRepository <|-- ListingRepository
    BaseRepository <|-- ChatRepository
    BaseRepository <|-- NotificationRepository
```
