import { useEffect, useMemo, useRef, useState } from "react";
import {
  ACTIVITIES, AVATARS, Activity, DIMS, Dim, JOBS, REGIONS, activityByRegion, jobById, regionByDim, regionById,
} from "./data";
import { ActivityResult, Results, SUGGESTED_QUESTIONS, answer, computeProfile, recommend } from "./engine";
import { IslandArt, Leaf, PictureIcon, RegionIcon, Stamp } from "./icons";

// ------------------------------------------------------------------ durum
interface State { name: string; avatar: string; results: Results; visited: string[] }
const KEY = "kesif-adasi-taslak";
const EMPTY: State = { name: "", avatar: AVATARS[0], results: {}, visited: [] };

function load(): State {
  try { const s = localStorage.getItem(KEY); return s ? { ...EMPTY, ...JSON.parse(s) } : EMPTY; } catch { return EMPTY; }
}
function save(s: State) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* tarayıcı izin vermezse bellekte kalır */ } }

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash.slice(1) || "/");
  useEffect(() => {
    const f = () => { setHash(window.location.hash.slice(1) || "/"); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return hash;
}
const go = (path: string) => { window.location.hash = path; };

// ------------------------------------------------------------------ tasarım notları (danışman için)
const NOTES: Record<string, string> = {
  "/": "Kayıt yok: çocuk yalnızca takma ad ve renk seçer. Ad, e-posta, okul gibi kişisel veri istenmez.",
  harita: "Altı bölge RIASEC'in altı boyutuna karşılık gelir, ama çocuğa boyut adı gösterilmez. Sıra serbesttir; her bölge bir etkinlik ve bir mühür içerir.",
  etkinlik: "Senaryo ve görsel seçimler ilgi verisidir (doğru/yanlış yok). Gruplama ve sıralama görevlerinde doğruluk, süre ve deneme sayısı performans göstergesi olarak kaydedilir.",
  oneriler: "Gerçek sistemde profil Model A ile, öneri listesi kosinüs benzerliği + MMR (λ = 0,7) ile, gerekçe cümlesi Model B ile üretilir. Taslakta aynı akış basit sayımla gösterilir.",
  meslekler: "Meslek kartları O*NET ilgi profillerine bağlı doğrulanmış içerikten gelir. Renk şeritleri mesleğin en baskın iki bölgesini gösterir.",
  meslek: "Kariyer rehberi yalnızca doğrulanmış meslek bilgisinden cevap verir (RAG). Kaynakta olmayan sorularda uydurmaz, öğretmene ya da aileye yönlendirir.",
  pasaport: "Gelişim raporu: hangi bölgelerin gezildiği, ilgi dağılımı ve önerilerin geçmişi. Puan ya da sıralama gösterilmez.",
};

export default function App() {
  const [state, setState] = useState<State>(load);
  const [noteOpen, setNoteOpen] = useState(false);
  const hash = useHash();
  const update = (s: Partial<State>) => setState((prev) => { const n = { ...prev, ...s }; save(n); return n; });

  const parts = hash.split("/").filter(Boolean);
  const route = parts[0] ?? "/";
  const started = !!state.name;

  useEffect(() => { setNoteOpen(false); }, [hash]);
  useEffect(() => { if (!started && route !== "/") go("/"); }, [started, route]);

  let screen: JSX.Element;
  if (!started || route === "/") screen = <Welcome state={state} onStart={(name, avatar) => { update({ name, avatar }); go("/harita"); }} />;
  else if (route === "etkinlik" && parts[1]) screen = (
    <ActivityScreen key={parts[1]} regionId={parts[1]} onDone={(r) => update({ results: { ...state.results, [parts[1]]: r } })} />
  );
  else if (route === "oneriler") screen = <Recommendations results={state.results} />;
  else if (route === "meslekler") screen = <Library />;
  else if (route === "meslek" && parts[1]) screen = <JobDetail key={parts[1]} id={parts[1]} />;
  else if (route === "pasaport") screen = <Passport state={state} onReset={() => { update({ ...EMPTY }); go("/"); }} />;
  else screen = <MapScreen results={state.results} />;

  const noteKey = !started ? "/" : route === "/" ? "/" : NOTES[route] ? route : "harita";

  return (
    <div className="app">
      {started && route !== "/" && <TopBar state={state} route={route} />}
      <main className="main">{screen}</main>
      <button className="note-toggle" onClick={() => setNoteOpen((v) => !v)} aria-expanded={noteOpen}>
        {noteOpen ? "Notu kapat" : "Tasarım notu"}
      </button>
      {noteOpen && (
        <aside className="note" role="note">
          <strong>Bu ekran neden böyle?</strong>
          <p>{NOTES[noteKey]}</p>
          <p className="note-small">Bu bir arayüz taslağıdır; meslekler ve sonuçlar örnek veridir.</p>
        </aside>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ üst çubuk
function TopBar({ state, route }: { state: State; route: string }) {
  const done = Object.keys(state.results).length;
  const links: [string, string][] = [["harita", "Ada haritası"], ["oneriler", "Önerilerim"], ["meslekler", "Meslekler"], ["pasaport", "Pasaportum"]];
  const active = route === "etkinlik" ? "harita" : route === "meslek" ? "meslekler" : route;
  return (
    <header className="topbar">
      <a className="brand" href="#/harita">
        <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#2C8DB8" /><path d="M5 20c4-7 9-10 14-9s7 4 8 9z" fill="#F5E2B0" /><path d="M15 12V5l6 3-6 2" fill="#F2605A" /></svg>
        <span>Keşif Adası</span>
      </a>
      <nav aria-label="Ana menü">
        {links.map(([p, l]) => (
          <a key={p} href={`#/${p}`} className={active === p ? "on" : ""} aria-current={active === p ? "page" : undefined}>{l}</a>
        ))}
      </nav>
      <div className="me" title={`${done} mühür`}>
        <span className="avatar" style={{ background: state.avatar }}>{state.name.slice(0, 1).toLocaleUpperCase("tr")}</span>
        <span className="me-name">{state.name}</span>
      </div>
    </header>
  );
}

// ------------------------------------------------------------------ karşılama
function Welcome({ state, onStart }: { state: State; onStart: (n: string, a: string) => void }) {
  const [name, setName] = useState(state.name);
  const [avatar, setAvatar] = useState(state.avatar);
  const ok = name.trim().length >= 2;
  return (
    <section className="welcome">
      <div className="welcome-sea"><IslandArt /></div>
      <div className="welcome-card">
        <h1>Keşif Adası</h1>
        <p className="lead">Adada altı bölge var. Her bölgede küçük bir etkinlik seni bekliyor. Gezdikçe neleri sevdiğini birlikte keşfedeceğiz.</p>
        <form onSubmit={(e) => { e.preventDefault(); if (ok) onStart(name.trim(), avatar); }}>
          <label htmlFor="nick">Adada sana ne diyelim?</label>
          <input id="nick" value={name} maxLength={16} placeholder="Bir takma ad yaz" autoComplete="off" onChange={(e) => setName(e.target.value)} />
          <p className="hint">Gerçek adını yazmana gerek yok.</p>
          <fieldset className="avatars">
            <legend>Rengini seç</legend>
            {AVATARS.map((c) => (
              <button type="button" key={c} className={c === avatar ? "on" : ""} style={{ background: c }} onClick={() => setAvatar(c)} aria-label={`Renk ${c}`} aria-pressed={c === avatar}>
                {name.trim().slice(0, 1).toLocaleUpperCase("tr")}
              </button>
            ))}
          </fieldset>
          <button className="btn big" disabled={!ok}>Adaya çık</button>
        </form>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ harita
function MapScreen({ results }: { results: Results }) {
  const done = REGIONS.filter((r) => results[r.id]).length;
  return (
    <section className="map-screen">
      <div className="map-head">
        <h1>Ada haritası</h1>
        <p>{done === 0 ? "İstediğin bölgeden başla. Sıra senin." : done < 6 ? `${done} bölgeyi gezdin. ${6 - done} bölge daha var.` : "Bütün adayı gezdin! Önerilerine bakabilirsin."}</p>
        <div className="progress" aria-label={`6 bölgeden ${done} tanesi tamamlandı`}>
          {REGIONS.map((r) => <span key={r.id} style={{ background: results[r.id] ? r.color : undefined }} />)}
        </div>
      </div>
      <div className="map">
        <IslandArt />
        {REGIONS.map((r) => {
          const isDone = !!results[r.id];
          return (
            <button key={r.id} className={`pin ${isDone ? "done" : ""}`} style={{ left: `${r.x}%`, top: `${r.y}%`, ["--c" as string]: r.color }} onClick={() => go(`/etkinlik/${r.id}`)}>
              <span className="pin-dot" aria-hidden="true"><RegionIcon id={r.id} />{isDone && <span className="pin-check">✓</span>}</span>
              <span className="pin-label">{r.name}<small>{r.tagline}</small></span>
            </button>
          );
        })}
      </div>
      {done >= 3 && (
        <div className="map-cta">
          <p>{done < 6 ? "Önerilerin hazırlanmaya başladı. Ne kadar çok bölge gezersen o kadar sana göre olur." : "Altı mühürün tamam."}</p>
          <a className="btn" href="#/oneriler">Önerilerime bak</a>
        </div>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ etkinlik
function ActivityScreen({ regionId, onDone }: { regionId: string; onDone: (r: ActivityResult) => void }) {
  const region = regionById(regionId);
  const activity = activityByRegion(regionId);
  const [finished, setFinished] = useState(false);
  const finish = (r: ActivityResult) => { onDone(r); setFinished(true); };
  const idx = ACTIVITIES.indexOf(activity);

  return (
    <section className="activity" style={{ ["--c" as string]: region.color }}>
      <a className="back" href="#/harita">Haritaya dön</a>
      <div className="activity-head">
        <span className="region-chip"><RegionIcon id={region.id} />{region.name}</span>
        <h1>{activity.title}</h1>
        <p className="prompt">{activity.prompt}</p>
      </div>
      {finished ? <Reward regionId={regionId} next={ACTIVITIES[(idx + 1) % ACTIVITIES.length].region} />
        : activity.kind === "scenario" ? <Scenario a={activity} onDone={finish} />
        : activity.kind === "pictures" ? <Pictures a={activity} onDone={finish} />
        : activity.kind === "sort" ? <SortTask a={activity} onDone={finish} />
        : <OrderTask a={activity} onDone={finish} />}
    </section>
  );
}

function Scenario({ a, onDone }: { a: Extract<Activity, { kind: "scenario" }>; onDone: (r: ActivityResult) => void }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <>
      <div className="choices" role="radiogroup">
        {a.options.map((o, i) => (
          <button key={i} role="radio" aria-checked={pick === i} className={`choice ${pick === i ? "on" : ""}`} onClick={() => setPick(i)}>
            {o.text}
          </button>
        ))}
      </div>
      <p className="soft">Burada doğru ya da yanlış cevap yok. En çok hangisini isterdin?</p>
      <button className="btn" disabled={pick === null} onClick={() => pick !== null && onDone({ kind: "scenario", choice: a.options[pick].dim })}>Bunu seçiyorum</button>
    </>
  );
}

function Pictures({ a, onDone }: { a: Extract<Activity, { kind: "pictures" }>; onDone: (r: ActivityResult) => void }) {
  const [picks, setPicks] = useState<number[]>([]);
  const toggle = (i: number) => setPicks((p) => (p.includes(i) ? p.filter((x) => x !== i) : p.length < a.pick ? [...p, i] : [p[1], i]));
  return (
    <>
      <div className="pictures">
        {a.options.map((o, i) => (
          <button key={i} className={`picture ${picks.includes(i) ? "on" : ""}`} aria-pressed={picks.includes(i)} onClick={() => toggle(i)}>
            <PictureIcon name={o.icon} />
            <span>{o.text}</span>
          </button>
        ))}
      </div>
      <p className="soft">{picks.length < a.pick ? `${a.pick - picks.length} tane daha seç.` : "Hazırsın!"}</p>
      <button className="btn" disabled={picks.length !== a.pick} onClick={() => onDone({ kind: "pictures", choices: picks.map((i) => a.options[i].dim) })}>Seçimlerim bunlar</button>
    </>
  );
}

function SortTask({ a, onDone }: { a: Extract<Activity, { kind: "sort" }>; onDone: (r: ActivityResult) => void }) {
  const start = useRef(Date.now());
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [held, setHeld] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState<Set<number>>(new Set());
  const [attempts, setAttempts] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const left = a.items.map((_, i) => i).filter((i) => placed[i] === undefined);

  const drop = (g: number) => {
    if (held === null) return;
    setAttempts((n) => n + 1);
    if (a.items[held].group === g) { setPlaced((p) => ({ ...p, [held]: g })); setHeld(null); }
    else { setMistakes((m) => new Set(m).add(held)); setShake(g); setTimeout(() => setShake(null), 400); }
  };
  const complete = left.length === 0;
  return (
    <>
      <p className="soft">Önce bir yaprağa, sonra koyacağın sepete dokun.</p>
      <div className="tray" aria-label="Yerleştirilecek yapraklar">
        {left.map((i) => (
          <button key={i} className={`leaf ${held === i ? "on" : ""}`} aria-pressed={held === i} onClick={() => setHeld(i)}>
            <Leaf shape={a.items[i].shape} /><span>{a.items[i].label}</span>
          </button>
        ))}
        {complete && <p className="tray-done">Bütün yapraklar yerinde!</p>}
      </div>
      <div className="baskets">
        {a.groups.map((g, gi) => (
          <button key={g} className={`basket ${shake === gi ? "shake" : ""} ${held !== null ? "ready" : ""}`} onClick={() => drop(gi)} disabled={held === null}>
            <strong>{g}</strong>
            <span className="basket-items">
              {a.items.map((it, i) => placed[i] === gi && <span key={i} className="mini-leaf">{it.label}</span>)}
            </span>
          </button>
        ))}
      </div>
      {shake !== null && <p className="soft" role="status">Bu yaprak o sepete uymadı. Yapraklarının şekline bir daha bak.</p>}
      <button className="btn" disabled={!complete} onClick={() => onDone({
        kind: "sort", accuracy: (a.items.length - mistakes.size) / a.items.length,
        seconds: Math.max(1, Math.round((Date.now() - start.current) / 1000)), attempts,
      })}>Bitirdim</button>
    </>
  );
}

function OrderTask({ a, onDone }: { a: Extract<Activity, { kind: "order" }>; onDone: (r: ActivityResult) => void }) {
  const start = useRef(Date.now());
  const shuffled = useMemo(() => [2, 0, 3, 1].map((i) => i % a.steps.length), [a.steps.length]);
  const [seq, setSeq] = useState<number[]>([]);
  const [checks, setChecks] = useState(0);
  const [firstAccuracy, setFirstAccuracy] = useState<number | null>(null);
  const [wrong, setWrong] = useState<boolean[] | null>(null);

  const check = () => {
    const correct = seq.map((s, i) => s === i);
    const acc = correct.filter(Boolean).length / a.steps.length;
    setChecks((n) => n + 1);
    const fa = firstAccuracy ?? acc;
    if (firstAccuracy === null) setFirstAccuracy(acc);
    if (acc === 1) onDone({ kind: "order", accuracy: fa, seconds: Math.max(1, Math.round((Date.now() - start.current) / 1000)), attempts: checks + 1 });
    else { const k = correct.indexOf(false); setWrong(correct.map((c) => !c)); setSeq(seq.slice(0, k)); }
  };
  return (
    <>
      <ol className="slots">
        {a.steps.map((_, i) => (
          <li key={i} className={seq[i] !== undefined ? "filled" : ""}>
            <span className="slot-n">{i + 1}</span>
            {seq[i] !== undefined ? <button className="slot-step" onClick={() => setSeq(seq.slice(0, i))} title="Geri al">{a.steps[seq[i]]}</button> : <span className="slot-empty">…</span>}
          </li>
        ))}
      </ol>
      <div className="steps-pool">
        {shuffled.filter((s) => !seq.includes(s)).map((s) => (
          <button key={s} className="choice" onClick={() => { setSeq([...seq, s]); setWrong(null); }}>{a.steps[s]}</button>
        ))}
      </div>
      {wrong && <p className="soft" role="status">Baştaki doğru adımlar yerinde kaldı. Kalanları bir daha dene.</p>}
      <button className="btn" disabled={seq.length !== a.steps.length} onClick={check}>Sırayı kontrol et</button>
    </>
  );
}

function Reward({ regionId, next }: { regionId: string; next: string }) {
  const r = regionById(regionId);
  return (
    <div className="reward">
      <div className="reward-stamp"><Stamp color={r.color} label={r.name} done /></div>
      <h2>{r.name} mührünü kazandın!</h2>
      <p>Pasaportuna eklendi.</p>
      <div className="row">
        <a className="btn" href="#/harita">Haritaya dön</a>
        <a className="btn ghost" href={`#/etkinlik/${next}`}>Sıradaki bölge: {regionById(next).name}</a>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ öneriler
function Recommendations({ results }: { results: Results }) {
  const done = Object.keys(results).length;
  const profile = useMemo(() => computeProfile(results), [results]);
  const recs = useMemo(() => recommend(profile), [profile]);
  if (done < 3) return (
    <section className="empty">
      <h1>Önerilerim</h1>
      <p>Sana uygun meslekleri bulabilmemiz için en az üç bölge gezmen gerekiyor. Şu ana kadar {done} bölge gezdin.</p>
      <a className="btn" href="#/harita">Haritaya git</a>
    </section>
  );
  return (
    <section className="recs">
      <h1>Senin için seçtiğimiz meslekler</h1>
      <p className="lead">Bunlar kesin cevaplar değil, denemeye değer fikirler. Merak ettiğine dokun, daha fazlasını öğren.</p>
      {done < 6 && <p className="soft">{6 - done} bölge daha gezersen öneriler sana daha çok benzeyecek.</p>}
      <ol className="rec-list">
        {recs.map((r) => {
          const top = DIMS.slice().sort((a, b) => r.job.riasec[b] - r.job.riasec[a]).slice(0, 2).map(regionByDim);
          return (
            <li key={r.job.id}>
              <a className="rec" href={`#/meslek/${r.job.id}`}>
                <span className="rec-bands" aria-hidden="true">{top.map((t) => <span key={t.id} style={{ background: t.color }} />)}</span>
                <span className="rec-body">
                  <span className="rec-title">{r.job.name}{r.newArea && <em className="tag">Yeni bir alan</em>}</span>
                  <span className="rec-reason">{r.reason}</span>
                </span>
                <span className="rec-go" aria-hidden="true">›</span>
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// ------------------------------------------------------------------ meslek kütüphanesi
function Library() {
  const [filter, setFilter] = useState<Dim | null>(null);
  const list = filter ? JOBS.filter((j) => DIMS.slice().sort((a, b) => j.riasec[b] - j.riasec[a]).slice(0, 2).includes(filter)) : JOBS;
  return (
    <section className="library">
      <h1>Meslek kütüphanesi</h1>
      <p className="lead">Bir bölge seç, o bölgeyle ilgili meslekleri gör.</p>
      <div className="filters" role="group" aria-label="Bölgeye göre süz">
        <button className={filter === null ? "on" : ""} onClick={() => setFilter(null)}>Hepsi</button>
        {REGIONS.map((r) => (
          <button key={r.id} className={filter === r.dim ? "on" : ""} style={{ ["--c" as string]: r.color }} onClick={() => setFilter(r.dim)}>{r.name}</button>
        ))}
      </div>
      <ul className="job-grid">
        {list.map((j) => {
          const top = DIMS.slice().sort((a, b) => j.riasec[b] - j.riasec[a]).slice(0, 2).map(regionByDim);
          return (
            <li key={j.id}>
              <a href={`#/meslek/${j.id}`} className="job-card">
                <span className="job-bands" aria-hidden="true">{top.map((t) => <span key={t.id} style={{ background: t.color }} />)}</span>
                <strong>{j.name}</strong>
                <span>{j.what.split(". ")[0]}.</span>
                <small>{top.map((t) => t.name).join(", ")}</small>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function JobDetail({ id }: { id: string }) {
  const job = jobById(id);
  const [chat, setChat] = useState<{ who: "me" | "guide"; text: string; source?: string | null }[]>([]);
  const [q, setQ] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [chat]);
  if (!job) return <section className="empty"><h1>Bu meslek bulunamadı</h1><a className="btn" href="#/meslekler">Kütüphaneye dön</a></section>;
  const top = DIMS.slice().sort((a, b) => job.riasec[b] - job.riasec[a]).slice(0, 2).map(regionByDim);
  const ask = (text: string) => {
    if (!text.trim()) return;
    const a = answer(job, text);
    setChat((c) => [...c, { who: "me", text }, { who: "guide", text: a.text, source: a.source }]);
    setQ("");
  };
  return (
    <section className="job">
      <a className="back" href="#/meslekler">Kütüphaneye dön</a>
      <div className="job-layout">
        <article className="job-info">
          <span className="job-bands wide" aria-hidden="true">{top.map((t) => <span key={t.id} style={{ background: t.color }} />)}</span>
          <h1>{job.name}</h1>
          <p className="lead">{job.what}</p>
          <h2>Bir günü</h2>
          <p>{job.day}</p>
          <h2>Hangi becerileri kullanır?</h2>
          <ul className="pills">{job.skills.map((s) => <li key={s}>{s}</li>)}</ul>
          <h2>Tanımak için deneyebileceklerin</h2>
          <ul className="tries">{job.tryIt.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="soft">Bu meslek en çok {top.map((t) => t.name).join(" ve ")} ile ilgili.</p>
        </article>
        <aside className="guide" aria-label="Kariyer rehberi">
          <h2>Kariyer rehberine sor</h2>
          <div className="chat" ref={logRef} aria-live="polite">
            <div className="bubble guide">Merhaba! {job.name} hakkında merak ettiğin bir şey var mı?</div>
            {chat.map((m, i) => (
              <div key={i} className={`bubble ${m.who}`}>
                {m.text}
                {m.who === "guide" && m.source && <small className="src">Kaynak: meslek kartı, “{m.source}”</small>}
              </div>
            ))}
          </div>
          <div className="suggest">{SUGGESTED_QUESTIONS.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>
          <form className="ask" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
            <label htmlFor="q" className="sr">Sorunu yaz</label>
            <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Sorunu yaz" autoComplete="off" />
            <button className="btn small" disabled={!q.trim()}>Sor</button>
          </form>
        </aside>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ pasaport
function Passport({ state, onReset }: { state: State; onReset: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const profile = useMemo(() => computeProfile(state.results), [state.results]);
  const recs = useMemo(() => (Object.keys(state.results).length >= 3 ? recommend(profile) : []), [profile, state.results]);
  const done = REGIONS.filter((r) => state.results[r.id]);
  const max = Math.max(...DIMS.map((d) => profile.scores[d]), 0.0001);
  const perf = ACTIVITIES.filter((a) => a.kind === "sort" || a.kind === "order").map((a) => ({ a, r: state.results[a.region] }));
  return (
    <section className="passport">
      <div className="pass-cover">
        <span className="avatar xl" style={{ background: state.avatar }}>{state.name.slice(0, 1).toLocaleUpperCase("tr")}</span>
        <div>
          <h1>{state.name}'in keşif pasaportu</h1>
          <p>{done.length} / 6 mühür</p>
        </div>
      </div>
      <div className="stamps">
        {REGIONS.map((r) => (
          <a key={r.id} href={`#/etkinlik/${r.id}`} className="stamp-cell"><Stamp color={r.color} label={r.name} done={!!state.results[r.id]} /></a>
        ))}
      </div>
      <div className="pass-grid">
        <div className="pass-panel">
          <h2>Neleri seviyorsun?</h2>
          {done.length === 0 ? <p className="soft">Bölge gezdikçe burası dolacak.</p> : (
            <ul className="bars">
              {DIMS.slice().sort((a, b) => profile.scores[b] - profile.scores[a]).map((d) => {
                const r = regionByDim(d);
                return (
                  <li key={d}>
                    <span className="bar-label">{r.liking.charAt(0).toLocaleUpperCase("tr") + r.liking.slice(1)}</span>
                    <span className="bar"><span style={{ width: `${(profile.scores[d] / max) * 100}%`, background: r.color }} /></span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="pass-panel">
          <h2>Görevlerde neler yaptın?</h2>
          <ul className="perf">
            {perf.map(({ a, r }) => (
              <li key={a.region}>
                <strong>{a.title}</strong>
                {r && (r.kind === "sort" || r.kind === "order")
                  ? <span>{r.accuracy >= 0.75 ? "Çok dikkatliydin!" : "Biraz zorlandın ama sonuna kadar denedin."} {r.seconds} saniyede bitirdin.</span>
                  : <span className="soft">Henüz denemedin.</span>}
              </li>
            ))}
          </ul>
        </div>
        <div className="pass-panel">
          <h2>Önerilen meslekler</h2>
          {recs.length ? <ul className="rec-mini">{recs.map((r) => <li key={r.job.id}><a href={`#/meslek/${r.job.id}`}>{r.job.name}</a></li>)}</ul>
            : <p className="soft">Üç bölge gezince önerilerin burada görünecek.</p>}
        </div>
      </div>
      <div className="pass-foot">
        <p className="soft">Pasaportunu ailene ya da öğretmenine gösterebilirsin. Neleri merak ettiğini birlikte konuşmak keşfin en güzel kısmı.</p>
        {confirm ? (
          <span className="row">
            <span>Bütün mühürler silinecek.</span>
            <button className="btn small danger" onClick={onReset}>Sil ve baştan başla</button>
            <button className="btn ghost small" onClick={() => setConfirm(false)}>Vazgeç</button>
          </span>
        ) : <button className="btn ghost small" onClick={() => setConfirm(true)}>Baştan başla</button>}
      </div>
    </section>
  );
}
