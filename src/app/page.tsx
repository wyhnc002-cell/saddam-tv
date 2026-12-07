"use client";
import { useCallback, useEffect, useState } from "react";
import { I18nProvider, useI18n } from "@/lib/i18n";
import Intro from "@/components/Intro";
import Activate from "@/components/Activate";
import Shell from "@/components/Shell";
import {
  clearSession,
  decodeXtreamParam,
  loadSession,
  redeemCode,
  saveProfile,
  type Session,
} from "@/lib/client";

function Gate() {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setMounted(true);
    const s = loadSession();
    if (s && s.expiresAt > Date.now()) setSession(s);

    // Deep links coming from scanned QR codes:  https://site/?code=...&x=...
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const x = params.get("x");
    if (code || x) {
      window.history.replaceState({}, "", window.location.pathname);
      (async () => {
        if (x) {
          const profile = decodeXtreamParam(x);
          if (profile) {
            saveProfile(profile);
            setNotice({ kind: "ok", text: t("flashXtream") });
          }
        }
        if (code) {
          const res = await redeemCode(code.toUpperCase());
          if (res.ok) {
            setSession(res.session);
            setNotice({ kind: "ok", text: t("flashActivated") });
          } else {
            setNotice({ kind: "err", text: res.error === "already_used" ? t("flashUsed") : t("flashBad") });
          }
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleIntroDone = useCallback(() => setIntroDone(true), []);
  const handleActivated = useCallback(() => {
    setNotice(null);
    setSession(loadSession());
  }, []);
  const handleLogout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  if (!mounted) {
    return <div className="min-h-dvh bg-[#05080f]" />;
  }

  return (
    <>
      {!introDone && <Intro onDone={handleIntroDone} />}
      {session ? (
        <Shell session={session} onSessionChange={setSession} onLogout={handleLogout} />
      ) : (
        <Activate notice={notice} onDone={handleActivated} />
      )}
    </>
  );
}

export default function Page() {
  return (
    <I18nProvider>
      <Gate />
    </I18nProvider>
  );
}
