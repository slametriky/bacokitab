(() => {
  const BRIDGE_KEY = 'bacokitab_web_session_bridge';

  if (typeof window.__bacokitabSyncCleanup === 'function') {
    try {
      window.__bacokitabSyncCleanup();
    } catch {
      // ignore
    }
  }

  let destroyed = false;
  let lastSentToken = '';
  const timers = [];

  function isContextValid() {
    try {
      return typeof chrome !== 'undefined' && !!chrome.runtime?.id && !!chrome.storage?.local;
    } catch {
      return false;
    }
  }

  function readSupabaseSessionFromStorage(storage) {
    try {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (!key) continue;
        if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
          const raw = storage.getItem(key);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          if (parsed?.access_token && parsed?.refresh_token) {
            return parsed;
          }
          if (parsed?.currentSession?.access_token && parsed?.currentSession?.refresh_token) {
            return parsed.currentSession;
          }
        }
      }
    } catch {
      // ignore storage parse errors
    }
    return null;
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    for (const t of timers) clearTimeout(t);
    window.removeEventListener('storage', pushSessionToExtension);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  }

  function pushSessionToExtension() {
    if (destroyed) return;
    if (!isContextValid()) {
      destroy();
      return;
    }

    const session =
      readSupabaseSessionFromStorage(window.localStorage) ||
      readSupabaseSessionFromStorage(window.sessionStorage);

    if (session?.access_token && session?.refresh_token) {
      if (session.access_token === lastSentToken) return;
      lastSentToken = session.access_token;

      try {
        chrome.storage.local
          .set({
            [BRIDGE_KEY]: {
              access_token: session.access_token,
              refresh_token: session.refresh_token,
              origin: window.location.origin,
              updatedAt: Date.now(),
            },
          })
          .catch(() => {});
      } catch {
        destroy();
      }
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') {
      pushSessionToExtension();
    }
  }

  window.__bacokitabSyncCleanup = destroy;

  pushSessionToExtension();
  timers.push(setTimeout(pushSessionToExtension, 600));
  timers.push(setTimeout(pushSessionToExtension, 1800));
  timers.push(setTimeout(pushSessionToExtension, 3500));

  window.addEventListener('storage', pushSessionToExtension);
  document.addEventListener('visibilitychange', onVisibilityChange);
})();
