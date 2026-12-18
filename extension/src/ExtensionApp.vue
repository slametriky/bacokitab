<template>
  <div class="h-full flex flex-col bg-background-light text-[#111814] overflow-hidden">
    <!-- Top Header -->
    <header class="shrink-0 bg-white border-b border-gray-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <div class="w-8 h-8 rounded-xl bg-primary flex items-center justify-center text-white shrink-0 shadow-sm">
          <span class="material-symbols-outlined text-lg">menu_book</span>
        </div>
        <div class="min-w-0">
          <h1 class="text-sm font-extrabold tracking-tight truncate leading-tight">BacoKitab</h1>
          <p v-if="user" class="text-[10px] text-gray-400 truncate leading-tight">
            {{ user.email }}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-1 shrink-0">
        <!-- Open in Side Panel (when in popup mode) -->
        <button
          v-if="mode === 'popup' && canUseSidePanel"
          @click="openSidePanel"
          class="px-2 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-bold flex items-center gap-1 transition-colors"
          title="Buka di Side Panel agar tetap tampil saat browsing"
        >
          <span class="material-symbols-outlined text-base">side_navigation</span>
          <span>Side Panel</span>
        </button>

        <!-- Open Web App -->
        <button
          @click="openWebApp"
          class="p-1.5 rounded-lg text-gray-500 hover:text-primary hover:bg-gray-100 transition-colors"
          title="Buka BacoKitab Web"
        >
          <span class="material-symbols-outlined text-lg">open_in_new</span>
        </button>

        <!-- Logout -->
        <button
          v-if="user"
          @click="handleLogout"
          class="p-1.5 rounded-lg text-gray-500 hover:text-red-500 hover:bg-red-50 transition-colors"
          title="Keluar"
        >
          <span class="material-symbols-outlined text-lg">logout</span>
        </button>
      </div>
    </header>

    <!-- Update Available Banner -->
    <div
      v-if="updateInfo"
      class="shrink-0 bg-amber-50 border-b border-amber-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
    >
      <div class="flex items-center gap-1.5 min-w-0 text-amber-900">
        <span class="material-symbols-outlined text-base text-amber-600 shrink-0">system_update_alt</span>
        <span class="truncate font-semibold">
          Update v{{ updateInfo.version }} tersedia
        </span>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button
          @click="openUpdateDownload"
          class="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition-colors"
        >
          Download
        </button>
        <button
          @click="dismissUpdateBanner"
          class="p-1 text-amber-600 hover:text-amber-900 rounded"
          title="Tutup pemberitahuan"
        >
          <span class="material-symbols-outlined text-sm">close</span>
        </button>
      </div>
    </div>

    <!-- Loading Auth -->
    <div v-if="!isAuthReady" class="flex-1 flex items-center justify-center">
      <span class="material-symbols-outlined animate-spin text-3xl text-primary">progress_activity</span>
    </div>

    <!-- Login Screen -->
    <ExtLoginView
      v-else-if="!user"
      class="flex-1 min-h-0"
      @logged-in="onLoggedIn"
    />

    <!-- Main Authenticated Workspace -->
    <template v-else>
      <main class="flex-1 min-h-0 overflow-hidden p-3.5">
        <div v-show="activeTab === 'analisa'" class="h-full overflow-y-auto ext-scrollbar pr-0.5">
          <ExtAnalisaTab
            ref="analisaTabRef"
            :tokenStats="tokenStats"
            :isSidePanel="mode !== 'popup'"
            :panelMode="mode"
            @refresh-stats="refreshTokenStats"
          />
        </div>

        <div v-if="activeTab === 'history'" class="h-full">
          <ExtHistoryTab @load-into-analisa="handleLoadHistory" />
        </div>
      </main>

      <!-- Bottom Navigation Bar -->
      <nav class="shrink-0 bg-white border-t border-gray-200 grid grid-cols-2 px-1 py-1">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="[
            'flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors gap-0.5',
            activeTab === tab.id
              ? 'text-primary bg-primary/10 font-bold'
              : 'text-gray-500 hover:bg-gray-100 font-medium'
          ]"
        >
          <span class="material-symbols-outlined text-[19px]">{{ tab.icon }}</span>
          <span class="text-[10px]">{{ tab.label }}</span>
        </button>
      </nav>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import ExtLoginView from './components/ExtLoginView.vue';
import ExtAnalisaTab from './components/ExtAnalisaTab.vue';
import ExtHistoryTab from './components/ExtHistoryTab.vue';
import {
  user,
  isAuthReady,
  initAuth,
  signOutExtension,
  getUserTokenStats,
} from './extSupabase.js';

defineProps({
  mode: {
    type: String,
    default: 'popup', // 'popup' | 'sidepanel' | 'floating'
  },
});

const tabs = [
  { id: 'analisa', label: 'Analisa', icon: 'analytics' },
  { id: 'history', label: 'Riwayat', icon: 'history' },
];

const activeTab = ref('analisa');
const tokenStats = ref(null);
const analisaTabRef = ref(null);
const updateInfo = ref(null);

const VERSION_CHECK_URL = 'https://bacokitab.web.id/extension-version.json';
const UPDATE_CHECK_STORAGE_KEY = 'bacokitab_ext_update_state';
const UPDATE_CHECK_INTERVAL_MS = 4 * 60 * 60 * 1000;

const compareSemver = (remote = '0.0.0', local = '0.0.0') => {
  const rParts = String(remote).split('.').map((n) => parseInt(n, 10) || 0);
  const lParts = String(local).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(rParts.length, lParts.length);
  for (let i = 0; i < len; i++) {
    const r = rParts[i] || 0;
    const l = lParts[i] || 0;
    if (r > l) return 1;
    if (r < l) return -1;
  }
  return 0;
};

