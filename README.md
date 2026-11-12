# Ders Planlayıcı & Pomodoro Sayaç

Ders çalışmayı takip etmek için kronometre, Pomodoro ve günlük planlayıcı içeren bir mobil uygulama.
Expo (SDK 58) ve React Native ile iOS, Android ve web için geliştirildi. Tüm veriler cihazda saklanır.

## Özellikler

- **Sayaç:** Kronometre ve Pomodoro modları. Pomodoro'da odak, mola ve her 4 seansta bir uzun mola var.
  Süreler ayarlanabilir; faz bitince uygulama kapalı olsa da bildirim gelir.
- **Günlük hedef:** Bugünkü odak süresi hedefe göre canlı ilerler; geçmiş günler kendi hedefiyle değerlendirilir.
- **Plan:** Günün ders/konu listesi. Bitmeyen görevler ertesi güne taşınır, basılı tutarak düzenlenir.
- **Geçmiş:** Seanslar gün gün listelenir, istenen seans silinebilir.
- **İstatistik:** 7/30 günlük grafik, ortalama, en iyi gün, hedef tutturma, gün içi dağılım, seriler.
- **Bildirimler:** Her gün seçilen saatte farklı bir motive edici cümle.
- **Ayarlar:** Tema (sistem/açık/koyu), titreşim, ekranı açık tutma, veri sıfırlama.

## Geliştirme

```bash
npm install
npx expo start          # Metro'yu başlatır
npx expo start -c       # Önbelleği temizleyerek başlatır (paket ekledikten sonra)
npm run lint
npx tsc --noEmit
```

Native paketler (bildirim, titreşim, SVG vb.) eklendiğinde yeni bir development build gerekir:

```bash
eas build --profile development --platform android
eas build --profile development --platform ios
```

## Proje yapısı

```
src/
  app/            Ekranlar (expo-router): index, plan, history, stats, settings
  components/     Arayüz bileşenleri (timer/, plan/, stats/, ui/)
  store/          Durum yönetimi: timer-store, tasks-store, settings-store
  lib/            Yardımcılar: zaman, istatistik, bildirim, depolama, haptik
  constants/      Tema renkleri, boşluklar, gölgeler
```

Zamanlayıcı, süreyi `Date.now()` farkıyla hesaplar; bu sayede uygulama arka plana alınsa
veya kapatılsa da süre kaymaz. Veriler AsyncStorage'da `odak:*` anahtarlarıyla tutulur.
