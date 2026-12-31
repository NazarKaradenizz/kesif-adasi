# Keşif Adası

**Çocukların İlgi ve Becerilerini Keşfetmelerini Destekleyen Yapay Zekâ Destekli Kişiselleştirilmiş Meslek ve Kariyer Keşif Sistemi**

Karadeniz Teknik Üniversitesi, Yazılım Mühendisliği bitirme projesi, TÜBİTAK 2209-A

## Güz dönemi tasarım teslimi

- **Tasarım raporu:** [docs/tasarim-raporu.md](docs/tasarim-raporu.md) (gereksinimler, kullanım durumları, mimari, yapay zekâ bileşenleri, ER/sınıf/sıralama diyagramları, API, arayüz, test planı, bahar takvimi, riskler)
- **Tıklanabilir arayüz taslağı:** GitHub Pages açıldığında `https://<kullanıcı-adı>.github.io/kesif-adasi/prototip/` adresinden açılır. Kaynak kodu [prototype/](prototype/) klasöründedir.

Taslağı kendi bilgisayarında çalıştırmak için:

```powershell
cd prototype
npm install
npm run dev
```

Taslakta değişiklik yaptıktan sonra `npm run build` komutu yayın dosyalarını `docs/prototip/` klasörüne yeniden yazar.

## Durum

| İş paketi | Kapsam | Durum |
|---|---|---|
| İP1 | Meslek ve etkinlik veri tabanı | 🟡 25 meslek için O*NET eşleştirmesi ve profil oluşturma betiği hazır; etkinlikler yazılacak |
| İP2 | Türkçe çocuk dili sadeleştirme veri seti | ⚪ Başlanmadı |
| İP3 | Model A (ilgi profili) ve öneri motoru | 🟢 Kod ve testler hazır; gerçek veriyle eğitilecek |
| İP4 | Model B (çocuk diline sadeleştirme) ve kariyer rehberi | ⚪ Başlanmadı |
| İP5 | Web platformu | 🟡 API ve arayüz iskeleti hazır |
| İP6 | Simüle profillerle sistem değerlendirmesi | ⚪ Başlanmadı |

## Klasör yapısı

```
kesif-adasi/
├── ml/
│   ├── riasec/           Model A: veri temizleme, özellikler, eğitim ve değerlendirme
│   └── occupations/      O*NET'ten meslek RIASEC profillerini oluşturma
├── backend/app/          FastAPI: /api/health, /api/profile, /api/recommend
├── frontend/             React + Vite + TypeScript arayüz (API test ekranı)
├── prototype/            Tıklanabilir arayüz taslağı (kaynak)
├── docs/
│   ├── tasarim-raporu.md Tasarım raporu
│   ├── img/              Rapordaki ekran görüntüleri
│   └── prototip/         Taslağın derlenmiş hali (GitHub Pages)
├── data/
│   ├── occupations_tr.csv  25 meslek ↔ O*NET-SOC kodu
│   └── raw/              İndirilen ham veriler (depoya konmaz)
├── tests/                pytest testleri
├── models/               Eğitilen modeller (otomatik oluşur)
└── reports/              Model raporları (otomatik oluşur)
```

## Kurulum (Windows)

1. **Python 3.12** kurun: <https://www.python.org/downloads/> (kurulumda *Add python.exe to PATH* kutusunu işaretleyin).
2. **Node.js LTS** kurun: <https://nodejs.org/>.
3. Proje klasöründe bir PowerShell penceresi açın ve şunları çalıştırın:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

> PowerShell "betik çalıştırma devre dışı" hatası verirse bir kez şunu çalıştırın:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

4. Arayüz bağımlılıkları:

```powershell
cd frontend
npm install
cd ..
```

## Veriyi indirme

1. **Açık RIASEC veri seti:** <https://openpsychometrics.org/_rawdata/> sayfasından `RIASEC_data12Dec2018.zip` dosyasını indirin ve `data/raw/` içine çıkarın. Sonuçta `data/raw/RIASEC_data12Dec2018/data.csv` dosyası olmalıdır.
2. **O*NET veritabanı:** <https://www.onetcenter.org/database.html> sayfasından veritabanının **Text** sürümünü indirin. Zip içindeki `Interests.txt` dosyasını `data/raw/onet/` klasörüne kopyalayın.

## Çalıştırma

Tüm komutlar proje klasöründe, sanal ortam etkinken çalıştırılır.

```powershell
# 1) Meslek profillerini oluştur (data/occupations.json)
python -m ml.occupations.build

# 2) Model A'yı eğit (models/model_a.joblib + reports/model_a_report.md)
python -m ml.riasec.train --cv-sample 30000

# 3) API'yi başlat → http://127.0.0.1:8000/docs
uvicorn backend.app.main:app --reload
```

Yeni bir PowerShell penceresinde arayüzü başlatın:

```powershell
cd frontend
npm run dev
```

Tarayıcıda <http://localhost:5173> adresini açın.

### Notlar

- `--cv-sample 30000`, ızgara aramasını 30.000 kayıtlık alt örneklemle yapar; en iyi parametrelerle son model tüm eğitim kümesinde eğitilir. Bilgisayarınız güçlüyse bu seçeneği kaldırabilirsiniz.
- `ml.occupations.build` O*NET'te bulamadığı kodları ve her RIASEC boyutundaki meslek sayısını yazdırır. Bir kod bulunamazsa `data/occupations_tr.csv` dosyasında düzeltin.
- Kodu gerçek veri olmadan denemek için: `python -m ml.riasec.train --synthetic 3000`. **Sentetik verinin sonuçları raporda kullanılamaz.**

## Testler

```powershell
python -m pytest -q
```

## Model A özeti

Yöntem, araştırma önerisinin 2.4. bölümüyle birebir uyumludur. Tüm eşikler `ml/riasec/config.py` dosyasındadır.

- **Temizleme:** (i) yanıtsız madde, (ii) tüm maddelere aynı yanıt, (iii) aynı yanıtın art arda en az 20 kez tekrarı, (iv) 96 saniyeden kısa tamamlama süresi, (v) 10-90 yaş aralığı dışı, (vi) yinelenen kayıtlar çıkarılır ve her adımda çıkan kayıt sayısı raporlanır.
- **Hedef değişken:** 48 maddeden hesaplanan altı boyut puanı (0-1).
- **Girdi:** Eğitim kümesinde düzeltilmiş madde-toplam korelasyonuna göre boyut başına seçilen 3 madde (18 madde).
- **Bölme:** Baskın tipe göre katmanlı %70 / %15 / %15.
- **Ağırlıklar:** Yaş ağırlığı (18 yaş altı ×3, 18-25 yaş ×2, 26 yaş ve üzeri ×1); dengesizlik oranı 3'ü aşarsa sınıf ağırlığı.
- **Model:** Çok çıktılı Random Forest; 5 katlı çapraz doğrulamayla ızgara araması.
- **Karşılaştırma:** Kural tabanlı puanlama (McNemar testi) ve doğrusal regresyon.
- **Rapor:** Doğruluk (ilk 1 ve ilk 2 tahmin), dengeli doğruluk, Pearson r, ortalama mutlak hata, yaş gruplarına göre sonuçlar ve hedeflere göre durum.

## Kaynak veriler ve lisanslar

- Open-Source Psychometrics Project (2018). *Answers to the Holland Code (RIASEC) Test.*
- National Center for O*NET Development. *O*NET Database* (CC BY 4.0).