const checkExtensionUpdate = async () => {
  if (typeof chrome === 'undefined' || !chrome.runtime?.getManifest) return;
  try {
    const localVersion = chrome.runtime.getManifest().version || '1.0.0';
    let cachedState = {};
    if (chrome.storage?.local) {
      const res = await chrome.storage.local.get([UPDATE_CHECK_STORAGE_KEY]);
      cachedState = res?.[UPDATE_CHECK_STORAGE_KEY] || {};
    }

    const now = Date.now();
    if (
      cachedState.checkedAt &&
      now - cachedState.checkedAt < UPDATE_CHECK_INTERVAL_MS &&
      cachedState.remoteData?.version
    ) {
      const cachedVer = cachedState.remoteData.version;
      if (
        compareSemver(cachedVer, localVersion) > 0 &&
        cachedState.dismissedVersion !== cachedVer
      ) {
        updateInfo.value = cachedState.remoteData;
      }
      return;
    }

    const resp = await fetch(VERSION_CHECK_URL, { cache: 'no-store' });
    if (!resp.ok) return;
    const remoteData = await resp.json();

    if (chrome.storage?.local) {
      await chrome.storage.local.set({
        [UPDATE_CHECK_STORAGE_KEY]: {
          ...cachedState,
          checkedAt: now,
          remoteData,
        },
      });
    }

    if (
      remoteData?.version &&
      compareSemver(remoteData.version, localVersion) > 0 &&
      cachedState.dismissedVersion !== remoteData.version
    ) {
      updateInfo.value = remoteData;
    }
  } catch {
    // Abaikan jika offline / gagal cek versi
  }
};

const openUpdateDownload = () => {
  const url = updateInfo.value?.guideUrl || updateInfo.value?.downloadUrl || 'https://bacokitab.web.id/ekstensi';
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank');
  }
};

const dismissUpdateBanner = async () => {
  const dismissedVer = updateInfo.value?.version;
  updateInfo.value = null;
  if (dismissedVer && typeof chrome !== 'undefined' && chrome.storage?.local) {
    const res = await chrome.storage.local.get([UPDATE_CHECK_STORAGE_KEY]);
    const prev = res?.[UPDATE_CHECK_STORAGE_KEY] || {};
    await chrome.storage.local.set({
      [UPDATE_CHECK_STORAGE_KEY]: {
        ...prev,
        dismissedVersion: dismissedVer,
      },
    });
  }
};

const canUseSidePanel =
  typeof chrome !== 'undefined' && typeof chrome.sidePanel?.open === 'function';

const refreshTokenStats = async () => {
  if (!user.value?.id) {
    tokenStats.value = null;
    return;
  }
  tokenStats.value = await getUserTokenStats();
};

const processPendingAction = async (payload) => {
  if (!payload?.text || !user.value) return;
  if (payload.timestamp && Date.now() - payload.timestamp > 120000) return;

  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.remove(['bacokitab_pending_action']);
  }

  activeTab.value = 'analisa';
  await nextTick();
  // Hanya tempel ke textarea, tidak langsung menjalankan analisa (manual klik button)
  analisaTabRef.value?.setTextAndOptionallyAnalyze(payload.text, !!payload.autoAnalyze);
};

const checkStoredPendingAction = async () => {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
  const data = await chrome.storage.local.get(['bacokitab_pending_action', 'bacokitab_pending_ocr']);

  if (data?.bacokitab_pending_ocr) {
    await processPendingOcr(data.bacokitab_pending_ocr);
  }
  if (data?.bacokitab_pending_action) {
    await processPendingAction(data.bacokitab_pending_action);
  }
};

const processPendingOcr = async (payload) => {
  if (!payload?.imageDataUrl || !user.value) return;
  if (payload.timestamp && Date.now() - payload.timestamp > 120000) return;

  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.remove(['bacokitab_pending_ocr']);
  }

  activeTab.value = 'analisa';
  await nextTick();
  await analisaTabRef.value?.runOcrFromDataUrl(payload.imageDataUrl);
};

const onLoggedIn = async () => {
  await refreshTokenStats();
  await checkStoredPendingAction();
};

const handleLogout = async () => {
  await signOutExtension();
  tokenStats.value = null;
};

const handleLoadHistory = async (item) => {
  activeTab.value = 'analisa';
  await nextTick();
  analisaTabRef.value?.showResultDirectly(item.result_data, item.input_text);
};

const openSidePanel = () => {
  if (!canUseSidePanel) return;
  chrome.windows.getCurrent((win) => {
    if (win?.id) {
      chrome.sidePanel.open({ windowId: win.id }).then(() => {
        window.close();
      }).catch(() => {});
    }
  });
};

const openWebApp = () => {
  const url = 'https://bacokitab.web.id/home';
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank');
  }
};

const handleRuntimeMessage = (message, _sender, sendResponse) => {
  if (message?.type === 'BACOKITAB_PENDING_ACTION' && message.payload) {
    processPendingAction(message.payload);
    if (typeof sendResponse === 'function') {
      sendResponse({ received: true });
    }
    return;
  }

  if (message?.type === 'BACOKITAB_PENDING_OCR' && message.payload) {
    processPendingOcr(message.payload);
    if (typeof sendResponse === 'function') {
      sendResponse({ received: true });
    }
  }
};

onMounted(async () => {
  document.documentElement.classList.remove('dark');

  checkExtensionUpdate();
  await initAuth();
  if (user.value) {
    await refreshTokenStats();
    await checkStoredPendingAction();
  }

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener(handleRuntimeMessage);
  }
});

onUnmounted(() => {
  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.removeListener(handleRuntimeMessage);
  }
});
</script>
