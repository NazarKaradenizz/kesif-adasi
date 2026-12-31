/**
 * Arayüz taslağının örnek verileri.
 *
 * Meslek RIASEC değerleri yalnızca taslak içindir; gerçek sistemde O*NET'ten
 * (ml/occupations/build.py) gelir. Metinler İP1 kapsamında gözden geçirilecektir.
 */
export type Dim = "R" | "I" | "A" | "S" | "E" | "C";
export const DIMS: Dim[] = ["R", "I", "A", "S", "E", "C"];

export interface Region {
  id: string;
  dim: Dim;
  name: string;
  color: string;
  tagline: string;
  /** çocuk dilinde, "...sevdiğin görüldü" cümlesinde kullanılır */
  liking: string;
  x: number; // haritadaki konum (0-100)
  y: number;
}

export const REGIONS: Region[] = [
  { id: "atolye", dim: "R", name: "Atölye Koyu", color: "#E46F3C", tagline: "Bir şeyler yap, tamir et, inşa et", liking: "elleriyle bir şeyler yapmayı", x: 22, y: 34 },
  { id: "orman", dim: "I", name: "Gözlem Ormanı", color: "#2F9466", tagline: "Merak et, incele, nedenini bul", liking: "merak edip araştırmayı", x: 50, y: 20 },
  { id: "tepe", dim: "A", name: "Renk Tepesi", color: "#9B56C9", tagline: "Hayal et, çiz, yeni şeyler yarat", liking: "hayal edip yeni şeyler yaratmayı", x: 78, y: 33 },
  { id: "koy", dim: "S", name: "Dostluk Köyü", color: "#E8A21E", tagline: "Yardım et, öğret, birlikte çalış", liking: "insanlara yardım etmeyi", x: 76, y: 68 },
  { id: "liman", dim: "E", name: "Liman Pazarı", color: "#D9435A", tagline: "Fikrini anlat, ekibe öncülük et", liking: "fikirlerini anlatıp ekibe öncülük etmeyi", x: 48, y: 80 },
  { id: "fener", dim: "C", name: "Fener Arşivi", color: "#3577C2", tagline: "Düzenle, planla, kaydını tut", liking: "işleri düzenleyip planlamayı", x: 21, y: 66 },
];

export const regionByDim = (d: Dim) => REGIONS.find((r) => r.dim === d)!;
export const regionById = (id: string) => REGIONS.find((r) => r.id === id)!;

// ---------------------------------------------------------------- etkinlikler
export interface Option { text: string; dim: Dim }
export type Activity =
  | { kind: "scenario"; region: string; title: string; prompt: string; options: Option[] }
  | { kind: "pictures"; region: string; title: string; prompt: string; pick: number; options: (Option & { icon: string })[] }
  | { kind: "sort"; region: string; title: string; prompt: string; groups: string[]; items: { label: string; group: number; shape: "wide" | "needle" }[]; perfDim: Dim }
  | { kind: "order"; region: string; title: string; prompt: string; steps: string[]; perfDim: Dim };

