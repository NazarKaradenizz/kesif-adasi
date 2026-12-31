# Keşif Adası: Tasarım Raporu

**Proje:** Çocukların İlgi ve Becerilerini Keşfetmelerini Destekleyen Yapay Zekâ Destekli Kişiselleştirilmiş Meslek ve Kariyer Keşif Sistemi
**Hazırlayan:** Nazar Karadeniz, Karadeniz Teknik Üniversitesi Yazılım Mühendisliği, Bitirme Projesi
**Sürüm:** 1.0 (Güz dönemi tasarım teslimi, Aralık 2026)

**Tıklanabilir arayüz taslağı:** [`docs/prototip/`](prototip/) (GitHub Pages açıldığında `https://<kullanıcı-adı>.github.io/kesif-adasi/prototip/` adresinden açılır)

---

## İçindekiler

1. [Giriş ve kapsam](#1-giriş-ve-kapsam)
2. [Kullanıcılar ve kullanım senaryosu](#2-kullanıcılar-ve-kullanım-senaryosu)
3. [Gereksinimler](#3-gereksinimler)
4. [Kullanım durumları](#4-kullanım-durumları)
5. [Sistem mimarisi](#5-sistem-mimarisi)
6. [Yapay zekâ bileşenleri](#6-yapay-zekâ-bileşenleri)
7. [Veri tasarımı](#7-veri-tasarımı)
8. [Yazılım tasarımı: sınıf ve sıralama diyagramları](#8-yazılım-tasarımı-sınıf-ve-sıralama-diyagramları)
9. [API tasarımı](#9-api-tasarımı)
10. [Arayüz tasarımı](#10-arayüz-tasarımı)
11. [Gizlilik ve güvenlik](#11-gizlilik-ve-güvenlik)
12. [Test planı](#12-test-planı)
13. [Bahar dönemi iş planı](#13-bahar-dönemi-iş-planı)
14. [Riskler](#14-riskler)
15. [Mevcut durum](#15-mevcut-durum)
16. [Kaynaklar](#16-kaynaklar)

---

## 1. Giriş ve kapsam

### 1.1 Amaç

Keşif Adası, 9–12 yaş grubundaki çocukların ilgi ve becerilerini etkinlikler aracılığıyla keşfetmelerini destekleyen, meslek önerilerinin gerekçesini açıklayan ve sonuçları çocuk diline çeviren, web tabanlı bir meslek keşif sistemidir. Sistem bir test gibi değil, bir oyun haritası gibi kurgulanmıştır: çocuk adadaki altı bölgeyi gezer, her bölgede kısa bir etkinlik yapar ve bir mühür kazanır. Etkinliklerdeki tercihler ve görev performansı Holland'ın RIASEC kuramına (Holland, 1997) dayalı bir ilgi profiline dönüştürülür; profil, meslek önerilerinin ve gelişim raporunun temelini oluşturur.

### 1.2 Bu dönemin kapsamı

Danışman kararı doğrultusunda güz döneminde **tasarım** tamamlanmış, geliştirme bahar dönemine bırakılmıştır. Bu dönemin çıktıları:

| Çıktı | Konum | Durum |
|---|---|---|
| Tasarım raporu (bu belge) | `docs/tasarim-raporu.md` | Tamamlandı |
| Tıklanabilir arayüz taslağı | `prototype/` (kaynak), `docs/prototip/` (yayın) | Tamamlandı |
| Proje iskeleti, Model A veri hattı ve eğitim kodu | `ml/riasec/` | Kodlandı, sentetik veriyle test edildi |
| Öneri motoru ve API iskeleti | `backend/app/` | Kodlandı, birim testleri geçiyor |
| Meslek–O*NET eşleme tablosu | `data/occupations_tr.csv` | 25 meslekten 24'ü eşlendi |

### 1.3 Tasarım kararlarının özeti

- **Sistem tamamen yerelde çalışır.** Model A bir `joblib` dosyası, Model B Ollama üzerinde çalışan nicemlenmiş küçük bir dil modelidir; dış bir yapay zekâ API'si (ör. ticari bir LLM servisi) kullanılmaz. Böylece çocuk verisi bilgisayardan çıkmaz ve sistem internet bağlantısı olmadan çalışabilir.
- **Kişisel veri toplanmaz.** Çocuk yalnızca takma ad ve renk seçer; ad, e-posta, okul ya da cinsiyet bilgisi istenmez.
- **Öneriler kesin hüküm değil, keşif davetidir.** Öneri listesi ilgililik ile çeşitliliği dengeleyen MMR yöntemiyle oluşturulur ve her önerinin yanında, hangi etkinliklerden çıkarıldığını söyleyen bir gerekçe cümlesi bulunur.
- **Dil modeli yalnızca doğrulanmış içerikten konuşur.** Kariyer rehberi, meslek kütüphanesinden getirilen parçalara dayanarak cevap verir (RAG); kaynakta olmayan sorularda tahmin yürütmez.

---

## 2. Kullanıcılar ve kullanım senaryosu

| Kullanıcı | Rolü | Sistemle etkileşimi |
|---|---|---|
| Çocuk (9–12 yaş) | Birincil kullanıcı | Etkinlikleri yapar, önerileri ve meslek kartlarını inceler, rehbere soru sorar |
| Aile | İkincil kullanıcı | Çocuğun keşif pasaportunu onunla birlikte inceler |
| Geliştirici | Sistem yöneticisi | Meslek ve etkinlik içeriğini günceller, modelleri eğitir ve yükler |

**Örnek senaryo.** Deniz (10 yaş) sistemi açar, takma adını yazar ve haritaya geçer. Önce Atölye Koyu'na gider; "Okul bahçesindeki bank kırılmış, ne yapmak isterdin?" sorusunda "Bankın neden kırıldığını incelemek" seçeneğini seçer ve ilk mührünü kazanır. Gözlem Ormanı'nda yaprakları şekillerine göre gruplar; sistem doğruluğunu ve süresini kaydeder. Üç bölgeyi gezdikten sonra "Önerilerim" ekranı açılır. Listede arkeolog vardır ve yanında "Atölye Koyu ve Renk Tepesi'ndeki seçimlerinde merak edip araştırmayı sevdiğin görüldü" yazar. Deniz arkeolog kartını açar, rehbere "Bir günü nasıl geçer?" diye sorar. Akşam pasaportunu ailesine gösterir.

---

## 3. Gereksinimler

### 3.1 İşlevsel gereksinimler

| Kod | Gereksinim | Öncelik | Taslakta |
|---|---|---|---|
| İG-01 | Çocuk takma ad ve renk seçerek kayıt olmadan başlayabilmeli | Zorunlu | Var |
| İG-02 | Altı RIASEC boyutuna karşılık gelen altı bölgeden oluşan bir harita gösterilmeli; bölgeler serbest sırayla gezilebilmeli | Zorunlu | Var |
| İG-03 | Üç tür etkinlik desteklenmeli: günlük yaşam senaryosu (altı seçenek), görsel seçim, performans görevi (gruplama, sıralama) | Zorunlu | Var |
| İG-04 | Performans görevlerinde doğruluk, süre ve deneme sayısı kaydedilmeli | Zorunlu | Var |
| İG-05 | Tamamlanan her bölge için pasaporta mühür eklenmeli | Zorunlu | Var |
| İG-06 | Etkinlik verisinden altı boyutlu ilgi profili tahmin edilmeli (Model A) | Zorunlu | Basitleştirilmiş |
| İG-07 | En az üç bölge tamamlandığında, gerekçeli beş meslek önerisi gösterilmeli | Zorunlu | Var |
| İG-08 | İlk beş öneri en az üç farklı baskın RIASEC tipini kapsamalı | Zorunlu | Var (MMR) |
| İG-09 | Öneri gerekçeleri ve meslek metinleri çocuk diline çevrilmeli (Model B) | Zorunlu | Hazır metin |
| İG-10 | Meslek kütüphanesi bölgeye göre süzülebilmeli; her meslek kartında "ne iş yapar, bir günü, becerileri, tanımak için deneyebileceklerin" başlıkları olmalı | Zorunlu | Var |
| İG-11 | Kariyer rehberi, meslekle ilgili sorulara yalnızca kütüphane içeriğine dayanarak cevap vermeli; bilmediği soruda çocuğu ailesine ya da öğretmenine yönlendirmeli | Zorunlu | Kural tabanlı |
| İG-12 | Keşif pasaportu; mühürleri, ilgi dağılımını, görev performansını ve önerileri göstermeli | Zorunlu | Var |
| İG-13 | Çocuk ilerlemesini silip baştan başlayabilmeli | İstenen | Var |
| İG-14 | Geliştirici, meslek ve etkinlik içeriğini kod değiştirmeden (CSV/JSON) güncelleyebilmeli | İstenen | Kısmen |

### 3.2 İşlevsel olmayan gereksinimler

| Kod | Gereksinim | Ölçüt |
|---|---|---|
| İOG-01 Başarım | Öneri ve rehber cevabı grafik işlemci olmayan standart bir bilgisayarda hızlı dönmeli | Yanıt süresi %95'lik dilimde < 5 sn |
| İOG-02 Çevrimdışı çalışma | Kurulumdan sonra internet bağlantısı gerekmemeli | Ağ kapalıyken uçtan uca senaryo çalışır |
| İOG-03 Gizlilik | Kişiyi tanımlayan veri toplanmamalı, veri cihaz dışına çıkmamalı | Veri tabanında ad, e-posta, cinsiyet alanı yok |
| İOG-04 Erişilebilirlik | Klavyeyle kullanılabilmeli, odak görünür olmalı, hareket azaltma tercihine uyulmalı | WCAG 2.1 AA temel ölçütleri |
| İOG-05 Kullanılabilirlik | Dokunmatik ekranda rahat kullanılmalı | Dokunma hedefleri ≥ 44 px, 390 px genişlikte bozulmayan düzen |
| İOG-06 Okunabilirlik | Çocuğa gösterilen metinler kolay okunmalı | Ateşman puanı ≥ 70 ("kolay") |
| İOG-07 Doğruluk | Rehber kaynakta olmayan bilgi üretmemeli | Kaynakta bulunmayan bilgi oranı ≤ %2 |
| İOG-08 Sürdürülebilirlik | Bileşenler birbirinden bağımsız test edilebilmeli | Her serviste birim testi; `pytest` ile tek komut |
| İOG-09 Taşınabilirlik | Windows 10/11 üzerinde kurulabilmeli | README'deki adımlarla kurulum |

---

## 4. Kullanım durumları

```mermaid
flowchart LR
    C(["Çocuk"])
    A(["Aile"])
    G(["Geliştirici"])

    subgraph S["Keşif Adası"]
        UC1["KD-1 Adaya başla<br/>(takma ad, renk)"]
        UC2["KD-2 Bölge seç ve<br/>etkinlik yap"]
        UC3["KD-3 Önerileri gör"]
        UC4["KD-4 Meslek kartını incele"]
        UC5["KD-5 Kariyer rehberine sor"]
        UC6["KD-6 Pasaportu görüntüle"]
        UC7["KD-7 Baştan başla"]
        UC8["KD-8 İçeriği güncelle"]
        UC9["KD-9 Modelleri eğit ve yükle"]
        P["Profil hesapla<br/>(Model A)"]
        T["Çocuk diline çevir<br/>(Model B)"]
    end

    C --- UC1 & UC2 & UC3 & UC4 & UC5 & UC6 & UC7
    A --- UC6
    G --- UC8 & UC9
    UC2 -. "include" .-> P
    UC3 -. "include" .-> P
    UC3 -. "include" .-> T
    UC5 -. "include" .-> T
    UC3 -. "extend" .-> UC4
```

| Kod | Kullanım durumu | Ön koşul | Temel akış | Alternatif akış |
|---|---|---|---|---|
| KD-2 | Bölge seç ve etkinlik yap | Çocuk başlamış | 1. Haritada bölgeye dokunur. 2. Etkinlik yönergesini okur. 3. Seçimini yapar ya da görevi tamamlar. 4. Sistem sonucu kaydeder, profili günceller. 5. Mühür ekranı gösterilir. | 3a. Performans görevinde yanlış yerleştirme: öğe geri döner, nazik bir ipucu gösterilir, deneme sayısı artar. |
| KD-3 | Önerileri gör | En az 3 bölge tamamlanmış | 1. "Önerilerim" ekranını açar. 2. Sistem profili hesaplar, MMR ile 5 meslek seçer. 3. Her meslek için gerekçe üretilir ve çocuk diline çevrilir. 4. Liste gösterilir. | 1a. 3'ten az bölge: kaç bölge kaldığı söylenir, haritaya yönlendirilir. |
| KD-5 | Kariyer rehberine sor | Bir meslek kartı açık | 1. Hazır bir soruya dokunur ya da sorusunu yazar. 2. Sistem soruya en yakın üç kütüphane parçasını getirir. 3. Model B yalnızca bu parçalara dayanarak cevap üretir. 4. Cevap, kaynağıyla birlikte gösterilir. | 2a. Benzerlik eşiğin altında: "Bunu henüz bilmiyorum, öğretmenine ya da ailene sorabilirsin" cevabı verilir. |

---

## 5. Sistem mimarisi

Sistem üç katmanlıdır ve bütün bileşenler aynı bilgisayarda çalışır.

```mermaid
flowchart TB
    subgraph FE["Sunum katmanı (tarayıcı)"]
        UI["React 18 + TypeScript + Vite<br/>Harita, etkinlikler, öneriler,<br/>kütüphane, rehber, pasaport"]
    end

    subgraph BE["Uygulama katmanı (FastAPI, Python 3.13)"]
        API["REST API<br/>/api/*"]
        PS["ProfileService<br/>(Model A)"]
        RS["Recommender<br/>kosinüs + MMR + gerekçe"]
        SS["Simplifier<br/>(Model B istemcisi)"]
        GS["CareerGuide<br/>RAG"]
    end

    subgraph ML["Model ve veri katmanı"]
        MA[("model_a.joblib<br/>Random Forest")]
        OL["Ollama<br/>Model B (GGUF, 4 bit)"]
        EM["Gömme modeli<br/>multilingual-e5"]
        DB[("PostgreSQL + pgvector<br/>oturum, sonuç, meslek,<br/>meslek parçaları")]
        OJ[("occupations.json<br/>O*NET ilgi profilleri")]
    end

    UI -- "HTTP / JSON" --> API
    API --> PS & RS & GS
    RS --> SS
    GS --> SS
    PS --> MA
    RS --> OJ
    SS -- "yerel HTTP :11434" --> OL
    GS --> EM
    GS --> DB
    API --> DB
```

**Çevrim dışı eğitim hattı.** Modeller sistemin çalıştığı bilgisayarda değil, ayrı bir eğitim ortamında hazırlanır ve dosya olarak sisteme konur.

```mermaid
flowchart LR
    D1[("Açık RIASEC veri seti<br/>145.828 kayıt")] --> C1["Temizleme<br/>data.py"] --> F1["Madde seçimi, ağırlıklar<br/>features.py"] --> T1["Eğitim + ızgara araması<br/>train.py"] --> M1[("model_a.joblib<br/>+ değerlendirme raporu")]
    D2[("O*NET 31.0<br/>Interests")] --> B2["build.py"] --> M2[("occupations.json")]
    D3[("Türkçe karmaşık–sade<br/>metin çiftleri")] --> T3["QLoRA ince ayar<br/>Unsloth, bulut GPU"] --> G3["GGUF dönüşümü"] --> M3[("Ollama modeli")]
```

**Teknoloji seçimleri ve gerekçeleri**

| Katman | Teknoloji | Gerekçe |
|---|---|---|
| Arayüz | React 18, TypeScript, Vite | Bileşen tabanlı yapı ekranların yeniden kullanımını kolaylaştırır; TypeScript veri modellerini derleme anında denetler |
| Arka uç | FastAPI, Pydantic | Python makine öğrenmesi kodunu doğrudan çağırabilir; istek doğrulama ve otomatik API belgesi (`/docs`) sağlar |
| Model A | scikit-learn (Pedregosa vd., 2011) | Rastgele Orman, ızgara araması ve çapraz doğrulama hazır bulunur |
| Model B | Gemma 3 veya Qwen3 ailesinden 1–4 milyar parametreli bir model (Gemma Team, 2025; Yang vd., 2025), LoRA/QLoRA (Hu vd., 2022; Dettmers vd., 2023) | Türkçe destekler, nicemlendiğinde GPU'suz çalışır |
| Model sunumu | Ollama (Ollama, 2026) | GGUF modeli yerel bir HTTP servisi olarak sunar |
| Veri tabanı | PostgreSQL + pgvector | İlişkisel veri ile vektör aramasını tek sistemde birleştirir |
| Test | pytest, Playwright | Arka uç birim testleri ve arayüz uçtan uca testleri |

---

## 6. Yapay zekâ bileşenleri

### 6.1 Model A: ilgi profili tahmini

**Amaç.** Çocuğun kısa bir etkinlik dizisindeki cevaplarından, tam ölçeğin vereceği altı boyutlu RIASEC profilini tahmin etmek.

**Veri.** Açık RIASEC veri seti (Open-Source Psychometrics Project, 2018): 145.828 kayıt, kamuya açık madde havuzundan 48 madde (her boyut için 8; Liao vd., 2008; Armstrong vd., 2008), 1–5 Likert, ayrıca tamamlama süresi ve yaş.

**Temizleme kuralları** (`ml/riasec/data.py`):

| Kural | Ölçüt |
|---|---|
| (i) Yanıtsız veya geçersiz madde | Herhangi bir maddesi boş, 0 ya da 1–5 dışında olan kayıt çıkarılır |
| (ii) Tek tip yanıt | 48 maddenin tamamına aynı yanıtı veren kayıt çıkarılır |
| (iii) Düz çizgi yanıt | Aynı yanıtı art arda 20 ya da daha fazla maddede veren kayıt çıkarılır |
| (iv) Aşırı hızlı tamamlama | Toplam süre < 96 sn (madde başına 2 sn) olan kayıt çıkarılır |
| (v) Yaş | 10–90 aralığı dışındaki ya da boş yaşlar çıkarılır |
| (vi) Yinelenen kayıt | 48 yanıtı ve demografik alanları aynı olan tekrarlar çıkarılır |

**Değişkenler.**

| Değişken | Tür | Açıklama |
|---|---|---|
| Girdi: 18 madde | Bağımsız | Her boyuttan, eğitim kümesinde düzeltilmiş madde–toplam korelasyonu en yüksek 3 madde |
| Çıktı: 6 boyut puanı | Bağımlı | 48 maddenin tamamından hesaplanan, 0–1 aralığına ölçeklenmiş boyut puanları |
| Yaş grubu ağırlığı | Örnek ağırlığı | 18 yaş altı ×3, 18–25 ×2, 26 ve üzeri ×1 (hedef yaşa yakın kayıtlara daha çok önem) |
| Sınıf ağırlığı | Örnek ağırlığı | Baskın tip dağılımında en büyük/en küçük oranı 3'ü aşarsa uygulanır |

**Model ve karşılaştırma.** Çok çıktılı Rastgele Orman regresyonu (Breiman, 2001). Veri baskın tipe göre tabakalı olarak %70 eğitim, %15 doğrulama, %15 test kümelerine ayrılır. Ağaç sayısı {100, 200}, en büyük derinlik {sınırsız, 16} ve yaprak başına en az örnek {5, 20} değerleri eğitim kümesinde 5 katlı çapraz doğrulamayla ızgara aramasıyla seçilir. Karşılaştırma tabanları: üç maddenin ortalamasını alan kural tabanlı puanlama ve doğrusal regresyon. Baskın tip uyumundaki fark McNemar kesin testiyle sınanır.

**Başarı ölçütleri** (`ml/riasec/config.py` içinde sabit olarak tanımlı):

| Ölçüt | Hedef |
|---|---|
| Baskın tipin ilk iki tahmin içinde olma oranı | ≥ %75 |
| Boyut başına ortalama Pearson r | ≥ 0,80 |
| Ortalama mutlak hata | ≤ 0,10 |
| Kural tabanlı puanlamaya göre ilk-1 doğruluk kazancı | ≥ 5 yüzde puanı |

**Mevcut durum.** Veri hattı, eğitim ve değerlendirme kodu yazıldı; uçtan uca çalıştığı 4.000 kayıtlık **sentetik** veriyle doğrulandı. Sentetik veri yalnızca kodun çalıştığını göstermek içindir, sonuçlar modelin gerçek başarımı hakkında bilgi vermez:

| Sentetik veri (4.000 kayıt) | Random Forest | Kural tabanlı |
|---|---|---|
| İlk-1 doğruluk | 0,634 | 0,659 |
| İlk-2 doğruluk | 0,859 | – |
| Ortalama Pearson r | 0,905 | – |
| Ortalama mutlak hata | 0,088 | – |

Sentetik veride Random Forest kural tabanlı yöntemi geçememiştir. Bu durum, gerçek veride de kazancın küçük çıkabileceğine işaret eden bir risk olarak [14. bölümde](#14-riskler) ele alınmıştır.

**Etkinliklerden model girdisine eşleme.** Model A yetişkin anketiyle eğitildiğinden, çocuğun etkinlik verisinin modelin beklediği 18 maddeye dönüştürülmesi gerekir. Tasarlanan eşleme:

| Etkinlik verisi | Dönüşüm | Kullanım |
|---|---|---|
| Etkinlik sonundaki "Bunu yapmak ne kadar hoşuna gider?" sorusu (18 madde, çocuk diline uyarlanmış, 5 yüz ifadeli ölçek) | Doğrudan 1–5 yanıt | Model A girdisi |
| Senaryo ve görsel seçimleri | Seçilen boyutun sayacı artırılır, etkinlik sayısına bölünür | Gerekçe cümlesi, tutarlılık denetimi |
| Performans göstergeleri (doğruluk, süre, deneme) | 0–1 aralığına ölçeklenir | Model çıktısıyla ağırlıklı birleştirme: (1 − w) · tahmin + w · performans, w = 0,2 |

Arayüz taslağında 18 maddelik yüz ifadeli ölçek gösterilmemiş, profil seçim sayımıyla basitleştirilmiştir. Ölçek ekranı bahar döneminde eklenecektir.

**Yetişkin verisi ile çocuk kullanıcı arasındaki uyumsuzluk.** Eğitim verisinin büyük bölümü yetişkinlerden gelir. Bu fark üç yolla azaltılır: (i) 18 yaş altı kayıtlar yüksek ağırlıkla eğitilir ve ayrıca raporlanır; (ii) girdi maddeleri çocuk diline uyarlanır ancak madde anlamı korunur; (iii) profil, puan ya da etiket olarak değil, "neleri seviyorsun" biçiminde göreli bir dağılım olarak gösterilir.

### 6.2 Öneri motoru

Profil vektörü **p** ve meslek profili **m** (O*NET ilgi puanları, 1–7 → 0–1) önce kişi içi standartlaştırılır (her vektör kendi ortalamasından çıkarılıp standart sapmasına bölünür). Böylece genel olarak yüksek ya da düşük puan verme eğilimi ortadan kalkar ve yalnızca boyutların göreli sırası karşılaştırılır.

Benzerlik kosinüs ile hesaplanır. Liste MMR ile kurulur (Carbonell ve Goldstein, 1998); her adımda aşağıdaki ifadeyi en büyük yapan meslek seçilir:

> MMR(m) = λ · cos(p, m) − (1 − λ) · max<sub>s ∈ S</sub> cos(m, s), λ = 0,7

Burada S daha önce seçilmiş mesleklerdir. λ = 0,7, ilgililiğe öncelik verirken çocuğun tek bir alana erken daralmasını önleyecek kadar çeşitlilik sağlar.

**Gerekçe üretimi.** Her öneri için kosinüs benzerliğine en çok katkı veren iki boyut (p<sub>d</sub> · m<sub>d</sub> çarpımı en büyük ve çocuğun profilinde pozitif olan boyutlar) ve bu boyutları besleyen bölgeler bulunur. Bunlardan şablon bir cümle üretilir ve Model B ile çocuk diline çevrilir. İlgililiği düşük (cos < 0,3) bir meslek çeşitlilik nedeniyle listeye girerse "Yeni bir alan" etiketiyle gösterilir.

### 6.3 Model B: çocuk diline sadeleştirme

**Görev.** Sistemin ürettiği gerekçe cümlelerini ve meslek metinlerini, anlamı koruyarak 9–12 yaş grubunun okuyabileceği düzeye sadeleştirmek.

**Veri seti.** Türkçede çocuk diline cümle ve paragraf düzeyinde sadeleştirme için hazır bir veri seti bulunmadığından en az 600 karmaşık–sade metin çifti hazırlanacaktır. Kaynak metinler 25 mesleğin tanım ve görev metinleri ile öneri motorunun gerekçe şablonlarıdır. Yazım kılavuzu: cümle en çok 12 kelime, az kullanılan sözcükler yerine yaygın karşılıklar ve somut örnekler, bilgi eksiltmeme ve yeni bilgi eklememe. Veri meslek bazında %80/%10/%10 bölünür (aynı mesleğin metinleri farklı kümelere düşmez).

**Eğitim.** Dört aday model ince ayarsız karşılaştırılır, en iyi ikisine QLoRA uygulanır (rank 16, ölçek 32, öğrenme oranı 2×10⁻⁴, 3 epok, erken durdurma). Önce çok dilli sadeleştirme derleminden bir alt kümeyle kısa bir ön ısıtma yapılır (Ryan vd., 2023). Eğitim Hugging Face Transformers (Wolf vd., 2020) ve Unsloth (Unsloth AI, 2026) ile bulut GPU'da yapılır; model 4 bitlik GGUF'a dönüştürülüp Ollama'ya yüklenir.

**Değerlendirme.**

| Ölçüt | Ölçtüğü şey | Hedef |
|---|---|---|
| SARI (Xu vd., 2016) | Sadeleştirme kalitesi | Temel modele göre anlamlı artış (Wilcoxon) |
| BERTScore (Zhang vd., 2020) | Anlamın korunması | ≥ 0,85 |
| Ateşman (1997) | Okunabilirlik | ≥ 70 ("kolay") |
| Kaynakta bulunmayan bilgi oranı (Ji vd., 2023) | Uydurma | ≤ %2 |

### 6.4 Kariyer rehberi (RAG)

```mermaid
flowchart LR
    Q["Çocuğun sorusu"] --> E["Gömme<br/>multilingual-e5"] --> R{"En yakın 3 parça<br/>benzerlik ≥ eşik?"}
    R -- Evet --> P["İstem: yalnızca bu<br/>parçalara dayan"] --> B["Model B"] --> K["Denetim: kaynakta olmayan<br/>sayı ve özel ad var mı?"] --> A["Cevap + kaynak başlığı"]
    R -- Hayır --> H["Hazır cevap: öğretmenine<br/>ya da ailene sor"]
    K -- "Uyuşmazlık" --> H
```

Meslek kütüphanesi 150–200 kelimelik parçalara bölünür ve çok dilli bir gömme modeliyle (Wang vd., 2024) vektörlere dönüştürülür. Çocuğun sorusuna en yakın üç parça getirilir; Model B yalnızca bu parçalara dayanarak cevap üretir (Lewis vd., 2020). Benzerlik eşiğin altında kalırsa ya da cevapta kaynakta olmayan bir sayı veya özel ad bulunursa hazır yönlendirme cevabı verilir. Hedef: 50 soruluk test setinde doğru parçanın ilk üç sonuç içinde getirilme oranı ≥ %85.

---

## 7. Veri tasarımı

### 7.1 Varlık–ilişki diyagramı

```mermaid
erDiagram
    SESSION ||--o{ ACTIVITY_RESULT : "yapar"
    ACTIVITY ||--o{ ACTIVITY_RESULT : "sonucudur"
    REGION ||--|{ ACTIVITY : "içerir"
    SESSION ||--o{ PROFILE_SNAPSHOT : "sahiptir"
    PROFILE_SNAPSHOT ||--o{ RECOMMENDATION : "üretir"
    OCCUPATION ||--o{ RECOMMENDATION : "önerilir"
    OCCUPATION ||--|{ OCCUPATION_CHUNK : "bölünür"
    SESSION ||--o{ GUIDE_QUESTION : "sorar"
    OCCUPATION ||--o{ GUIDE_QUESTION : "hakkındadır"

    SESSION {
        uuid id PK
        string nickname "takma ad, en çok 16 karakter"
        string avatar_color
        timestamp created_at
    }
    REGION {
        string id PK "atolye, orman, ..."
        char dimension "R I A S E C"
        string name
        string color
    }
    ACTIVITY {
        string id PK
        string region_id FK
        string kind "scenario, pictures, sort, order"
        json content "yönerge, seçenekler, doğru cevaplar"
        string measures "ölçtüğü boyutlar"
    }
    ACTIVITY_RESULT {
        uuid id PK
        uuid session_id FK
        string activity_id FK
        json choices "seçilen boyutlar"
        json item_answers "18 madde, 1-5"
        float accuracy "performans görevleri"
        int seconds
        int attempts
        timestamp completed_at
    }
    PROFILE_SNAPSHOT {
        uuid id PK
        uuid session_id FK
        json scores "6 boyut, 0-1"
        string model_version
        timestamp created_at
    }
    OCCUPATION {
        string id PK
        string name_tr
        string onet_code
        json riasec "6 boyut, 0-1"
        text what
        text day
        json skills
        json try_it
    }
    RECOMMENDATION {
        uuid id PK
        uuid snapshot_id FK
        string occupation_id FK
        int rank
        float relevance
        boolean new_area
        text reason_child "Model B çıktısı"
    }
    OCCUPATION_CHUNK {
        uuid id PK
        string occupation_id FK
        string heading
        text body
        vector embedding "768 boyut"
    }
    GUIDE_QUESTION {
        uuid id PK
        uuid session_id FK
        string occupation_id FK
        text question
        text answer
        boolean answered_from_source
        timestamp asked_at
    }
```

### 7.2 Notlar

- **Kişisel veri alanı yoktur.** `SESSION` tablosunda yalnızca takma ad ve renk tutulur. Cinsiyet toplanmaz ve modele girdi olarak verilmez.
- **Profil anlık görüntüsü** her öneri isteğinde saklanır; böylece pasaportta önerilerin zaman içindeki değişimi gösterilebilir ve hangi model sürümünün kullanıldığı izlenebilir.
- **İçerik dosyaları.** Meslek ve etkinlik içerikleri `data/occupations_tr.csv` ve JSON dosyalarında tutulur, başlangıçta veri tabanına yüklenir (İG-14).
- **Arayüz taslağında** veri tabanı yerine tarayıcının yerel depolaması kullanılmıştır.

---

## 8. Yazılım tasarımı: sınıf ve sıralama diyagramları

### 8.1 Arka uç sınıf diyagramı

```mermaid
classDiagram
    class ProfileService {
        +loaded: bool
        +version: str
        +items: list~str~
        +predict(answers, performance) dict
        -_blend(pred, perf, w=0.2)
    }
    class Recommender {
        +recommend(vector, occupations, k=5, lam=0.7) list
        +diversity(recs) dict
        -reason_text(p, m, sources) str
    }
    class Simplifier {
        +model: str
        +simplify(text) str
        -_call_ollama(prompt) str
    }
    class CareerGuide {
        +threshold: float
        +answer(occupation_id, question) GuideAnswer
        -_retrieve(question, k=3) list~Chunk~
        -_check_grounding(answer, chunks) bool
    }
    class ActivityService {
        +list_regions() list
        +get_activity(id) Activity
        +save_result(session_id, result)
        +to_model_input(results) dict
    }
    class SessionRepository {
        +create(nickname, color) Session
        +results(session_id) list
        +save_snapshot(session_id, scores)
    }
    class Occupation {
        +id: str
        +name_tr: str
        +riasec: dict
    }
    class GuideAnswer {
        +text: str
        +source: str
        +from_source: bool
    }

    Recommender ..> Occupation
    Recommender --> Simplifier : gerekçeyi çevirir
    CareerGuide --> Simplifier : cevabı üretir
    CareerGuide ..> GuideAnswer
    ActivityService --> SessionRepository
    ActivityService ..> ProfileService : model girdisi
```

`ProfileService` ve `Recommender` kodlanmış ve test edilmiştir (`backend/app/services/`). `Simplifier`, `CareerGuide`, `ActivityService` ve `SessionRepository` bahar döneminde yazılacaktır.

### 8.2 Sıralama diyagramı: öneri alma

```mermaid
sequenceDiagram
    actor C as Çocuk
    participant UI as Arayüz
    participant API as FastAPI
    participant AS as ActivityService
    participant PS as ProfileService
    participant RS as Recommender
    participant SM as Simplifier
    participant OL as Ollama (Model B)

    C->>UI: "Önerilerim"e dokunur
    UI->>API: POST /api/sessions/{id}/recommendations
    API->>AS: results(session_id)
    AS-->>API: etkinlik sonuçları
    API->>AS: to_model_input(results)
    AS-->>API: 18 madde + performans
    API->>PS: predict(answers, performance)
    PS-->>API: 6 boyutlu profil
    API->>RS: recommend(profil, meslekler, k=5, λ=0,7)
    RS-->>API: 5 meslek + şablon gerekçeler
    loop her öneri için
        API->>SM: simplify(gerekçe)
        SM->>OL: istem
        OL-->>SM: sade metin
        SM-->>API: çocuk dilinde gerekçe
    end
    API-->>UI: öneriler (JSON)
    UI-->>C: gerekçeli öneri listesi
```

### 8.3 Sıralama diyagramı: kariyer rehberine soru

```mermaid
sequenceDiagram
    actor C as Çocuk
    participant UI as Arayüz
    participant API as FastAPI
    participant GS as CareerGuide
    participant DB as pgvector
    participant OL as Ollama (Model B)

    C->>UI: Soru yazar
    UI->>API: POST /api/guide/ask
    API->>GS: answer(meslek, soru)
    GS->>DB: en yakın 3 parça
    DB-->>GS: parçalar + benzerlik
    alt benzerlik ≥ eşik
        GS->>OL: soru + parçalar ("yalnızca bunlara dayan")
        OL-->>GS: cevap
        GS->>GS: kaynak denetimi
        GS-->>API: cevap + kaynak başlığı
    else benzerlik < eşik ya da denetim başarısız
        GS-->>API: "Öğretmenine ya da ailene sor" cevabı
    end
    API-->>UI: cevap
    UI-->>C: sohbet balonu
```

---

## 9. API tasarımı

| Yöntem | Uç nokta | Açıklama | Durum |
|---|---|---|---|
| GET | `/api/health` | Servis, model ve meslek verisinin durumu | Kodlandı |
| GET | `/api/model/items` | Model A'nın beklediği 18 madde ve ölçek | Kodlandı |
| POST | `/api/profile` | 18 madde (+ performans) → 6 boyutlu profil | Kodlandı |
| POST | `/api/recommend` | 18 madde (+ performans) → profil + 5 öneri + çeşitlilik | Kodlandı |
| POST | `/api/sessions` | Takma ad ve renkle oturum açar | Bahar |
| GET | `/api/regions` | Bölgeler ve etkinlik özetleri | Bahar |
| GET | `/api/activities/{id}` | Etkinlik içeriği | Bahar |
| POST | `/api/sessions/{id}/results` | Etkinlik sonucunu kaydeder | Bahar |
| POST | `/api/sessions/{id}/recommendations` | Kayıtlı sonuçlardan öneri üretir (Model B ile) | Bahar |
| GET | `/api/occupations` | Meslek listesi, `?dimension=` ile süzme | Bahar |
| GET | `/api/occupations/{id}` | Meslek kartı | Bahar |
| POST | `/api/guide/ask` | Kariyer rehberine soru | Bahar |
| GET | `/api/sessions/{id}/passport` | Pasaport verisi | Bahar |
| DELETE | `/api/sessions/{id}` | Oturumu ve tüm sonuçlarını siler | Bahar |

Örnek istek ve cevap (`POST /api/recommend`, kodlandı):

```json
{
  "answers": {"R6": 2, "R1": 3, "R3": 1, "I1": 5, "I7": 4, "I5": 5, "A3": 4, "A7": 5, "A1": 3,
              "S4": 2, "S1": 3, "S6": 2, "E5": 1, "E3": 2, "E2": 2, "C1": 3, "C3": 2, "C7": 3},
  "performance": {"I": 0.9, "C": 0.75},
  "k": 5,
  "lam": 0.7
}
```

```json
{
  "profile": {
    "scores":   {"R": 0.41, "I": 0.86, "A": 0.70, "S": 0.38, "E": 0.22, "C": 0.47},
    "ipsative": {"R": -0.38, "I": 1.72, "A": 0.96, "S": -0.52, "E": -1.29, "C": -0.05},
    "top_types": ["I", "A", "C"]
  },
  "recommendations": [
    {"id": "arkeolog", "name_tr": "Arkeolog", "onet_code": "19-3091.02", "dominant_type": "I",
     "relevance": 0.93, "reason_dimensions": ["I", "A"],
     "reason_tr": "Bu meslek, etkinliklerde öne çıkan araştırmacı ve sanatsal ilgilerinle örtüşüyor."}
  ],
  "diversity": 3
}
```

`reason_tr` şu an yetişkin dilinde bir şablondur; bahar döneminde Model B'den geçirilerek çocuk diline çevrilecektir.

(Madde kodları ve sayısal değerler örnektir; gerçek 18 madde eğitimde seçilir ve `/api/model/items` ile alınır.)

---

## 10. Arayüz tasarımı

### 10.1 Tasarım ilkeleri

1. **Test değil, keşif.** Ekranlarda puan, yüzde ya da "doğru/yanlış" yer almaz. Tercih sorularında "Burada doğru ya da yanlış cevap yok" yazar. Performans görevlerinde yanlış bir hamle yalnızca nazik bir ipucuyla karşılanır.
2. **Kuram çocuğa görünmez.** RIASEC boyutları adadaki altı bölge olarak sunulur. Çocuk "Araştırmacı tip" yerine "merak edip araştırmayı seviyorsun" cümlesini görür.
3. **Her öneri gerekçesini taşır.** Öneri kartında mesleğin adıyla birlikte, hangi bölgedeki seçimlerden çıkarıldığı yazar.
4. **Bir akılda kalıcı öğe.** Görsel cesaret ada haritasına ve pasaport mühürlerine harcanmıştır; diğer ekranlar sade tutulmuştur.

### 10.2 Görsel dil

| Öğe | Seçim |
|---|---|
| Temel renkler | Mürekkep `#1D3347` (metin), deniz `#2C8DB8`, kum `#F6E7C1` (zemin), kâğıt `#FFFAF0` (kartlar), güneş `#FFC23D` (vurgu) |
| Bölge renkleri | Atölye Koyu `#E46F3C`, Gözlem Ormanı `#2F9466`, Renk Tepesi `#9B56C9`, Dostluk Köyü `#E8A21E`, Liman Pazarı `#D9435A`, Fener Arşivi `#3577C2` |
| Yazı tipleri | Başlıklar Baloo 2 (yuvarlak, çocuk kitabı hissi), metin Nunito (yüksek okunabilirlik) |
| Bileşenler | Basıldığında aşağı inen kalın düğmeler, sol kenarında bölge renk şeridi olan meslek kartları, yuvarlak damga biçiminde mühürler |

Bölge renkleri bütün ekranlarda tutarlı kullanılır: meslek kartının sol şeridi o mesleğin en baskın iki bölgesinin rengidir. Böylece çocuk bir mesleğin hangi bölgeyle ilgili olduğunu okumadan da görür.

### 10.3 Ekran akışı

```mermaid
flowchart LR
    W["Karşılama<br/>takma ad, renk"] --> M["Ada haritası"]
    M --> E["Etkinlik"] --> R["Mühür"]
    R --> M
    R --> E
    M -- "≥ 3 bölge" --> O["Önerilerim"]
    O --> J["Meslek kartı<br/>+ kariyer rehberi"]
    K["Meslek kütüphanesi"] --> J
    P["Pasaport"] --> E
    P --> J
    M -.- K
    M -.- P
```

Üst menüden her an Harita, Önerilerim, Meslekler ve Pasaportum ekranlarına geçilebilir.

### 10.4 Ekranlar

Her ekranın sağ alt köşesindeki **Tasarım notu** düğmesi, o ekranın arkasındaki tasarım kararını açıklar (değerlendirme amaçlıdır, son üründe bulunmayacaktır).

#### Karşılama

Kayıt formu yoktur. Çocuk bir takma ad yazar ve bir renk seçer; alttaki "Gerçek adını yazmana gerek yok" notu kişisel veri istenmediğini çocuğa da söyler.

![Karşılama ekranı](img/01-karsilama.png)

#### Ada haritası

Altı bölge serbest sırayla gezilir. Tamamlanan bölgeler onay işaretiyle, kalanlar hafifçe zıplayan bir simgeyle gösterilir. Üstteki altı parçalı ilerleme çubuğu kaç bölge kaldığını söyler. Üç bölge tamamlandığında haritanın altında öneriler bağlantısı açılır.

| Başlangıç | Dört bölge sonra |
|---|---|
| ![Boş harita](img/02-harita-bos.png) | ![Harita](img/08-harita.png) |

#### Etkinlikler

Dört etkinlik türü tasarlanmıştır. Seçim yapılmadan ilerleme düğmesi etkin olmaz; seçilen seçenek bölgenin rengiyle vurgulanır.

| Senaryo (Atölye Koyu) | Görsel seçim (Renk Tepesi) |
|---|---|
| ![Senaryo](img/03-senaryo.png) | ![Görsel seçim](img/06-gorsel-secim.png) |

| Gruplama görevi (Gözlem Ormanı) | Sıralama görevi (Fener Arşivi) |
|---|---|
| ![Gruplama](img/05-gruplama.png) | ![Sıralama](img/07-siralama.png) |

Gruplama görevinde sürükle-bırak yerine "önce yaprağa, sonra sepete dokun" etkileşimi seçilmiştir; bu yöntem dokunmatik ekranda ve klavyeyle aynı biçimde çalışır. Yanlış sepete konan yaprak geri döner ve "Yapraklarının şekline bir daha bak" ipucu gösterilir. Sıralama görevinde kontrol sonrasında baştaki doğru adımlar yerinde kalır, çocuk yalnızca kalanları yeniden dener.

#### Mühür

Her etkinliğin sonunda, bölgenin renginde bir damga basılır ve çocuk haritaya ya da sıradaki bölgeye yönlendirilir.

![Mühür](img/04-muhur.png)

#### Önerilerim

Beş meslek, gerekçe cümleleriyle listelenir. Liste başlığının altında "Bunlar kesin cevaplar değil, denemeye değer fikirler" yazar. Çeşitlilik nedeniyle listeye giren meslek "Yeni bir alan" etiketi taşır.

![Öneriler](img/09-oneriler.png)

#### Meslek kütüphanesi ve meslek kartı

Kütüphane bölgeye göre süzülebilir. Meslek kartında dört başlık vardır: ne iş yapar, bir günü, becerileri ve tanımak için evde ya da okulda deneyebileceklerin. Kartın yanındaki kariyer rehberi hazır sorularla başlar; cevapların altında hangi başlıktan alındığı yazar. Kaynakta olmayan bir soruda (ekranda "Arkeologlar ne kadar maaş alır?") rehber tahmin yürütmez.

![Meslek kütüphanesi](img/10-meslekler.png)

![Meslek kartı ve kariyer rehberi](img/11-meslek-rehber.png)

#### Keşif pasaportu

Gelişim raporu bir pasaport olarak tasarlanmıştır: altı mühür, "Neleri seviyorsun?" başlıklı göreli ilgi çubukları, görevlerdeki çalışma biçimi ve önerilen meslekler. Puan ya da sıralama gösterilmez. Sayfanın altı çocuğu pasaportunu ailesiyle konuşmaya davet eder.

![Pasaport](img/12-pasaport.png)

#### Telefon görünümü

Bütün ekranlar 390 piksel genişlikte tek sütuna iner; harita dikey orana geçer, menü dört eşit sekmeye bölünür.

| Harita | Gruplama görevi | Pasaport |
|---|---|---|
| ![Telefonda harita](img/m-harita.png) | ![Telefonda gruplama](img/m-gruplama.png) | ![Telefonda pasaport](img/m-pasaport.png) |

### 10.5 Erişilebilirlik

- Bütün etkileşimler düğme ve bağlantılarla yapılır; klavyeyle gezilebilir, odak halkası görünürdür.
- Seçim grupları `radiogroup` / `aria-pressed`, ilerleme çubuğu ve mühürler `aria-label` ile tanımlıdır; rehber cevapları `aria-live` ile ekran okuyucuya bildirilir.
- İşletim sisteminde hareket azaltma seçiliyse animasyonlar kapanır.
- Bilgi yalnızca renkle verilmez: bölge adları her zaman yazılıdır, tamamlanan bölgelerde ayrıca onay işareti vardır.
- Dokunma hedefleri en az 44 piksel, temel düğmeler 52 piksel yüksekliğindedir.

### 10.6 Taslağın sınırları

Taslak, son ürünün akışını ve görünümünü göstermek için hazırlanmıştır. Arka uca bağlı değildir ve şu basitleştirmeleri içerir:

| Taslakta | Son üründe |
|---|---|
| Profil, seçimlerin sayımıyla hesaplanır | Model A (Random Forest) tahmini + performans birleştirmesi |
| Altı bölgede birer etkinlik | 15 etkinlik ve 18 maddelik yüz ifadeli ölçek |
| 14 meslek, örnek RIASEC değerleri | 25 meslek, O*NET 31.0 ilgi profilleri |
| Öneri gerekçesi şablon cümle | Şablon + Model B ile sadeleştirme |
| Rehber anahtar kelimeyle cevap seçer | Gömme tabanlı arama + Model B (RAG) |
| Veri tarayıcıda saklanır | PostgreSQL |

Öneri adımı (kişi içi standartlaştırma, kosinüs benzerliği, MMR λ = 0,7) taslakta da son üründeki yöntemin aynısıdır (`prototype/src/engine.ts`).

---

## 11. Gizlilik ve güvenlik

| Konu | Tasarım kararı |
|---|---|
| Kimlik | Takma ad ve renk dışında kimlik bilgisi alınmaz. Oturum rastgele UUID ile tanımlanır. |
| Hassas öznitelikler | Cinsiyet ve benzeri öznitelikler toplanmaz, modele girdi olarak verilmez. |
| Verinin yeri | Bütün veri ve modeller yerel bilgisayardadır; dış servise istek gönderilmez. |
| Silme | Çocuk "Baştan başla" ile bütün sonuçlarını siler (`DELETE /api/sessions/{id}`). |
| Ağ erişimi | API yalnızca `localhost` üzerinden dinler; CORS yalnızca arayüzün adresine açıktır. |
| İçerik güvenliği | Rehber yalnızca doğrulanmış kütüphane içeriğinden cevap verir; cevaplarda kaynakta olmayan sayı ve özel ad otomatik denetlenir. |
| Girdi doğrulama | Bütün istekler Pydantic modelleriyle doğrulanır (ör. Likert 1–5, λ 0–1, takma ad en çok 16 karakter). |

---

## 12. Test planı

| Düzey | Kapsam | Araç | Başarı ölçütü | Durum |
|---|---|---|---|---|
| Birim | Temizleme kuralları, özellik hesapları, öneri motoru, MMR çeşitliliği | pytest | Bütün testler geçer | 12 test geçiyor |
| API | Uç noktaların doğrulama, hata ve başarı durumları | pytest + FastAPI TestClient | Bütün testler geçer | 4 uç nokta için var |
| Model A | Test kümesinde ilk-2 doğruluk, Pearson r, MAE; kural tabanlıya karşı McNemar | `ml/riasec/train.py` | 6.1'deki hedefler | Gerçek veriyle bahar |
| Model B | SARI, BERTScore, Ateşman, kaynakta olmayan bilgi oranı | Değerlendirme betiği | 6.3'teki hedefler | Bahar |
| Rehber | 50 soruluk test setinde doğru parçanın ilk 3'te getirilmesi | Değerlendirme betiği | ≥ %85 | Bahar |
| Sistem | Benzetimli 504 çocuk profiliyle uçtan uca akış; önerilerin baskın tipi kapsaması ve çeşitliliği | pytest + betik | İlk 5 öneride ≥ 3 farklı baskın tip | Bahar |
| Arayüz | Uçtan uca ekran akışı, masaüstü ve telefon genişliği, konsol hatası | Playwright | Akış tamamlanır, hata yok | Taslak için yapıldı |
| Başarım | Öneri ve rehber yanıt süresi, GPU'suz bilgisayarda | Yük betiği | %95'lik dilim < 5 sn | Bahar |
| Erişilebilirlik | Klavyeyle gezinme, kontrast, ekran okuyucu etiketleri | Lighthouse, elle kontrol | Lighthouse erişilebilirlik ≥ 90 | Bahar |

**Benzetimli profiller.** Sistem düzeyindeki değerlendirme gerçek çocuklarla değil, benzetimli profillerle yapılır. Farklı baskın tip örüntülerini ve belirginlik düzeylerini temsil eden 504 profil etkinlik yanıtlarına dönüştürülüp sisteme verilir; çıkan önerilerin profilin baskın tipleriyle uyumu ve çeşitliliği ölçülür.

---

## 13. Bahar dönemi iş planı

```mermaid
gantt
    title Bahar dönemi (Şubat–Haziran 2027)
    dateFormat YYYY-MM-DD
    axisFormat %d.%m

    section Veri ve Model A
    O*NET eşlemesini tamamla (arkeolog, Araştırmacı meslekleri) :a1, 2027-02-15, 7d
    Model A'yı gerçek veriyle eğit ve raporla               :a2, after a1, 14d
    18 maddenin çocuk diline uyarlanması                     :a3, 2027-02-22, 14d

    section İçerik
    25 meslek kartı                                          :c1, 2027-02-22, 28d
    15 etkinlik                                              :c2, 2027-03-01, 28d

    section Model B ve rehber
    Sadeleştirme veri seti (≥ 600 çift)                      :b1, 2027-03-01, 42d
    Aday model karşılaştırması ve QLoRA ince ayar            :b2, after b1, 21d
    GGUF dönüşümü ve Ollama entegrasyonu                     :b3, after b2, 7d
    RAG (parçalama, gömme, pgvector, denetim)              :b4, 2027-04-19, 21d

    section Platform
    Veri tabanı ve oturum, etkinlik uçları                   :p1, 2027-03-15, 21d
    Arayüzü API'ye bağlama                                   :p2, after p1, 28d

    section Test ve teslim
    Benzetimli profillerle sistem testi, başarım ölçümü      :t1, 2027-05-10, 14d
    Bitirme raporu ve sunum                                  :t2, 2027-05-17, 21d
```

---

## 14. Riskler

| Risk | Olasılık | Etki | Önlem | B planı |
|---|---|---|---|---|
| Model A kural tabanlı puanlamayı anlamlı biçimde geçemez (sentetik veride geçemedi) | Orta | Orta | Madde seçimi, yaş ağırlıkları ve hiperparametreler doğrulama kümesinde ayarlanır | Sonuç olduğu gibi raporlanır; sistemde daha iyi olan yöntem kullanılır, model çıktısı performans göstergeleriyle zenginleştirilir |
| Yetişkin verisiyle eğitilen model çocuklarda farklı davranır | Yüksek | Orta | 18 yaş altı kayıtlar ağırlıklı ve ayrı raporlanır; profil göreli gösterilir | Profil yalnızca sıralama (ilk üç boyut) olarak kullanılır |
| Bazı RIASEC boyutlarında meslek sayısı 3'ün altında kalır (şu an Araştırmacı: 2) | Kesin (çözülecek) | Düşük | Arkeolog için doğru O*NET kodu bulunur; gerekirse yeni Araştırmacı meslek eklenir | Listeye çevre bilimci, kimyager gibi meslekler eklenir |
| Küçük dil modeli Türkçe sadeleştirmede yetersiz kalır | Orta | Yüksek | İki model ailesi ve iki boyut karşılaştırılır; ön ısıtma eğitimi uygulanır | Model B yalnızca uzunluk ve sözcük sadeleştirmesi yapar; gerekçeler önceden yazılmış çocuk dili şablonlarından seçilir |
| Model B kaynakta olmayan bilgi üretir | Orta | Yüksek | RAG, benzerlik eşiği, sayı ve özel ad denetimi | Rehber yalnızca kütüphane parçasını sadeleştirerek gösterir |
| GPU'suz bilgisayarda yanıt süresi 5 sn'yi aşar | Orta | Orta | 4 bitlik nicemleme, 1–1,7 milyar parametreli model, gerekçelerin önbelleğe alınması | Meslek metinlerinin sade karşılıkları önceden üretilip saklanır |
| Sadeleştirme veri setinin hazırlanması planlanandan uzun sürer | Orta | Orta | Kılavuz ve şablonlarla seri üretim; ilerleme haftalık izlenir | İnce ayar mevcut çiftlerle başlatılır, veri seti paralel büyütülür |
| Ücretsiz bulut GPU kotası yetersiz kalır | Düşük | Orta | QLoRA ile bellek ve süre azaltılır | Daha küçük model ya da daha az epok |

---

## 15. Mevcut durum

| Bileşen | Durum | Kanıt |
|---|---|---|
| Proje iskeleti | Tamamlandı | Depo yapısı, `README.md` |
| Model A veri hattı ve eğitim | Kodlandı | `ml/riasec/`, sentetik veriyle uçtan uca çalıştırıldı |
| Gerçek RIASEC verisi | İndirildi | `data/raw/RIASEC_data12Dec2018/` (depoya eklenmez) |
| Meslek–O*NET eşlemesi | 25'ten 24'ü | `python -m ml.occupations.build` çıktısı |
| Öneri motoru | Tamamlandı | `backend/app/services/recommender.py`, birim testleri |
| API (4 uç) | Tamamlandı | `backend/app/main.py`, API testleri |
| Tasarım raporu | Tamamlandı | Bu belge |
| Tıklanabilir arayüz taslağı | Tamamlandı | `prototype/`, `docs/prototip/` |
| Model B, rehber, veri tabanı | Tasarlandı | 6.3, 6.4, 7. bölümler |

---

## 16. Kaynaklar

- Armstrong, P. I., Allison, W. ve Rounds, J. 2008. "Development and initial validation of brief public domain RIASEC marker scales", Journal of Vocational Behavior, 73(2), 287-299. DOI: 10.1016/j.jvb.2008.06.003
- Ateşman, E. 1997. "Türkçede okunabilirliğin ölçülmesi", Dil Dergisi, 58, 71-74.
- Breiman, L. 2001. "Random forests", Machine Learning, 45(1), 5-32. DOI: 10.1023/A:1010933404324
- Carbonell, J. ve Goldstein, J. 1998. "The use of MMR, diversity-based reranking for reordering documents and producing summaries", Proceedings of the 21st Annual International ACM SIGIR Conference on Research and Development in Information Retrieval, 335-336. DOI: 10.1145/290941.291025
- Dettmers, T., Pagnoni, A., Holtzman, A. ve Zettlemoyer, L. 2023. "QLoRA: Efficient finetuning of quantized LLMs", Advances in Neural Information Processing Systems, 36, 10088-10115. DOI: 10.52202/075280-0441
- Gemma Team. 2025. "Gemma 3 technical report", arXiv:2503.19786. DOI: 10.48550/arXiv.2503.19786
- Holland, J. L. 1997. Making Vocational Choices: A Theory of Vocational Personalities and Work Environments (3. Basım). Odessa, FL: Psychological Assessment Resources.
- Hu, E. J., Shen, Y., Wallis, P., Allen-Zhu, Z., Li, Y., Wang, S., Wang, L. ve Chen, W. 2022. "LoRA: Low-rank adaptation of large language models", International Conference on Learning Representations (ICLR 2022). DOI: 10.48550/arXiv.2106.09685
- Ji, Z., Lee, N., Frieske, R., Yu, T., Su, D., Xu, Y., Ishii, E., Bang, Y. J., Madotto, A. ve Fung, P. 2023. "Survey of hallucination in natural language generation", ACM Computing Surveys, 55(12), 1-38. DOI: 10.1145/3571730
- Lewis, P., Perez, E., Piktus, A., Petroni, F., Karpukhin, V., Goyal, N., Küttler, H., Lewis, M., Yih, W., Rocktäschel, T., Riedel, S. ve Kiela, D. 2020. "Retrieval-augmented generation for knowledge-intensive NLP tasks", Advances in Neural Information Processing Systems, 33, 9459-9474. DOI: 10.48550/arXiv.2005.11401
- Liao, H.-Y., Armstrong, P. I. ve Rounds, J. 2008. "Development and initial validation of public domain Basic Interest Markers", Journal of Vocational Behavior, 73(1), 159-183. DOI: 10.1016/j.jvb.2007.12.002
- National Center for O*NET Development. 2026. "O*NET 31.0 Database". O*NET Resource Center. https://www.onetcenter.org/database.html. Son erişim tarihi: 1 Kasım 2026.
- Ollama. 2026. "Importing a model". Ollama Documentation. https://docs.ollama.com/import. Son erişim tarihi: 1 Kasım 2026.
- Open-Source Psychometrics Project. 2018. "Answers to the Holland Code (RIASEC) Test" (RIASEC_data12Dec2018). Open Psychometrics Raw Data. https://openpsychometrics.org/_rawdata/. Son erişim tarihi: 1 Kasım 2026.
- Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., Blondel, M., Prettenhofer, P., Weiss, R., Dubourg, V., Vanderplas, J., Passos, A., Cournapeau, D., Brucher, M., Perrot, M. ve Duchesnay, É. 2011. "Scikit-learn: Machine learning in Python", Journal of Machine Learning Research, 12, 2825-2830.
- Ryan, M. J., Naous, T. ve Xu, W. 2023. "Revisiting non-English text simplification: A unified multilingual benchmark", Proceedings of the 61st Annual Meeting of the Association for Computational Linguistics (Volume 1: Long Papers), 4898-4927. DOI: 10.18653/v1/2023.acl-long.269
- Unsloth AI. 2026. "Unsloth". GitHub. https://github.com/unslothai/unsloth. Son erişim tarihi: 1 Kasım 2026.
- Wang, L., Yang, N., Huang, X., Yang, L., Majumder, R. ve Wei, F. 2024. "Multilingual E5 text embeddings: A technical report", arXiv:2402.05672. DOI: 10.48550/arXiv.2402.05672
- Wolf, T., Debut, L., Sanh, V., Chaumond, J., Delangue, C., Moi, A., Cistac, P., Rault, T., Louf, R., Funtowicz, M., Davison, J., Shleifer, S., von Platen, P., Ma, C., Jernite, Y., Plu, J., Xu, C., Le Scao, T., Gugger, S., Drame, M., Lhoest, Q. ve Rush, A. 2020. "Transformers: State-of-the-art natural language processing", Proceedings of the 2020 Conference on Empirical Methods in Natural Language Processing: System Demonstrations, 38-45. DOI: 10.18653/v1/2020.emnlp-demos.6
- Xu, W., Napoles, C., Pavlick, E., Chen, Q. ve Callison-Burch, C. 2016. "Optimizing statistical machine translation for text simplification", Transactions of the Association for Computational Linguistics, 4, 401-415. DOI: 10.1162/tacl_a_00107
- Yang, A. vd. 2025. "Qwen3 technical report", arXiv:2505.09388. DOI: 10.48550/arXiv.2505.09388
- Zhang, T., Kishore, V., Wu, F., Weinberger, K. Q. ve Artzi, Y. 2020. "BERTScore: Evaluating text generation with BERT", International Conference on Learning Representations (ICLR 2020). DOI: 10.48550/arXiv.1904.09675
