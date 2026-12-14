const RELOAD_KEY = 'nuve:chunk-reload';
/** At most one automatic reload in this window, so a chunk that stays broken cannot loop. */
const RELOAD_WINDOW_MS = 30_000;

function reloadOnce(): boolean {
  const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
  if (Date.now() - last < RELOAD_WINDOW_MS) return false;
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  window.location.reload();
  return true;
}

/**
 * Loads a route module. If the chunk cannot be loaded (a deploy replaced it, or a CDN
 * edge served a broken copy), reloads the page once so the browser fetches the current
 * index and its chunks; a second failure is left to the route's error screen.
 */
export async function lazyPage<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    // Never settles while the page reloads.
    if (reloadOnce()) return new Promise<T>(() => undefined);
    throw error;
  }
}

/** Vite reports a failed dynamic import preload here: same single reload. */
export function installPreloadRecovery(): void {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadOnce()) event.preventDefault();
  });
}
