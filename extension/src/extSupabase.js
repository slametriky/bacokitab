import { createClient } from '@supabase/supabase-js';
import { ref } from 'vue';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const BRIDGE_KEY = 'bacokitab_web_session_bridge';

const hasChromeStorage = typeof chrome !== 'undefined' && !!chrome.storage?.local;

const chromeStorageAdapter = {
  getItem: async (key) => {
    if (!hasChromeStorage) return localStorage.getItem(key);
    const res = await chrome.storage.local.get([key]);
    return res[key] ?? null;
  },
  setItem: async (key, value) => {
    if (!hasChromeStorage) {
      localStorage.setItem(key, value);
      return;
    }
    await chrome.storage.local.set({ [key]: value });
  },
  removeItem: async (key) => {
    if (!hasChromeStorage) {
      localStorage.removeItem(key);
      return;
    }
    await chrome.storage.local.remove([key]);
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: chromeStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const user = ref(null);
export const isAuthReady = ref(false);

const applyBridgeSessionIfNeeded = async () => {
  if (!hasChromeStorage || user.value) return false;
  try {
    const stored = await chrome.storage.local.get([BRIDGE_KEY]);
    const bridge = stored?.[BRIDGE_KEY];
    if (bridge?.access_token && bridge?.refresh_token) {
      const { data, error } = await supabase.auth.setSession({
        access_token: bridge.access_token,
        refresh_token: bridge.refresh_token,
      });
      if (!error && data?.user) {
        user.value = data.user;
        return true;
      }
    }
  } catch (err) {
    console.warn('Bridge session restore failed:', err);
  }
  return false;
};

export const initAuth = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  user.value = session?.user || null;

  if (!user.value) {
    await applyBridgeSessionIfNeeded();
  }

  isAuthReady.value = true;
  return session;
};

supabase.auth.onAuthStateChange((_, session) => {
  user.value = session?.user || null;
  isAuthReady.value = true;
});

if (hasChromeStorage) {
  chrome.storage.onChanged.addListener(async (changes, areaName) => {
    if (areaName !== 'local') return;

    const authKeysChanged = Object.keys(changes).some((k) => k.includes('auth-token'));
    if (authKeysChanged) {
      const { data: { session } } = await supabase.auth.getSession();
      user.value = session?.user || null;
    }

    if (changes[BRIDGE_KEY]?.newValue && !user.value) {
      await applyBridgeSessionIfNeeded();
    }
  });
}

export const getExtensionRedirectUrl = () => {
  if (typeof chrome !== 'undefined' && chrome.identity?.getRedirectURL) {
    return chrome.identity.getRedirectURL('callback');
  }
  return '';
};

const parseSessionParamsFromUrl = (redirectUrl) => {
  const parsed = new URL(redirectUrl);
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  const queryParams = parsed.searchParams;

  const access_token = hashParams.get('access_token') || queryParams.get('access_token');
  const refresh_token = hashParams.get('refresh_token') || queryParams.get('refresh_token');
  const code = queryParams.get('code') || hashParams.get('code');
  const errorDesc =
    hashParams.get('error_description') ||
    queryParams.get('error_description') ||
    hashParams.get('error') ||
    queryParams.get('error');

  return { access_token, refresh_token, code, errorDesc };
};

export const signInWithGoogleExtension = async () => {
  if (typeof chrome === 'undefined' || !chrome.identity?.launchWebAuthFlow) {
    throw new Error('chrome.identity tidak tersedia di konteks ini.');
  }

  const redirectTo = getExtensionRedirectUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error || !data?.url) {
    throw new Error(error?.message || 'Gagal memulai login Google.');
  }

  const callbackUrl = await new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow(
      { url: data.url, interactive: true },
      (responseUrl) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (!responseUrl) {
          reject(new Error('Login dibatalkan oleh pengguna.'));
          return;
        }
        resolve(responseUrl);
      }
    );
  });

  const { access_token, refresh_token, code, errorDesc } = parseSessionParamsFromUrl(callbackUrl);

  if (errorDesc) {
    throw new Error(errorDesc);
  }

  if (access_token && refresh_token) {
    const { data: sessionData, error: sessionErr } = await supabase.auth.setSession({
      access_token,
      refresh_token,
    });
    if (sessionErr) throw sessionErr;
    user.value = sessionData.user;
    return sessionData.user;
  }

  if (code) {
    const { data: sessionData, error: codeErr } = await supabase.auth.exchangeCodeForSession(code);
    if (codeErr) throw codeErr;
    user.value = sessionData.user;
    return sessionData.user;
  }

  throw new Error(
    'Token sesi tidak ditemukan. Gunakan tombol Sinkronkan Login dari Web BacoKitab atau pastikan Redirect URL Extension sudah ditambahkan di Supabase.'
  );
};

const extractSessionFromTab = async (tabId) => {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const scanStorage = (storage) => {
        for (let i = 0; i < storage.length; i++) {
          const key = storage.key(i);
          if (!key) continue;
          if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
            try {
              const parsed = JSON.parse(storage.getItem(key));
              if (parsed?.access_token && parsed?.refresh_token) return parsed;
              if (parsed?.currentSession?.access_token && parsed?.currentSession?.refresh_token) {
                return parsed.currentSession;
              }
            } catch {
              // ignore
            }
          }
        }
        return null;
      };

      return scanStorage(window.localStorage) || scanStorage(window.sessionStorage);
    },
  });
  return results?.[0]?.result || null;
};

