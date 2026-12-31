import { useEffect, useMemo, useState } from "react";
import { api, Dim, Health, ItemsInfo, RecommendResponse } from "./api";

const DIM_COLORS: Record<Dim, string> = {
  R: "#e07a5f", I: "#3d85c6", A: "#a463bf", S: "#4caf7d", E: "#f2a541", C: "#6b7a8f",
};

/**
 * Geliştirici test ekranı: Model A ve öneri motorunu uçtan uca denemek içindir.
 * Çocukların göreceği keşif ekranları İP1'deki senaryolar hazırlandıktan sonra eklenecek.
 */
export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [info, setInfo] = useState<ItemsInfo | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [lam, setLam] = useState(0.7);
  const [result, setResult] = useState<RecommendResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.health().then(setHealth).catch((e) => setError(e.message));
    api.items().then((i) => {
      setInfo(i);
      setAnswers(Object.fromEntries(i.items.map((it) => [it, 3])));
    }).catch(() => {});
  }, []);

  const grouped = useMemo(() => {
    const g: Partial<Record<Dim, string[]>> = {};
    info?.items.forEach((it) => ((g[it[0] as Dim] ??= []).push(it)));
    return g;
  }, [info]);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      setResult(await api.recommend(answers, lam));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <header>
        <h1>Keşif Adası</h1>
        <p className="sub">Geliştirici test ekranı · Model A ve öneri motoru</p>
        <StatusBar health={health} />
      </header>

      {error && <div className="error">{error}</div>}

      {info && (
        <section className="card">
          <h2>Madde yanıtları (1-5)</h2>
          <div className="dims">
            {(Object.keys(grouped) as Dim[]).map((d) => (
              <div key={d} className="dim" style={{ borderColor: DIM_COLORS[d] }}>
                <h3 style={{ color: DIM_COLORS[d] }}>{info.dimensions[d]} ({d})</h3>
                {grouped[d]!.map((it) => (
                  <label key={it} className="item">
                    <span>{it}</span>
                    <input type="range" min={info.scale.min} max={info.scale.max} value={answers[it] ?? 3}
                      onChange={(e) => setAnswers({ ...answers, [it]: Number(e.target.value) })} />
                    <b>{answers[it]}</b>
                  </label>
                ))}
              </div>
            ))}
          </div>
          <div className="controls">
            <label>
              Çeşitlilik ağırlığı λ = {lam.toFixed(1)}
              <input type="range" min={0} max={1} step={0.1} value={lam} onChange={(e) => setLam(Number(e.target.value))} />
            </label>
            <button onClick={submit} disabled={loading}>{loading ? "Hesaplanıyor…" : "Profil ve öneri üret"}</button>
          </div>
        </section>
      )}

      {result && info && (
        <section className="card">
          <h2>Profil</h2>
          <div className="bars">
            {(Object.entries(result.profile.scores) as [Dim, number][]).map(([d, v]) => (
              <div key={d} className="bar">
                <span>{info.dimensions[d]}</span>
                <div className="track"><div className="fill" style={{ width: `${v * 100}%`, background: DIM_COLORS[d] }} /></div>
                <b>{v.toFixed(2)}</b>
              </div>
            ))}
          </div>
          <h2>Öneriler <small>(farklı tip sayısı: {result.diversity})</small></h2>
          <ol className="recs">
            {result.recommendations.map((r) => (
              <li key={r.id}>
                <div><strong>{r.name_tr}</strong> <span className="tag" style={{ background: DIM_COLORS[r.dominant_type] }}>{r.dominant_type}</span></div>
                <p>{r.reason_tr}</p>
                <small>ilgililik {r.relevance.toFixed(2)}</small>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}

function StatusBar({ health }: { health: Health | null }) {
  if (!health) return <p className="status">API'ye bağlanılıyor…</p>;
  return (
    <p className="status">
      API: <b className="ok">çalışıyor</b> · Model: {health.model_loaded ? <b className="ok">{health.model_version}</b> : <b className="bad">yüklenmedi</b>}
      {" "}· Meslek: {health.occupations > 0 ? <b className="ok">{health.occupations}</b> : <b className="bad">yok</b>}
    </p>
  );
}
