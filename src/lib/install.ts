/* PWA install prompt capture — enables a real "Install app" button. */
let deferred: any = null;
const listeners = new Set<(available: boolean) => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    deferred = e;
    listeners.forEach((f) => f(true));
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((f) => f(false));
  });
}

export function isInstallAvailable() {
  return deferred !== null;
}

export function onInstallAvailability(cb: (available: boolean) => void) {
  listeners.add(cb);
  cb(deferred !== null);
  return () => {
    listeners.delete(cb);
  };
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  try {
    deferred.prompt();
    const choice = await deferred.userChoice;
    deferred = null;
    listeners.forEach((f) => f(false));
    return choice?.outcome === "accepted";
  } catch {
    return false;
  }
}
