# 📖 Kullanıcı Kılavuzu ve Rol-Sayfa Erişim Tablosu

**Sorumlu:** Emir Ali  
Bu belge platformdaki her rolün hangi sayfalara erişebileceğini ve temel akışların nasıl kullanılacağını açıklar.

---

## 1. "Kim Nereye Girebilir?" — Rol-Sayfa Erişim Tablosu

| Sayfa / Yol | Ziyaretçi | Öğrenci (`student`) | Koç (`coach`) | Yönetici (`admin`) | Düzen / Koruma |
|---|:---:|:---:|:---:|:---:|---|
| `/` (Tanıtım Ana Sayfası) | ✅ | ✅ | ✅ | ✅ | `PublicLayout` |
| `/listings` (Koç İlanları) | ✅ | ✅ | ✅ | ✅ | `AdaptiveLayout` (ziyaretçi: üst menü, girişli: yan menü) |
| `/login` (Giriş Yap) | ✅ | ↪️ `/panel` | ↪️ `/panel` | ↪️ `/admin` | `GuestRoute` |
| `/register` (Kayıt Ol) | ✅ | ↪️ `/panel` | ↪️ `/panel` | ↪️ `/admin` | `GuestRoute` |
| `/panel` (Ana Panel) | 🔒 `/login` | ✅ | ✅ | 🚫 `403` | `ProtectedRoute(['student','coach'])` |
| `/exams` (Denemeler) | 🔒 `/login` | ✅ (ekle/sil/gör) | ✅ (aktif öğrencilerini gör) | 🚫 `403` | `ProtectedRoute(['student','coach'])` |
| `/plan` (Çalışma Planı) | 🔒 `/login` | ✅ | ✅ | 🚫 `403` | `ProtectedRoute(['student','coach'])` |
| `/requests` (Talepler) | 🔒 `/login` | ✅ (Taleplerim) | ✅ (Gelen Talepler) | 🚫 `403` | `ProtectedRoute(['student','coach'])` |
| `/payment/:requestId` (Demo Ödeme) | 🔒 `/login` | ✅ | 🚫 `403` | 🚫 `403` | `ProtectedRoute(['student'])` |
| `/chat` ve `/chat?user=:id` (Mesajlar) | 🔒 `/login` | ✅ (aktif koçları) | ✅ (aktif öğrencileri) | ✅ (herkes) | `ProtectedRoute` + API `403` eşleşme kontrolü |
| `/profile` (Profilim) | 🔒 `/login` | ✅ | ✅ | ✅ | `ProtectedRoute` |
| `/admin` (Yönetim Paneli) | 🔒 `/login` | 🚫 `403` | 🚫 `403` | ✅ | `ProtectedRoute(['admin'])` |
| Bilinmeyen adres (`/olmayan`) | `404` | `404` | `404` | `404` | `NotFound.jsx` |

> **Gösterim:** ✅ Erişebilir · 🔒 Giriş ekranına yönlendirir (giriş sonrası geri döner) · 🚫 403 Yetkisiz Erişim sayfası · ↪️ Kendi ana paneline yönlendirir.

---

## 2. Test Hesapları (`02_seed.sql`)

Tüm varsayılan test hesaplarının şifresi: **`123456`**

| Rol | E-posta | Giriş Sonrası Açılan Sayfa |
|---|---|---|
| Yönetici | `admin@koc.com` | `/admin` |
| Koç | `ayse@koc.com` (ayrıca `can@`, `elif@`, `burak@`, `selin@koc.com`) | `/panel` |
| Öğrenci | `mehmet@koc.com` (ayrıca `zeynep@`, `ali@`, `fatma@`...) | `/panel` |

---

## 3. Rol Bazlı Kullanım Kılavuzu

### 3.1. Ziyaretçi
1. `http://localhost:3000` adresinde tanıtım sayfasını, platform özelliklerini ve öne çıkan koç ilanlarını inceler.
2. `/listings` sayfasında ilanları arayabilir ve fiyat/branş detaylarını görebilir.
3. `/register` sayfasından **Öğrenci** veya **Koç** rolüyle kayıt olur ve otomatik olarak kendi paneline yönlendirilir.

