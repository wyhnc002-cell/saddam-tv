"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import {
  movieStreamUrl,
  liveStreamUrl,
  proxyUrl,
  xtreamApi,
  type Prefs,
  type XtreamProfile,
} from "@/lib/client";
import type { PlaySource } from "../Player";
import { LogoWord } from "../Logo";

type Row = { title: string; items: any[]; kind: "live" | "movie" | "series" };

export default function Home({
  profile,
  prefs,
  onPlay,
  onOpenConnect,
  onNavigate,
}: {
  profile: XtreamProfile | null;
  prefs: Prefs;
  onPlay: (s: PlaySource) => void;
  onOpenConnect: () => void;
  onNavigate: (tab: string) => void;
}) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Row[]>([]);
  const [featured, setFeatured] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!profile) return;
    setLoading(true);
    (async () => {
      try {
        const [live, vod, series] = await Promise.all([
          xtreamApi(profile, "get_live_streams").catch(() => []),
          xtreamApi(profile, "get_vod_streams").catch(() => []),
          xtreamApi(profile, "get_series").catch(() => []),
        ]);
        if (!alive) return;
        const liveArr = Array.isArray(live) ? live : [];
        const vodArr = Array.isArray(vod) ? vod : [];
        const seriesArr = Array.isArray(series) ? series : [];
        setFeatured(vodArr[0] ?? null);
        setRows([
          { title: t("popularChannels"), items: liveArr.slice(0, 14), kind: "live" },
          { title: t("popularMovies"), items: vodArr.slice(1, 15), kind: "movie" },
          { title: t("popularSeries"), items: seriesArr.slice(0, 14), kind: "series" },
        ]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [profile, t]);

  if (!profile) {
    return (
      <div className="relative flex min-h-[70vh] flex-col items-center justify-center gap-6 rounded-2xl border border-white/10 bg-gradient-to-br from-[#12203c] via-[#0b1220] to-[#05080f] p-10 text-center">
        <LogoWord size={110} />
        <p className="max-w-md text-sm text-white/60">{t("needConnect")}</p>
        <button
          onClick={onOpenConnect}
          className="rounded-full bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] px-8 py-3 text-sm font-black text-[#1a1400] shadow-[0_0_30px_rgba(245,197,24,0.35)] transition hover:brightness-110"
        >
          {t("connect")}
        </button>
      </div>
    );
  }

  if (prefs.simpleHome) {
    const big = [
      { key: "live", label: t("navTv"), icon: "M4 5h16v11H4zM9 20h6M12 16v4" },
      { key: "movies", label: t("navMovies"), icon: "M4 4h16v16H4zM4 9h16M9 4v16" },
      { key: "series", label: t("navSeries"), icon: "M4 6h16v12H4zM10 10l5 2.5-5 2.5z" },
      { key: "settings", label: t("navSettings"), icon: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3" },
    ];
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {big.map((b) => (
          <button
            key={b.key}
            onClick={() => onNavigate(b.key)}
            className="group flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-[#12203c]/70 p-8 transition hover:border-[#f5c518] hover:bg-[#1a2a4a]"
          >
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#f5c518" strokeWidth="1.6" className="transition group-hover:scale-110">
              <path d={b.icon} />
            </svg>
            <span className="text-lg font-extrabold text-white">{b.label}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* hero */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10">
        {featured?.cover ? (
          <img
            src={proxyUrl(featured.cover)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-45"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1d4ed8]/30 to-[#0b1220]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-[#05080f]/60 to-transparent" />
        <div className="relative flex min-h-[320px] flex-col justify-end gap-3 p-7">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-black">
            <span className="rounded bg-[#f5c518] px-2 py-1 text-[#1a1400]">{t("featured")}</span>
            <span className="rounded border border-white/40 px-2 py-1 text-white">FILM</span>
            {featured?.rating ? (
              <span className="rounded border border-[#f5c518]/60 px-2 py-1 text-[#ffe9a3]">★ {featured.rating}</span>
            ) : null}
            <span className="rounded border border-[#f5c518]/60 px-2 py-1 text-[#ffe9a3]">
              {/4k/i.test(featured?.name ?? "") ? "4K" : "FHD"}
            </span>
          </div>
          <h2 className="max-w-xl text-3xl font-black text-white drop-shadow lg:text-4xl">
            {featured?.name ?? "SADDAM"}
          </h2>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() =>
                featured &&
                onPlay({
                  url: movieStreamUrl(profile, featured.stream_id, featured.container_extension || "mp4"),
                  title: featured.name,
                  poster: featured.cover,
                })
              }
              className="flex items-center gap-2 rounded-full bg-gradient-to-b from-[#ffe9a3] to-[#e0a800] px-7 py-3 text-sm font-black text-[#1a1400] transition hover:brightness-110"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              {t("play")}
            </button>
            <button
              onClick={() => onNavigate("movies")}
              className="flex items-center gap-2 rounded-full border border-white/30 bg-black/30 px-6 py-3 text-sm font-bold text-white backdrop-blur transition hover:border-[#f5c518]"
            >
              {t("moreInfo")}
            </button>
          </div>
        </div>
      </div>

      {loading && (
        <div className="grid h-40 place-items-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#f5c518]/30 border-t-[#f5c518]" />
        </div>
      )}

      {rows.map((row) =>
        row.items.length ? (
          <section key={row.kind}>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-black tracking-wide text-[#ffe9a3]">
              <span className="h-4 w-1 rounded bg-[#f5c518]" />
              {row.title}
            </h3>
            <div className="scroll-x flex gap-3 overflow-x-auto pb-3">
              {row.items.map((item: any) => (
                <button
                  key={`${row.kind}-${item.stream_id ?? item.series_id}`}
                  onClick={() => {
                    if (row.kind === "live") {
                      onPlay({ url: liveStreamUrl(profile, item.stream_id), title: item.name, isLive: true });
                    } else if (row.kind === "movie") {
                      onPlay({
                        url: movieStreamUrl(profile, item.stream_id, item.container_extension || "mp4"),
                        title: item.name,
                        poster: item.cover,
                      });
                    } else {
                      onNavigate("series");
                    }
                  }}
                  className="group relative w-32 shrink-0 snap-start overflow-hidden rounded-xl border border-white/10 bg-[#12203c] transition hover:z-10 hover:scale-[1.04] hover:border-[#f5c518] sm:w-36"
                >
                  {row.kind === "live" ? (
                    <div className="grid aspect-video place-items-center bg-gradient-to-br from-[#1d4ed8]/40 to-[#0b1220] p-3">
                      {item.stream_icon ? (
                        <img src={proxyUrl(item.stream_icon)} alt="" className="max-h-14 object-contain" loading="lazy" />
                      ) : (
                        <span className="text-lg font-black text-[#f5c518]">{item.name?.slice(0, 3)}</span>
                      )}
                    </div>
                  ) : (
                    <div className="aspect-[2/3] w-full bg-[#0b1220]">
                      {item.cover ? (
                        <img src={proxyUrl(item.cover)} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="grid h-full place-items-center p-2 text-center text-xs font-bold text-white/60">
                          {item.name}
                        </div>
                      )}
                    </div>
                  )}
                  <p className="truncate px-2 py-2 text-[11px] font-bold text-white/85">{item.name}</p>
                </button>
              ))}
            </div>
          </section>
        ) : null
      )}
    </div>
  );
}
