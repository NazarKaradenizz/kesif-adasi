# Keşif Adası: tıklanabilir arayüz taslağı

Son ürünün ekran akışını ve görünümünü göstermek için hazırlanmış, arka uca bağlı olmayan bir taslaktır. Meslekler ve sonuçlar örnek veridir. Tasarım kararları için [tasarım raporunun 10. bölümüne](../docs/tasarim-raporu.md#10-arayüz-tasarımı) bakın.

| Dosya | İçerik |
|---|---|
| `src/data.ts` | Bölgeler, etkinlikler, örnek meslek kartları |
| `src/engine.ts` | Profil hesabı (basitleştirilmiş), öneri (kosinüs + MMR, λ = 0,7), rehber cevapları |
| `src/App.tsx` | Ekranlar: karşılama, harita, etkinlik, öneriler, kütüphane, meslek kartı ve rehber, pasaport |
| `src/icons.tsx` | Ada haritası, mühür ve simge çizimleri |

```powershell
npm install
npm run dev     # http://localhost:5173
npm run build   # ../docs/prototip klasörüne yazar
```
