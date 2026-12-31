export type Dim = "R" | "I" | "A" | "S" | "E" | "C";

export interface Health { status: string; model_loaded: boolean; model_version: string | null; occupations: number }
export interface ItemsInfo { items: string[]; dimensions: Record<Dim, string>; scale: { min: number; max: number } }
export interface Recommendation {
  id: string; name_tr: string; dominant_type: Dim; relevance: number; reason_dimensions: Dim[]; reason_tr: string;
}
export interface RecommendResponse {
  profile: { scores: Record<Dim, number>; top_types: Dim[] };
  recommendations: Recommendation[];
  diversity: number;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...init });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? `İstek başarısız (${res.status})`);
  }
  return res.json();
}

export const api = {
  health: () => request<Health>("/api/health"),
  items: () => request<ItemsInfo>("/api/model/items"),
  recommend: (answers: Record<string, number>, lam: number) =>
    request<RecommendResponse>("/api/recommend", { method: "POST", body: JSON.stringify({ answers, lam, k: 5 }) }),
};