### 3.2. Öğrenci
1. **Koç Bul ve Talep Gönder:** `/listings` üzerinden uygun koç ilanını seçip koçluk talebi gönderir.
2. **Bildirim ve Ödeme:** Koç talebi onayladığında sağ altta anlık bildirim (Toast) görünür ve yan menüdeki **🔔 Bildirimler** rozeti artar. Bildirime tıklandığında `/requests` açılır; buradan demo ödeme (`/payment/:requestId`) tamamlanır.
3. **Deneme & Plan Takibi:** `/exams` ekranından TYT/AYT/LGS denemeleri ekler (net otomatik hesaplanır ve grafik güncellenir), `/plan` ekranından koçun atadığı görevleri tamamlar.
4. **Anlık Sohbet:** `/chat` ekranında yalnızca aktif koçlarıyla anlık mesajlaşır (`/chat?user=<koçId>` ile doğrudan sohbet açılabilir).
5. **Profil & Çıkış:** `/profile` sayfasından adını ve şifresini güncelleyebilir, yan menüden veya üst kullanıcı menüsünden güvenli çıkış yapabilir.

### 3.3. Koç
1. **İlan Yönetimi:** `/listings` sayfasından yeni koçluk ilanı oluşturur, düzenler veya pasife alır.
2. **Talep Onayı:** `/requests` ekranında gelen öğrenci taleplerini onaylar, iptal eder veya tamamlar.
3. **Öğrenci Takibi:** `/panel` ve `/exams` ekranlarında yalnızca aktif öğrencilerinin deneme netlerini izler; `/plan` üzerinden öğrencilerine haftalık görev atar.
4. **Anlık Bildirim ve Mesajlaşma:** Öğrenci yeni talep açtığında, ödeme yaptığında, deneme eklediğinde veya görev tamamladığında anlık bildirim alır; `/chat` üzerinden aktif öğrencileriyle yazışır.

### 3.4. Yönetici (`admin@koc.com`)
1. **İstatistikler:** `/admin` ekranında toplam kullanıcı, son 7 günde yeni kayıt, aktif ilan, aktif talep ve toplam ödeme tutarı kartlarını izler.
2. **Kullanıcı Yönetimi:** Arama, rol ve durum (`Aktif` / `Engelli`) filtreleriyle kullanıcıları listeler, "Daha Fazla Yükle" ile sayfalama yapar, yeni koç hesabı oluşturabilir veya rol değiştirebilir.
3. **Anlık Engelleme (`force-logout`):** Bir kullanıcıyı onay penceresinden engellediğinde kullanıcının açık tarayıcı oturumu anında sonlanır, giriş ekranına düşer ve tekrar giriş yapamaz.
4. **İlan Denetimi:** "İlan Denetimi" sekmesinden tüm ilanları inceler ve uygunsuz ilanları onay penceresiyle kalıcı olarak kaldırır.

---

## 4. Ekran Görüntüsü Yerleşim Planı (Docker Çalıştırıldığında Eklenecek)

Ekran görüntüleri `docs/rapor/screenshots/` klasörüne aşağıdaki adlarla eklenecektir:
- `01-landing-ve-ilanlar.png` — Ziyaretçi tanıtım sayfası ve öne çıkan ilanlar
- `02-giris-ve-kayit.png` — İki sütunlu giriş/kayıt ekranı
- `03-ogrenci-paneli-ve-denemeler.png` — Öğrenci paneli, Recharts grafiği ve çalışma planı
- `04-talep-ve-odeme.png` — Koç talep onayı, demo ödeme ve anlık bildirim Toast'ı
- `05-sohbet-iki-pencere.png` — Öğrenci ve koç arasında iki tarayıcı penceresinde JWT korumalı anlık sohbet
- `06-yonetici-paneli.png` — Yönetici istatistik kartları, filtreli kullanıcı tablosu ve onay modalı
- `07-mobil-menu-ve-profil.png` — Dar ekranda çekmece menü ve Profilim sayfası
