// Offline and updates (Morysoft.Studio docs/web/pwa.md). Builds register sw.js, which keeps every file of this
// version, so the app (and games with bots) opens without a connection. A new version downloads in the background
// and waits; Rooms shows a small notice and Settings an Update row. Update hands over to it and reloads, and the
// new version confirms "Updated to {version}". The dev server registers nothing.
import { signal } from '@preact/signals';

/** A downloaded version waiting to take over: its number, '' when it could not be read, null when there is none. */
export const updateReady = signal<string | null>(null);
export const updateState = signal<'idle' | 'updating' | 'failed'>('idle');
/** Set for a moment after an update, to say so. */
export const updatedTo = signal<string | null>(null);
/** The Rooms notice was closed ("Later") in this visit. */
export const noticeHidden = signal(false);

const UPDATED = 'rungly.updated';
let waiting: ServiceWorker | null = null;

async function readVersion(): Promise<void> {
  try {
    const answer = await fetch('./version.json', { cache: 'no-store' });
    updateReady.value = String(((await answer.json()) as { version?: string }).version ?? '');
  } catch { updateReady.value = ''; }
}

export function startUpdates(): void {
  try {
    if (sessionStorage.getItem(UPDATED)) {
      sessionStorage.removeItem(UPDATED);
      updatedTo.value = __APP_VERSION__;
      setTimeout(() => { updatedTo.value = null; }, 4000);
    }
  } catch { /* no session storage: no confirmation */ }
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').then((reg) => {
      const found = (worker: ServiceWorker) => { waiting = worker; void readVersion(); };
      // A version that finished downloading in an earlier visit.
      if (reg.waiting && navigator.serviceWorker.controller) found(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) found(worker);
        });
      });
      const check = () => { void reg.update().catch(() => undefined); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 30 * 60 * 1000);
    }).catch(() => undefined);
  });
}

/** Switches to the waiting version: the page reloads into it. Fails visibly after 10 s. */
export function applyUpdate(): void {
  if (!waiting) return;
  updateState.value = 'updating';
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    try { sessionStorage.setItem(UPDATED, '1'); } catch { /* reload anyway */ }
    location.reload();
  }, { once: true });
  waiting.postMessage('skip');
  setTimeout(() => { if (updateState.value === 'updating') updateState.value = 'failed'; }, 10000);
}