export const ACTIVITIES: Activity[] = [
  {
    kind: "scenario", region: "atolye", title: "Kırık bank",
    prompt: "Okul bahçesindeki eski bank kırılmış. En çok hangisini yapmak isterdin?",
    options: [
      { text: "Alet çantasını alıp bankı tamir etmek", dim: "R" },
      { text: "Bankın neden kırıldığını incelemek", dim: "I" },
      { text: "Bankı boyayıp rengârenk desenlerle süslemek", dim: "A" },
      { text: "Arkadaşlarını toplayıp birlikte onarmak", dim: "S" },
      { text: "Müdüre yeni bank için bir öneri sunmak", dim: "E" },
      { text: "Gereken malzemelerin listesini çıkarmak", dim: "C" },
    ],
  },
  {
    kind: "sort", region: "orman", title: "Yaprak dedektifi", perfDim: "I",
    prompt: "Ormanda yere düşmüş yaprakları buldun. Her yaprağı doğru gruba yerleştir.",
    groups: ["Geniş yapraklar", "İğne yapraklar"],
    items: [
      { label: "Çınar", group: 0, shape: "wide" },
      { label: "Çam", group: 1, shape: "needle" },
      { label: "Ihlamur", group: 0, shape: "wide" },
      { label: "Ladin", group: 1, shape: "needle" },
      { label: "Kestane", group: 0, shape: "wide" },
      { label: "Köknar", group: 1, shape: "needle" },
    ],
  },
  {
    kind: "pictures", region: "tepe", title: "Bir günlük seçim", pick: 2,
    prompt: "Bir günü bunlardan ikisiyle geçirebilseydin hangilerini seçerdin?",
    options: [
      { text: "Alet çantası", dim: "R", icon: "tools" },
      { text: "Mikroskop", dim: "I", icon: "microscope" },
      { text: "Boya paleti", dim: "A", icon: "palette" },
      { text: "Küçüklere ders", dim: "S", icon: "people" },
      { text: "Sahne ve mikrofon", dim: "E", icon: "mic" },
      { text: "Renkli dosyalar", dim: "C", icon: "folders" },
    ],
  },
  {
    kind: "scenario", region: "koy", title: "Yeni arkadaş",
    prompt: "Sınıfa yeni bir öğrenci geldi ve kimseyi tanımıyor. Ne yapardın?",
    options: [
      { text: "Ona okulun bahçesini ve atölyesini gezdirmek", dim: "R" },
      { text: "Nereden geldiğini, neleri sevdiğini sormak", dim: "I" },
      { text: "Ona hoş geldin kartı çizmek", dim: "A" },
      { text: "Teneffüste onu oyununa katmak", dim: "S" },
      { text: "Sınıfa onu tanıtan küçük bir etkinlik düzenlemek", dim: "E" },
      { text: "Ders programını ve kuralları ona anlatmak", dim: "C" },
    ],
  },
  {
    kind: "scenario", region: "liman", title: "Okul kermesi",
    prompt: "Sınıfça okul için bir kermes düzenliyorsunuz. Hangi görevi alırdın?",
    options: [
      { text: "Tezgâhları kurmak", dim: "R" },
      { text: "Hangi yiyeceklerin daha çok satılacağını araştırmak", dim: "I" },
      { text: "Kermes afişini tasarlamak", dim: "A" },
      { text: "Gelenleri karşılayıp yardım etmek", dim: "S" },
      { text: "Kermesi yönetip görevleri dağıtmak", dim: "E" },
      { text: "Satışları ve parayı kaydetmek", dim: "C" },
    ],
  },
  {
    kind: "order", region: "fener", title: "Fener bekçisinin akşamı", perfDim: "C",
    prompt: "Fener bekçisi her akşam aynı işleri yapar. Adımları doğru sıraya koy.",
    steps: ["Fenerin merdivenlerini çık", "Lambanın camını sil", "Lambayı yak", "Saati deftere yaz"],
  },
];

export const activityByRegion = (id: string) => ACTIVITIES.find((a) => a.region === id)!;

// ---------------------------------------------------------------- meslekler
export interface Job {
  id: string;
  name: string;
  riasec: Record<Dim, number>; // örnek değerler (0-1)
  what: string;
  skills: string[];
  day: string;
  tryIt: string[];
  lessons: string;
}

const P = (R: number, I: number, A: number, S: number, E: number, C: number) => ({ R, I, A, S, E, C });

