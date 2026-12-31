/** Taslakta kullanılan basit çizimler (dış görsel dosyası yok). */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function PictureIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
      {name === "tools" && (<g {...S}><rect x="10" y="26" width="44" height="26" rx="4" /><path d="M24 26v-6a8 8 0 0 1 16 0v6M10 36h44" /></g>)}
      {name === "microscope" && (<g {...S}><path d="M26 8l10 6-8 14-10-6z" /><path d="M24 26l-4 7M14 54h36M32 54a14 14 0 0 0 10-24" /><circle cx="36" cy="44" r="3" /></g>)}
      {name === "palette" && (<g {...S}><path d="M32 8C18 8 8 18 8 30s10 24 22 24c4 0 5-3 4-6s1-6 5-6h7c6 0 10-5 10-11C56 18 45 8 32 8z" /><circle cx="22" cy="26" r="3" /><circle cx="32" cy="19" r="3" /><circle cx="43" cy="25" r="3" /></g>)}
      {name === "people" && (<g {...S}><circle cx="22" cy="22" r="7" /><circle cx="44" cy="24" r="6" /><path d="M8 52c0-9 6-16 14-16s14 7 14 16M34 52c1-7 5-12 10-12s9 5 10 12" /></g>)}
      {name === "mic" && (<g {...S}><rect x="24" y="8" width="16" height="28" rx="8" /><path d="M16 30a16 16 0 0 0 32 0M32 46v10M22 56h20" /></g>)}
      {name === "folders" && (<g {...S}><path d="M8 18h16l4 5h28v27H8z" /><path d="M8 30h48" /><path d="M18 40h12" /></g>)}
    </svg>
  );
}

export function Leaf({ shape }: { shape: "wide" | "needle" }) {
  return shape === "wide" ? (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
      <path d="M24 44V20M24 30l-8-6M24 26l8-6" stroke="#2c6b45" strokeWidth="2" fill="none" />
      <path d="M24 4c10 6 16 14 16 22a16 16 0 0 1-32 0C8 18 14 10 24 4z" fill="#58b57a" opacity="0.85" />
    </svg>
  ) : (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
      <path d="M24 44V8" stroke="#2c6b45" strokeWidth="2" />
      {[12, 18, 24, 30, 36].map((y) => (
        <g key={y} stroke="#3d8a5a" strokeWidth="2.4" strokeLinecap="round">
          <path d={`M24 ${y}l-11 -6`} /><path d={`M24 ${y}l11 -6`} />
        </g>
      ))}
    </svg>
  );
}

/** Pasaporttaki mühür: bölgenin rengiyle yuvarlak, hafif eğik damga */
export function Stamp({ color, label, done }: { color: string; label: string; done: boolean }) {
  return (
    <svg viewBox="0 0 120 120" width="100%" role="img" aria-label={`${label}: ${done ? "tamamlandı" : "henüz gidilmedi"}`}>
      <g transform="rotate(-8 60 60)" opacity={done ? 1 : 0.28}>
        <circle cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="4" strokeDasharray={done ? "0" : "6 6"} />
        <circle cx="60" cy="60" r="35" fill="none" stroke={color} strokeWidth="1.5" />
        <path id={`arc-${label}`} d="M21 62a39 39 0 0 1 78 0" fill="none" />
        <text fontSize="11" fontWeight="800" fill={color} letterSpacing="0.3">
          <textPath href={`#arc-${label}`} startOffset="50%" textAnchor="middle">{label}</textPath>
        </text>
        {done && <path d="M46 64l10 10 19-21" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />}
      </g>
    </svg>
  );
}

/** Ada haritası zemini */
export function IslandArt() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="island-art" aria-hidden="true">
      <defs>
        <pattern id="waves" width="12" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 3q3-2.5 6 0t6 0" fill="none" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="100" height="100" fill="url(#waves)" />
      <path d="M50 6c18 0 34 6 41 20s4 30-1 44-19 26-40 26S16 90 9 74 4 40 12 24 32 6 50 6z" fill="#9adbd8" />
      <path d="M50 11c16 0 30 5 36 17s4 27-1 39-16 22-35 22-31-8-37-22-5-31 2-44 19-12 35-12z" fill="#f5e2b0" />
      <path d="M30 30c6-6 14-8 20-4s16 2 20 8 2 16-4 22-18 10-26 6-14-10-14-18 0-10 4-14z" fill="#cfe7a9" />
      <path d="M44 40c4-3 10-2 13 2s1 10-4 12-10 0-11-5 0-7 2-9z" fill="#a9d48a" />
    </svg>
  );
}

/** Bölge simgeleri (harita iğneleri ve pasaport için) */
export function RegionIcon({ id }: { id: string }) {
  const p = { fill: "none", stroke: "#fff", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      {id === "atolye" && <g {...p}><path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z" /></g>}
      {id === "orman" && <g {...p}><path d="M12 3l6 9h-4l4 6H6l4-6H6z" /><path d="M12 18v3" /></g>}
      {id === "tepe" && <g {...p}><path d="M4 20c2-1 3-4 6-4a3 3 0 0 0 3-3l6-9-2-1-8 7a3 3 0 0 0-2 3c0 3-2 5-3 7z" /></g>}
      {id === "koy" && <g {...p}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /><path d="M10 20v-5h4v5" /></g>}
      {id === "liman" && <g {...p}><path d="M3 16h18l-3 4H6z" /><path d="M12 16V4l6 9h-6" /></g>}
      {id === "fener" && <g {...p}><path d="M9 21l1-12h4l1 12z" /><path d="M8 9h8M10 9V6h4v3" /><path d="M4 6l3 1M20 6l-3 1" /></g>}
    </svg>
  );
}
