"""Model A için sabitler ve eşikler.

Buradaki sayıların tamamı 2209-A araştırma önerisinin Yöntem bölümünden alınmıştır.
Bir değeri değiştirirseniz rapordaki karşılığını da güncelleyin.
"""
from pathlib import Path

# ---- Yollar -------------------------------------------------------------
ROOT = Path(__file__).resolve().parents[2]          # kesif-adasi/
DATA_RAW = ROOT / "data" / "raw"
DATA_PROCESSED = ROOT / "data" / "processed"
MODELS_DIR = ROOT / "models"
REPORTS_DIR = ROOT / "reports"

# Açık RIASEC veri seti (Open-Source Psychometrics Project, 2018).
# Zip'ten çıkan klasördeki data.csv dosyasının beklenen yeri:
RIASEC_CSV = DATA_RAW / "RIASEC_data12Dec2018" / "data.csv"

# ---- RIASEC boyutları ----------------------------------------------------
DIMENSIONS = ["R", "I", "A", "S", "E", "C"]
DIMENSION_NAMES_TR = {
    "R": "Gerçekçi",
    "I": "Araştırmacı",
    "A": "Sanatsal",
    "S": "Sosyal",
    "E": "Girişimci",
    "C": "Geleneksel",
}
ITEMS_PER_DIMENSION = 8                      # veri setinde her boyut için 8 madde
ALL_ITEMS = [f"{d}{i}" for d in DIMENSIONS for i in range(1, ITEMS_PER_DIMENSION + 1)]
LIKERT_MIN, LIKERT_MAX = 1, 5                # 1-5 puanlı Likert; 0 = yanıtsız

# Platformdaki senaryolara karşılık gelen madde sayısı (boyut başına).
# Risk tablosundaki B planı: hedef tutmazsa 4'e çıkarılır (24 madde).
SELECTED_PER_DIMENSION = 3

# ---- Veri temizleme eşikleri (Yöntem 2.4) --------------------------------
MAX_SAME_ANSWER_RUN = 20         # aynı yanıtı art arda >= 20 madde boyunca verenler çıkarılır
MIN_SECONDS_PER_ITEM = 2         # madde başına ort. 2 sn'den kısa (toplam < 96 sn) olanlar çıkarılır
MIN_TOTAL_SECONDS = MIN_SECONDS_PER_ITEM * len(ALL_ITEMS)
AGE_MIN, AGE_MAX = 10, 90        # bu aralığın dışındaki yaşlar geçersiz sayılır
TIME_COLUMN_CANDIDATES = ["testelapse"]   # varsa kullanılır
AGE_COLUMN_CANDIDATES = ["age"]

# ---- Yaş grupları ve örnek ağırlıkları -----------------------------------
# (Yetişkin verisi ile hedef yaş grubu arasındaki uyumsuzluğun ele alınması, adım 2)
AGE_GROUPS = [("18 yaş altı", 10, 17, 3.0), ("18-25", 18, 25, 2.0), ("26 ve üzeri", 26, 90, 1.0)]
UNDER18_MAX_GAP_PP = 5.0         # 18 yaş altı doğruluğu genelden en fazla 5 yüzde puan düşük olmalı

# ---- Sınıf dengesi --------------------------------------------------------
IMBALANCE_RATIO_THRESHOLD = 3.0  # en sık / en seyrek baskın tip oranı 3'ü aşarsa ağırlıklandır

# ---- Bölme ve eğitim -----------------------------------------------------
SPLIT = {"train": 0.70, "val": 0.15, "test": 0.15}
RANDOM_SEED = 42
CV_FOLDS = 5
RF_PARAM_GRID = {
    "n_estimators": [100, 200],
    "max_depth": [None, 16],
    "min_samples_leaf": [5, 20],
}

# ---- Başarı ölçütleri (Hedef 3) ------------------------------------------
TARGETS = {
    "top2_accuracy": 0.75,        # baskın tip ilk iki tahmin içinde
    "mean_pearson_r": 0.80,
    "mean_mae": 0.10,             # 0-1 ölçeğinde
    "min_gain_over_rule_pp": 5.0, # kural tabanlıya göre en az 5 yüzde puan
}
