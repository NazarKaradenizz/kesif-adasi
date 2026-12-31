/**
 * Taslaktaki profil ve öneri hesabı.
 *
 * Gerçek sistemde profil Model A (Random Forest) ile, öneri cümleleri Model B ile üretilecek.
 * Burada aynı akışı göstermek için basit bir sayım kullanılır; öneri adımı ise gerçek sistemdeki
 * yöntemin aynısıdır: kişi içi standartlaştırma + kosinüs benzerliği + MMR (λ = 0,7).
 */
import { ACTIVITIES, Dim, DIMS, Job, JOBS, regionByDim, regionById } from "./data";

export type ActivityResult =
  | { kind: "scenario"; choice: Dim }
  | { kind: "pictures"; choices: Dim[] }
  | { kind: "sort" | "order"; accuracy: number; seconds: number; attempts: number };

export type Results = Record<string, ActivityResult>; // bölge id → sonuç

const PERFORMANCE_WEIGHT = 0.2;

export interface Profile {
  scores: Record<Dim, number>;
  sources: Record<Dim, string[]>; // hangi bölgelerdeki seçimler bu boyutu besledi
}

export function computeProfile(results: Results): Profile {
  const counts = Object.fromEntries(DIMS.map((d) => [d, 0])) as Record<Dim, number>;
  const sources = Object.fromEntries(DIMS.map((d) => [d, [] as string[]])) as Record<Dim, string[]>;
  let possible = 0;
  for (const a of ACTIVITIES) {
    const r = results[a.region];
    if (!r) continue;
    const regionName = regionById(a.region).name;
    if (r.kind === "scenario") {
      counts[r.choice] += 1; possible += 1; sources[r.choice].push(regionName);
    } else if (r.kind === "pictures") {
      r.choices.forEach((d) => { counts[d] += 1; sources[d].push(regionName); });
      possible += 1;
    }
  }
  const scores = Object.fromEntries(DIMS.map((d) => [d, possible ? counts[d] / possible : 0])) as Record<Dim, number>;
  for (const a of ACTIVITIES) {
    const r = results[a.region];
    if ((a.kind === "sort" || a.kind === "order") && r && (r.kind === "sort" || r.kind === "order")) {
      scores[a.perfDim] = (1 - PERFORMANCE_WEIGHT) * scores[a.perfDim] + PERFORMANCE_WEIGHT * r.accuracy;
      if (r.accuracy >= 0.75) sources[a.perfDim].push(regionById(a.region).name);
    }
  }
  return { scores, sources };
}

const vec = (r: Record<Dim, number>) => DIMS.map((d) => r[d]);
function ipsative(v: number[]) {
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1;
  return v.map((x) => (x - m) / sd);
}
function cos(a: number[], b: number[]) {
  const dot = a.reduce((s, x, i) => s + x * b[i], 0);
  const na = Math.hypot(...a), nb = Math.hypot(...b);
  return na && nb ? dot / (na * nb) : 0;
}

export interface Recommendation {
  job: Job;
  relevance: number;
  newArea: boolean;
  reasonDims: Dim[];
  reason: string;
}

export function recommend(profile: Profile, k = 5, lambda = 0.7): Recommendation[] {
  const p = ipsative(vec(profile.scores));
  if (p.every((x) => x === 0)) return [];
  const Z = JOBS.map((j) => ipsative(vec(j.riasec)));
  const rel = Z.map((z) => cos(p, z));
  const chosen: number[] = [];
  const rest = JOBS.map((_, i) => i);
  while (rest.length && chosen.length < k) {
    let best = rest[0], bestScore = -Infinity;
    for (const i of rest) {
      const redundancy = chosen.length ? Math.max(...chosen.map((j) => cos(Z[i], Z[j]))) : 0;
      const s = lambda * rel[i] - (1 - lambda) * redundancy;
      if (s > bestScore) { bestScore = s; best = i; }
    }
    chosen.push(best);
    rest.splice(rest.indexOf(best), 1);
  }
  return chosen.map((i) => {
    const contrib = DIMS.map((d, j) => ({ d, c: p[j] * Z[i][j], pos: p[j] > 0 }));
    const reasonDims = contrib.filter((x) => x.c > 0 && x.pos && profile.sources[x.d].length)
      .sort((a, b) => b.c - a.c).slice(0, 2).map((x) => x.d);
    const newArea = rel[i] < 0.3 || reasonDims.length === 0;
    return { job: JOBS[i], relevance: rel[i], newArea, reasonDims, reason: reasonText(JOBS[i], reasonDims, profile, newArea) };
  });
}

function reasonText(job: Job, dims: Dim[], profile: Profile, newArea: boolean) {
  if (newArea) return `${job.name} senin için yeni bir alan. Daha önce düşünmediğin bir şeyi keşfetmek için denemeye değer!`;
  const places = [...new Set(dims.flatMap((d) => profile.sources[d]))].slice(0, 2);
  const likings = dims.map((d) => regionByDim(d).liking).join(" ve ");
  return `${places.join(" ve ")}${locative(places[places.length - 1])} seçimlerinde ${likings} sevdiğin görüldü. ${job.name} olarak da ${job.skills.slice(0, 2).join(" ve ").toLocaleLowerCase("tr")} çok işine yarar.`;
}

/** "Atölye Koyu" → "'ndaki", "Renk Tepesi" → "'ndeki" (büyük ünlü uyumu) */
export function locative(name: string) {
  const v = [...name.toLocaleLowerCase("tr")].reverse().find((c) => "aeıioöuü".includes(c));
  return v && "aıou".includes(v) ? "'ndaki" : "'ndeki";
}

// ---------------------------------------------------------------- kariyer rehberi
export const SUGGESTED_QUESTIONS = [
  "Bu meslekte ne iş yapılır?",
  "Bir günü nasıl geçer?",
  "Hangi derslerde iyi olmalıyım?",
  "Evde nasıl deneyebilirim?",
];

/** Gerçek sistemde: soruya en yakın doğrulanmış meslek parçaları getirilir (RAG), Model B çocuk diline çevirir. */
export function answer(job: Job, q: string): { text: string; source: string | null } {
  const s = q.toLocaleLowerCase("tr");
  if (/ders|okul|çalış/.test(s)) return { text: job.lessons, source: "Hangi dersler işe yarar?" };
  if (/gün|sabah|akşam/.test(s)) return { text: job.day, source: "Bir günü nasıl geçer?" };
  if (/dene|evde|tanı|başla/.test(s)) return { text: "Şunları deneyebilirsin: " + job.tryIt.join("; ") + ".", source: "Tanımak için ne yapabilirim?" };
  if (/beceri|yetenek|iyi ol|gerek/.test(s)) return { text: "Bu meslekte en çok şunlar işe yarar: " + job.skills.join(", ").toLocaleLowerCase("tr") + ".", source: "Hangi becerileri kullanır?" };
  if (/ne iş|ne yap|nedir|ne demek/.test(s)) return { text: job.what, source: "Ne iş yapar?" };
  return { text: "Bunu henüz bilmiyorum. Bu soruyu öğretmenine ya da ailene sorabilirsin. İstersen aşağıdaki sorulardan birini seç.", source: null };
}
