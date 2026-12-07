"use client";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { movieStreamUrl, proxyUrl, seriesStreamUrl, xtreamApi, type XtreamProfile } from "@/lib/client";
import type { PlaySource } from "../Player";

export default function Vod({
  kind,
  profile,
  onPlay,
}: {
  kind: "movies" | "series";
  profile: XtreamProfile;
  onPlay: (s: PlaySource) => void;
}) {
  const { t } = useI18n();
  const [cats, setCats] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [cat, setCat] = useState("all");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<any | null>(null);
  const [season, setSeason] = useState<string>("1");
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [c, list] = await Promise.all([
        xtreamApi(profile, kind === "movies" ? "get_vod_categories" : "get_series_categories").catch(() => []),
        xtreamApi(profile, kind === "movies" ? "get_vod_streams" : "get_series").catch(() => []),
      ]);
      if (!alive) return;
      setCats(Array.isArray(c) ? c : []);
      setItems(Array.isArray(list) ? list : []);
    })();
    return () => {
      alive = false;
    };
  }, [profile, kind]);

  const filtered = useMemo(() => {
    let list = items;
    if (cat !== "all") list = list.filter((i) => String(i.category_id) === cat);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((i) => (i.name ?? "").toLowerCase().includes(q));
    }
    return list.slice(0, 200);
  }, [items, cat, query]);

  const openSeries = async (item: any) => {
    setLoadingDetail(true);
    setSeason("1");
    try {
      const info = await xtreamApi(profile, "get_series_info", { series_id: item.series_id });
      setDetail({ ...info, base: item });
    } catch {
      setDetail(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  const episodes: any[] = detail?.episodes?.[season] ?? [];

  return (
    <div className="space-y-4">
      {/* filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="scroll-x flex max-w-full gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setCat("all")}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${
              cat === "all" ? "border-[#f5c518] bg-[#f5c518] text-[#1a1400]" : "border-white/20 text-white/70 hover:border-white/50"
            }`}
          >
            {t("all")} ({items.length})
          </button>
          {cats.slice(0, 40).map((c: any) => (
            <button
              key={c.category_id}
              onClick={() => setCat(String(c.category_id))}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${
                cat === String(c.category_id)
                  ? "border-[#f5c518] bg-[#f5c518] text-[#1a1400]"
                  : "border-white/20 text-white/70 hover:border-white/50"
              }`}
            >
              {c.category_name}
            </button>
          ))}
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPh")}
          className="ms-auto w-48 rounded-full border border-white/15 bg-black/30 px-4 py-2 text-xs text-white outline-none transition focus:border-[#f5c518]"
        />
      </div>

      {/* grid */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
        {filtered.map((item: any) => (
          <button
            key={item.stream_id ?? item.series_id}
            onClick={() => {
              if (kind === "movies") {
                onPlay({
                  url: movieStreamUrl(profile, item.stream_id, item.container_extension || "mp4"),
                  title: item.name,
                  poster: item.cover,
                });
              } else {
                void openSeries(item);
              }
            }}
            className="group overflow-hidden rounded-xl border border-white/10 bg-[#12203c] text-start transition hover:scale-[1.03] hover:border-[#f5c518]"
          >
            <div className="relative aspect-[2/3] w-full bg-[#0b1220]">
              {item.cover ? (
                <img src={proxyUrl(item.cover)} alt="" className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <div className="grid h-full place-items-center p-2 text-center text-[11px] font-bold text-white/60">
                  {item.name}
                </div>
              )}
              {item.rating ? (
                <span className="absolute start-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-black text-[#ffe9a3]">
                  ★ {item.rating}
                </span>
              ) : null}
            </div>
            <p className="truncate px-2 py-1.5 text-[10px] font-bold text-white/85">{item.name}</p>
          </button>
        ))}
      </div>
      {filtered.length === 0 && <p className="py-10 text-center text-sm text-white/40">{t("noData")}</p>}

      {/* series detail modal */}
      {detail && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4" onClick={() => setDetail(null)}>
          <div
            className="scroll-y max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#f5c518]/30 bg-[#0b1220] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex gap-4">
              {detail.base?.cover && (
                <img src={proxyUrl(detail.base.cover)} alt="" className="w-28 shrink-0 rounded-lg object-cover" />
              )}
              <div className="min-w-0">
                <h3 className="text-lg font-black text-white">{detail.info?.name ?? detail.base?.name}</h3>
                <p className="mt-1 line-clamp-4 text-xs leading-relaxed text-white/60">{detail.info?.plot ?? t("noData")}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Object.keys(detail.episodes ?? {}).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSeason(s)}
                      className={`rounded-full border px-3 py-1 text-[10px] font-bold transition ${
                        season === s ? "border-[#f5c518] bg-[#f5c518] text-[#1a1400]" : "border-white/20 text-white/70"
                      }`}
                    >
                      {t("season")} {s}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={() => setDetail(null)} className="ms-auto self-start text-white/50 hover:text-white" aria-label={t("close")}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="mt-4 space-y-1">
              <p className="text-xs font-black tracking-widest text-[#ffe9a3]">{t("episodes")}</p>
              {loadingDetail && <p className="py-4 text-xs text-white/40">{t("loading")}</p>}
              {episodes.map((ep: any) => (
                <button
                  key={ep.id}
                  onClick={() =>
                    onPlay({
                      url: seriesStreamUrl(profile, ep.id, ep.container_extension || "mp4"),
                      title: `${detail.info?.name ?? ""} S${season}E${ep.episode_num}`,
                      poster: detail.info?.cover,
                    })
                  }
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start transition hover:bg-white/5"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f5c518]/15 text-[#f5c518]">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs font-bold text-white/85">
                    {ep.title ?? `E${ep.episode_num}`}
                  </span>
                  <span className="text-[10px] text-white/40">{ep.container_extension}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
