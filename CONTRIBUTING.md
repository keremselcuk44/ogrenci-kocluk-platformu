# 🤝 Ekip Çalışma Kuralları

## Günlük döngü
```bash
git checkout dev
git pull origin dev
git checkout feature/<isim>-<modul>      # ilk kez: git checkout -b feature/<isim>-<modul>
git merge dev                            # dev'deki yenilikleri kendi dalına al
# ... kodla ...
git add .
git commit -m "feat(modul): ne yaptım"
git push origin feature/<isim>-<modul>
```
Sonra GitHub'da **Pull Request** aç: `feature/...` → `dev`.

## Commit formatı
`tür(modül): kısa açıklama`

| Tür | Anlamı |
|---|---|
| feat | yeni özellik |
| fix | hata düzeltme |
| docs | doküman |
| style | görünüm/biçim |
| refactor | kodu düzenleme |
| chore | ayar, paket |

Örnek: `feat(listings): ilan ekleme API'si eklendi`

## Kurallar
1. `main` ve `dev`'e doğrudan push **yasak**.
2. Herkes **kendi klasöründe** çalışır (README'deki tablo).
3. Ortak dosyalar (`docker-compose.yml`, `server.js`, `App.jsx`, `01_schema.sql`, `package.json`) değişecekse önce gruba yaz.
4. Her PR'ı **en az 1 kişi** onaylar.
5. PR 2–3 günden uzun açık kalmaz.
6. `.env` dosyası asla commit edilmez.
