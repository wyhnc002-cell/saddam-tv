"use client";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { liveStreamUrl, loadFavs, proxyUrl, saveFavs, xtreamApi, type XtreamProfile } from "@/lib/client";
import type { PlaySource } from "../Player";

export default function Live({
  profile,
  onPlay,
}: {
  profile: XtreamProfile;
  onPlay: (s: PlaySource) => void;
}) {
  const { t } = useI18n();
  const [cats, setCats] = useState<any[]>([]);
  const [streams, setStreams] = useState<any[]>([]);
  const [cat, setCat] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<any | null>(null);
  const [favs, setFavs] = useState<string[]>([]);
  const [showFavs, setShowFavs] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [c, s] = await Promise.all([
        xtreamApi(profile, "get_live_categories").catch(() => []),
        xtreamApi(profile, "get_live_streams").catch(() => []),
      ]);
      if (!alive) return;
      setCats(Array.isArray(c) ? c : []);
      setStreams(Array.isArray(s) ? s : []);
    })();
    setFavs(loadFavs());
    return () => {
      alive = false;
    };
  }, [profile]);

  const filtered = useMemo(() => {
    let list = streams;
    if (showFavs) list = list.filter((s) => favs.includes(String(s.stream_id)));
    else if (cat !== "all") list = list.filter((s) => String(s.category_id) === cat);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((s) => (s.name ?? "").toLowerCase().includes(q));
    }
    return list.slice(0, 300);
  }, [streams, cat, query, favs, showFavs]);

  const toggleFav = (item: any) => {
    const id = String(item.stream_id);
    const next = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id];
    setFavs(next);
    saveFavs(next);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr_300px]">
      {/* categories */}
      <aside className="scroll-y max-h-[70vh] overflow-y-auto rounded-xl border border-white/10 bg-[#0d1730]/80 p-2">
        <p className="px-2 py-2 text-xs font-black tracking-widest text-[#ffe9a3]">{t("categories")}</p>
        <button
          onClick={() => {
            setCat("all");
            setShowFavs(false);
          }}
          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-xs font-bold transition ${
            cat === "all" && !showFavs ? "bg-[#f5c518] text-[#1a1400]" : "text-white/75 hover:bg-white/5"
          }`}
        >
          {t("all")}
          <span className="opacity-60">{streams.length}</span>
        </button>
        <button
          onClick={() => setShowFavs(true)}
          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-xs font-bold transition ${
            showFavs ? "bg-[#f5c518] text-[#1a1400]" : "text-white/75 hover:bg-white/5"
          }`}
        >
          {t("favorites")}
          <span className="opacity-60">{favs.length}</span>
        </button>
        {cats.map((c: any) => (
          <button
            key={c.category_id}
            onClick={() => {
              setCat(String(c.category_id));
              setShowFavs(false);
            }}
            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-xs font-bold transition ${
              cat === String(c.category_id) && !showFavs ? "bg-[#f5c518] text-[#1a1400]" : "text-white/75 hover:bg-white/5"
            }`}
          >
            <span className="truncate">{c.category_name}</span>
          </button>
        ))}
      </aside>

      {/* channels */}
      <section className="rounded-xl border border-white/10 bg-[#0d1730]/80 p-3">
        <div className="mb-3 flex items-center gap-2">
          <div className="relative flex-1">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-white/40"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPh")}
              className="w-full rounded-full border border-white/15 bg-black/30 py-2 ps-9 pe-3 text-xs text-white outline-none transition focus:border-[#f5c518]"
            />
          </div>
          <span className="rounded-full border border-[#38bdf8]/50 px-2 py-1 text-[10px] font-black text-[#38bdf8]">
            {filtered.length}
          </span>
        </div>
        <div className="scroll-y max-h-[62vh] space-y-1 overflow-y-auto pe-1">
          {filtered.map((s: any) => (
            <button
              key={s.stream_id}
              onClick={() => setSelected(s)}
              onDoubleClick={() =>
                onPlay({ url: liveStreamUrl(profile, s.stream_id), title: s.name, isLive: true })
              }
              className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-start transition ${
                selected?.stream_id === s.stream_id
                  ? "border-[#f5c518] bg-[#f5c518]/15"
                  : "border-transparent hover:bg-white/5"
              }`}
            >
              <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded bg-white/10">
                {s.stream_icon ? (
                  <img src={proxyUrl(s.stream_icon)} alt="" className="h-full w-full object-contain" loading="lazy" />
                ) : (
                  <span className="text-[10px] font-black text-[#f5c518]">{(s.name ?? "TV").slice(0, 2)}</span>
                )}
              </div>
              <span className="min-w-0 flex-1 truncate text-xs font-bold text-white/90">{s.name}</span>
              <span className="rounded border border-[#38bdf8]/60 px-1.5 py-0.5 text-[9px] font-black text-[#38bdf8]">
                {/4k|uhd/i.test(s.name ?? "") ? "4K" : "FHD"}
              </span>
            </button>
          ))}
          {filtered.length === 0 && <p className="p-6 text-center text-xs text-white/40">{t("noData")}</p>}
        </div>
      </section>

      {/* info panel */}
      <aside className="space-y-3">
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0d1730]/80">
          <div className="grid aspect-video place-items-center bg-gradient-to-br from-[#1d4ed8]/30 to-black">
            {selected?.stream_icon ? (
              <img src={proxyUrl(selected.stream_icon)} alt="" className="max-h-20 object-contain" />
            ) : (
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#f5c518" strokeWidth="1.5">
                <rect x="3" y="6" width="18" height="13" rx="2" />
                <path d="M8 2l4 4 4-4" />
              </svg>
            )}
          </div>
          <div className="space-y-3 p-4">
            <p className="text-sm font-black text-white">{selected?.name ?? "—"}</p>
            <div className="flex gap-2">
              <button
                disabled={!selected}
                onClick={() =>
                  selected &&
                  onPlay({ url: liveStreamUrl(profile, selected.stream_id), title: selected.name, isLive: true })
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] py-2.5 text-xs font-black text-[#1a1400] transition hover:brightness-110 disabled:opacity-40"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                {t("play")}
              </button>
              <button
                disabled={!selected}
                onClick={() => selected && toggleFav(selected)}
                className={`grid h-10 w-10 place-items-center rounded-full border transition disabled:opacity-40 ${
                  selected && favs.includes(String(selected.stream_id))
                    ? "border-[#e11d63] bg-[#e11d63]/20 text-[#e11d63]"
                    : "border-white/20 text-white/60 hover:border-white/50"
                }`}
                aria-label={t("favorites")}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill={selected && favs.includes(String(selected.stream_id)) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                  <path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 000-7.8z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0d1730]/60 p-4 text-[11px] leading-relaxed text-white/50">
          {t("helpKeysDesc")}
        </div>
      </aside>
    </div>
  );
}