export const JOBS: Job[] = [
  {
    id: "veteriner", name: "Veteriner hekim", riasec: P(0.7, 0.9, 0.2, 0.6, 0.3, 0.4),
    what: "Hayvanların doktorudur. Hasta hayvanları muayene eder, iyileştirir ve aşılarla onları hastalıklardan korur.",
    skills: ["Dikkatli gözlem", "Sabır", "Elleriyle hassas çalışma", "Hayvan sevgisi"],
    day: "Sabah bir kedinin aşısını yapar, öğlen bir köpeğin kırık bacağını sarar, akşamüstü bir çiftliğe gidip inekleri muayene eder.",
    tryIt: ["Evcil bir hayvanın bir hafta boyunca ne yediğini ve nasıl uyuduğunu not al", "Bir hayvan barınağını ailenle ziyaret et"],
    lessons: "Fen bilimleri ve özellikle canlılar konusu bu meslekte çok işe yarar.",
  },
  {
    id: "arkeolog", name: "Arkeolog", riasec: P(0.6, 0.9, 0.6, 0.3, 0.2, 0.4),
    what: "Toprağın altında kalmış eski şehirleri ve eşyaları bulur, inceler ve geçmişte insanların nasıl yaşadığını anlamaya çalışır.",
    skills: ["Sabır", "Merak", "Ayrıntıları fark etme", "Not tutma"],
    day: "Kazı alanında küçük fırçalarla toprağı temizler, bulduğu bir çanak parçasının fotoğrafını çeker ve nereden çıktığını deftere yazar.",
    tryIt: ["Ailenle bir müzeyi gez ve en eski eşyayı bul", "Bahçede bir alanı fırçayla kazıp bulduklarının listesini çıkar"],
    lessons: "Sosyal bilgiler, tarih ve fen bilimleri bu meslekte işe yarar.",
  },
  {
    id: "elektrikci", name: "Elektrikçi", riasec: P(0.9, 0.5, 0.1, 0.3, 0.3, 0.6),
    what: "Evlere, okullara ve binalara elektrik tesisatı kurar, bozulan kabloları ve prizleri güvenle onarır.",
    skills: ["Elleriyle çalışma", "Güvenlik kurallarına uyma", "Sorun bulma", "Plan okuma"],
    day: "Yeni yapılan bir evin kablolarını döşer, sonra bir okulda yanmayan lambaların nedenini bulup onarır.",
    tryIt: ["Bir yetişkinle birlikte pil, ampul ve kabloyla basit bir devre kur", "Evindeki prizleri ve sigorta kutusunu bir yetişkinle incele"],
    lessons: "Matematik ve fen bilimlerinde elektrik konusu bu meslekte işe yarar.",
  },
  {
    id: "mimar", name: "Mimar", riasec: P(0.6, 0.7, 0.9, 0.3, 0.5, 0.4),
    what: "Evlerin, okulların ve parkların nasıl görüneceğini ve nasıl kullanılacağını tasarlar, çizimlerini yapar.",
    skills: ["Çizim", "Hayal gücü", "Ölçme ve hesaplama", "İnsanları dinleme"],
    day: "Bir kütüphanenin planını çizer, ailelerle yeni evlerini konuşur, inşaat alanına gidip çalışmaları kontrol eder.",
    tryIt: ["Hayalindeki odanın planını kareli kâğıda çiz", "Kartondan küçük bir ev maketi yap"],
    lessons: "Matematik, görsel sanatlar ve teknoloji tasarım bu meslekte işe yarar.",
  },
  {
    id: "grafik", name: "Grafik tasarımcı", riasec: P(0.3, 0.4, 0.95, 0.3, 0.6, 0.4),
    what: "Afişleri, kitap kapaklarını, logoları ve uygulama ekranlarını renkler, resimler ve yazılarla tasarlar.",
    skills: ["Renkleri uyumlu kullanma", "Hayal gücü", "Bilgisayarda çizim", "Fikir anlatma"],
    day: "Bir çocuk kitabının kapağını çizer, bir şirketle yeni logosunu konuşur ve afişin renklerini düzenler.",
    tryIt: ["Okulundaki bir etkinlik için afiş tasarla", "Sevdiğin bir kitaba yeni bir kapak çiz"],
    lessons: "Görsel sanatlar ve bilişim teknolojileri bu meslekte işe yarar.",
  },
  {
    id: "ogretmen", name: "Sınıf öğretmeni", riasec: P(0.2, 0.4, 0.6, 0.95, 0.5, 0.4),
    what: "Çocuklara okuma, yazma, matematik ve hayatı öğretir; her öğrencinin kendi hızında öğrenmesine yardım eder.",
    skills: ["Anlatma", "Sabır", "Dinleme", "Planlama"],
    day: "Sabah okuma dersi verir, öğlen bir deney yaptırır, akşamüstü ertesi günün derslerini hazırlar.",
    tryIt: ["Küçük kardeşine ya da bir arkadaşına sevdiğin bir konuyu anlat", "Bir oyunun kurallarını herkesin anlayacağı biçimde yaz"],
    lessons: "Türkçe ve bütün dersler bu meslekte işe yarar; en önemlisi insanlarla iletişim kurmaktır.",
  },
  {
    id: "hemsire", name: "Hemşire", riasec: P(0.5, 0.6, 0.2, 0.95, 0.3, 0.5),
    what: "Hastanede ve sağlık merkezlerinde hastaların bakımını yapar, ilaçlarını verir ve iyileşmelerine yardım eder.",
    skills: ["Yardımseverlik", "Dikkat", "Sakin kalabilme", "Ekip çalışması"],
    day: "Hastaların ateşini ölçer, ilaçlarını zamanında verir, doktorla birlikte hastaları ziyaret eder.",
    tryIt: ["İlk yardım çantasında neler olduğunu bir yetişkinle incele", "Hasta bir aile büyüğüne nasıl yardım edebileceğini düşün"],
    lessons: "Fen bilimlerinde insan vücudu konusu bu meslekte işe yarar.",
  },
  {
    id: "pazarlama", name: "Pazarlama uzmanı", riasec: P(0.2, 0.5, 0.6, 0.5, 0.95, 0.5),
    what: "Bir ürünü ya da fikri insanlara tanıtmanın yollarını bulur; reklamlar ve kampanyalar planlar.",
    skills: ["İkna etme", "Yaratıcılık", "İnsanları anlama", "Ekibe öncülük etme"],
    day: "Ekibiyle yeni bir oyuncak için reklam fikirleri konuşur, kampanyanın bütçesini planlar ve sonuçları inceler.",
    tryIt: ["Sevdiğin bir kitabı arkadaşlarına tanıtan bir kısa konuşma hazırla", "Sınıf kermesi için bir duyuru planla"],
    lessons: "Türkçe, matematik ve görsel sanatlar bu meslekte işe yarar.",
  },
  {
    id: "avukat", name: "Avukat", riasec: P(0.1, 0.7, 0.4, 0.5, 0.9, 0.6),
    what: "İnsanların haklarını korur; yasaları inceler ve mahkemede insanları savunur.",
    skills: ["Konuşma ve tartışma", "Çok okuma", "Mantıklı düşünme", "Dikkatli dinleme"],
    day: "Sabah dosyalarını okur, öğlen mahkemede savunma yapar, akşamüstü yardım isteyen birini dinler.",
    tryIt: ["Sınıfta bir konu için iki tarafın görüşlerini yazıp karşılaştır", "Okulunun kurallarını oku ve neden konulduklarını düşün"],
    lessons: "Türkçe ve sosyal bilgiler bu meslekte işe yarar.",
  },
  {
    id: "muhasebeci", name: "Muhasebeci", riasec: P(0.1, 0.5, 0.1, 0.3, 0.6, 0.95),
    what: "Bir şirketin ya da kişinin gelirlerini ve giderlerini düzenli olarak kaydeder, hesaplarını kontrol eder.",
    skills: ["Düzenli çalışma", "Hesaplama", "Dikkat", "Kayıt tutma"],
    day: "Şirketin bu ayki harcamalarını tabloya işler, faturaları kontrol eder ve yöneticiye bir rapor hazırlar.",
    tryIt: ["Bir ay boyunca harçlığını nereye harcadığını bir tabloya yaz", "Ailenle market alışverişinin hesabını yap"],
    lessons: "Matematik bu meslekte en çok işe yarayan derstir.",
  },
  {
    id: "akter", name: "Aktüer", riasec: P(0.1, 0.85, 0.1, 0.2, 0.5, 0.9),
    what: "Matematik ve istatistik kullanarak gelecekte olabilecek durumların olasılığını hesaplar; sigorta şirketlerine yol gösterir.",
    skills: ["Matematik", "Mantıklı düşünme", "Bilgisayar kullanma", "Dikkat"],
    day: "Bilgisayarda büyük sayı tablolarını inceler, olasılıkları hesaplar ve sonuçları ekibine anlatır.",
    tryIt: ["Bir zarı 30 kez atıp her sayının kaç kez geldiğini say", "Bir hafta boyunca hava durumunu kaydedip tahmin yapmayı dene"],
    lessons: "Matematik, özellikle olasılık konusu bu meslekte işe yarar.",
  },
  {
    id: "cevre", name: "Çevre mühendisi", riasec: P(0.7, 0.85, 0.3, 0.4, 0.4, 0.5),
    what: "Suyu, havayı ve toprağı temiz tutmak için çözümler bulur; atıkların doğaya zarar vermesini önler.",
    skills: ["Problem çözme", "Doğayı gözlemleme", "Ölçüm yapma", "Plan hazırlama"],
    day: "Bir dereden su örneği alıp inceler, bir fabrikanın atık sistemini kontrol eder ve geri dönüşüm için plan hazırlar.",
    tryIt: ["Evde bir hafta boyunca hangi atıkların çıktığını kaydet", "Okulda geri dönüşüm kutuları için bir plan hazırla"],
    lessons: "Fen bilimleri ve matematik bu meslekte işe yarar.",
  },
  {
    id: "asci", name: "Aşçı (şef)", riasec: P(0.8, 0.3, 0.6, 0.4, 0.7, 0.4),
    what: "Restoranlarda yemek hazırlar, yeni tarifler yaratır ve mutfaktaki ekibi yönetir.",
    skills: ["Elleriyle çalışma", "Yaratıcılık", "Hızlı karar verme", "Ekibe öncülük etme"],
    day: "Sabah taze malzemeleri seçer, öğlen yoğun mutfakta ekibine görev dağıtır, akşam yeni bir tatlı tarifi dener.",
    tryIt: ["Bir yetişkinle birlikte basit bir tarif dene", "Kendi sandviç tarifini yaz ve çiz"],
    lessons: "Fen bilimleri (besinler) ve matematik (ölçüler) bu meslekte işe yarar.",
  },
  {
    id: "kutuphaneci", name: "Kütüphaneci", riasec: P(0.2, 0.5, 0.6, 0.6, 0.3, 0.85),
    what: "Kitapları ve belgeleri düzenler, insanların aradıkları bilgiye ulaşmasına yardım eder.",
    skills: ["Düzenleme", "Okuma sevgisi", "Yardımseverlik", "Bilgiyi bulma"],
    day: "Yeni gelen kitapları kaydedip raflara yerleştirir, bir öğrencinin ödev için kaynak bulmasına yardım eder ve okuma saati düzenler.",
    tryIt: ["Evdeki kitaplarını kendi seçtiğin bir düzene göre sırala", "Okul kütüphanesinde bir kitabın yerini katalogdan bul"],
    lessons: "Türkçe ve bütün derslerde merak bu meslekte işe yarar.",
  },
];

export const jobById = (id: string) => JOBS.find((j) => j.id === id);

/** Karşılama ekranındaki takma ad avatarları */
export const AVATARS = ["#E46F3C", "#2F9466", "#9B56C9", "#E8A21E", "#D9435A", "#3577C2"];