const isBacokitabUrl = (url = '') => {
  return (
    url.includes('bacokitab.web.id') ||
    url.startsWith('http://localhost') ||
    url.startsWith('http://127.0.0.1')
  );
};

export const syncSessionFromWebTab = async () => {
  if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.scripting) {
    throw new Error('API tab Chrome tidak tersedia.');
  }

  // 1. Check bridge storage first (populated automatically when user visits bacokitab.web.id / localhost)
  if (hasChromeStorage) {
    const stored = await chrome.storage.local.get([BRIDGE_KEY]);
    const bridge = stored?.[BRIDGE_KEY];
    if (bridge?.access_token && bridge?.refresh_token) {
      const { data, error } = await supabase.auth.setSession({
        access_token: bridge.access_token,
        refresh_token: bridge.refresh_token,
      });
      if (!error && data?.user) {
        user.value = data.user;
        return { synced: true, user: data.user };
      }
    }
  }

  // 2. Query all tabs (supported via "tabs" permission) + active tab (supported via "activeTab")
  const allTabs = await chrome.tabs.query({});
  const activeTabs = await chrome.tabs.query({ active: true, currentWindow: true });

  const candidateMap = new Map();
  for (const tab of [...activeTabs, ...allTabs]) {
    if (!tab?.id || !tab.url) continue;
    if (isBacokitabUrl(tab.url) || tab.active) {
      candidateMap.set(tab.id, tab);
    }
  }

  const bacokitabTabsCount = allTabs.filter((t) => isBacokitabUrl(t.url)).length;
  let lastError = '';

  for (const tab of candidateMap.values()) {
    if (!tab.url.startsWith('http://') && !tab.url.startsWith('https://')) continue;
    try {
      const sessionPayload = await extractSessionFromTab(tab.id);
      if (sessionPayload?.access_token && sessionPayload?.refresh_token) {
        const { data, error } = await supabase.auth.setSession({
          access_token: sessionPayload.access_token,
          refresh_token: sessionPayload.refresh_token,
        });
        if (error) {
          lastError = error.message;
          continue;
        }
        if (hasChromeStorage) {
          await chrome.storage.local.set({
            [BRIDGE_KEY]: {
              access_token: sessionPayload.access_token,
              refresh_token: sessionPayload.refresh_token,
              origin: new URL(tab.url).origin,
              updatedAt: Date.now(),
            },
          });
        }
        user.value = data.user;
        return { synced: true, user: data.user };
      }
    } catch (err) {
      if (isBacokitabUrl(tab.url)) {
        lastError = err?.message || 'Gagal membaca localStorage tab.';
      }
    }
  }

  return {
    synced: false,
    foundTabs: bacokitabTabsCount,
    error: lastError,
  };
};

export const openWebLoginAndAutoSync = async () => {
  if (typeof chrome === 'undefined' || !chrome.tabs) return null;
  const tab = await chrome.tabs.create({ url: 'https://bacokitab.web.id/login' });
  return tab;
};

export const signOutExtension = async () => {
  if (hasChromeStorage) {
    await chrome.storage.local.remove([BRIDGE_KEY]);
  }
  await supabase.auth.signOut();
  user.value = null;
};

export const getUserTokenStats = async () => {
  const { data: { user: currentUser } } = await supabase.auth.getUser();
  if (!currentUser) return null;

  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('plan_type, daily_token_limit, max_premium_tokens')
    .eq('id', currentUser.id)
    .single();

  if (userError || !userData) return null;

  const isPremium = userData.plan_type === 'premium';

  if (isPremium) {
    return {
      planType: userData.plan_type,
      isPremium,
      limit: userData.max_premium_tokens,
      totalUsed: 0,
      remaining: userData.max_premium_tokens,
      isLimitReached: userData.max_premium_tokens <= 0,
    };
  }

  const limit = userData.daily_token_limit;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data: usageData, error: usageError } = await supabase
    .from('user_transactions')
    .select('total_tokens')
    .eq('user_id', currentUser.id)
    .gte('created_at', today.toISOString());

  if (usageError) return null;

  const totalUsed = usageData.reduce((sum, row) => sum + row.total_tokens, 0);

  return {
    planType: userData.plan_type,
    isPremium,
    limit,
    totalUsed,
    remaining: Math.max(0, limit - totalUsed),
    isLimitReached: totalUsed >= limit,
  };
};

export const saveAnalysisToHistory = async (userId, text, result) => {
  const { data, error } = await supabase
    .from('analysis_history')
    .insert([{ user_id: userId, input_text: text, result_data: result }])
    .select('id')
    .single();
  if (error) {
    console.error('Error saving history:', error);
    return null;
  }
  return data;
};

export const getAnalysisHistory = async (userId, page = 0, limit = 15) => {
  const start = page * limit;
  const end = start + limit - 1;

  const { data, error } = await supabase
    .from('analysis_history')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(start, end);

  if (error) {
    console.error('Error fetching history:', error);
    return [];
  }
  return data || [];
};
