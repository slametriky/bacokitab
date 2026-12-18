<template>
  <div class="h-full flex flex-col justify-between p-5 overflow-y-auto ext-scrollbar">
    <div class="my-auto space-y-5">
      <!-- Brand Card -->
      <div class="text-center space-y-2">
        <div class="w-14 h-14 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
          <span class="material-symbols-outlined text-3xl">menu_book</span>
        </div>
        <h2 class="text-xl font-extrabold text-gray-900 dark:text-white tracking-tight">
          Selamat Datang di BacoKitab
        </h2>
        <p class="text-xs text-gray-500 dark:text-gray-400 leading-relaxed max-w-xs mx-auto">
          Masuk untuk menganalisa I'rab, Chat AI, dan membaca kitab Arab langsung dari browser tanpa membuka tab aplikasi.
        </p>
      </div>

      <!-- Error / Info Banner -->
      <div
        v-if="errorMsg"
        class="p-3 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs leading-relaxed"
      >
        {{ errorMsg }}
      </div>
      <div
        v-if="infoMsg"
        class="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs leading-relaxed"
      >
        {{ infoMsg }}
      </div>

      <!-- Action Buttons -->
      <div class="space-y-2.5">
        <button
          @click="handleGoogleLogin"
          :disabled="isBusy"
          class="w-full py-3 px-4 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 border-2 border-gray-200 dark:border-gray-700 rounded-xl shadow-sm flex items-center justify-center gap-2.5 font-bold text-sm text-gray-800 dark:text-gray-100 transition-all active:scale-[0.98] disabled:opacity-60"
        >
          <span v-if="loadingAction === 'google'" class="material-symbols-outlined animate-spin text-lg text-primary">progress_activity</span>
          <svg v-else class="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
            <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.18 7.21 24 12 24Z"/>
            <path fill="#FBBC05" d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.03C.37 7.5 0 9 0 11.68s.37 4.18 1.03 5.5l4-3.14Z"/>
            <path fill="#EA4335" d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.03 6.18l4 3.14c.98-2.94 3.73-5.13 6.97-5.13Z"/>
          </svg>
          <span>Masuk dengan Google</span>
        </button>

        <button
          @click="handleSyncFromWeb"
          :disabled="isBusy"
          class="w-full py-2.5 px-4 bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 rounded-xl flex items-center justify-center gap-2 font-bold text-xs transition-all active:scale-[0.98] disabled:opacity-60"
        >
          <span v-if="loadingAction === 'sync'" class="material-symbols-outlined animate-spin text-base">progress_activity</span>
          <span v-else class="material-symbols-outlined text-base">sync</span>
          <span>Sinkronkan Login dari Web BacoKitab</span>
        </button>
      </div>

      <!-- Setup Tip -->
      <div class="pt-2">
        <button
          @click="showSetupInfo = !showSetupInfo"
          class="mx-auto flex items-center gap-1 text-[11px] font-medium text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          <span class="material-symbols-outlined text-sm">help</span>
          <span>{{ showSetupInfo ? 'Tutup info OAuth Redirect' : 'Info Konfigurasi OAuth Extension' }}</span>
        </button>

        <div
          v-if="showSetupInfo && redirectUrl"
          class="mt-2 p-3 rounded-xl bg-gray-100 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-[11px] text-gray-600 dark:text-gray-300 space-y-2"
        >
          <p class="leading-relaxed">
            Agar tombol <strong>Masuk dengan Google</strong> langsung bekerja tanpa tab web, tambahkan URL ini ke
            <strong>Supabase → Authentication → URL Configuration → Redirect URLs</strong>:
          </p>
          <div class="flex items-center gap-1.5 bg-white dark:bg-gray-900 p-2 rounded-lg border border-gray-200 dark:border-gray-700">
            <code class="text-[10px] break-all flex-1 text-primary font-mono">{{ redirectUrl }}</code>
            <button
              @click="copyRedirectUrl"
              class="px-2 py-1 rounded bg-primary/10 text-primary hover:bg-primary/20 font-bold text-[10px] shrink-0"
            >
              {{ copied ? 'Tersalin' : 'Salin' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <p class="text-[10px] text-center text-gray-400 pt-3">
      BacoKitab Chrome Extension v1.0.0
    </p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import {
  signInWithGoogleExtension,
  syncSessionFromWebTab,
  openWebLoginAndAutoSync,
  getExtensionRedirectUrl,
} from '../extSupabase.js';

const emit = defineEmits(['logged-in']);

const isBusy = ref(false);
const loadingAction = ref('');
const errorMsg = ref('');
const infoMsg = ref('');
const showSetupInfo = ref(false);
const copied = ref(false);

const redirectUrl = computed(() => getExtensionRedirectUrl());

const handleGoogleLogin = async () => {
  isBusy.value = true;
  loadingAction.value = 'google';
  errorMsg.value = '';
  infoMsg.value = '';

  try {
    await signInWithGoogleExtension();
    emit('logged-in');
  } catch (err) {
    errorMsg.value = err?.message || 'Gagal login dengan Google.';
  } finally {
    isBusy.value = false;
    loadingAction.value = '';
  }
};

const handleSyncFromWeb = async () => {
  isBusy.value = true;
  loadingAction.value = 'sync';
  errorMsg.value = '';
  infoMsg.value = '';

  try {
    const res = await syncSessionFromWebTab();
    if (res.synced) {
      emit('logged-in');
      return;
    }

    if (res.error) {
      errorMsg.value = `Gagal sinkron: ${res.error}. Coba refresh tab bacokitab.web.id lalu klik Sinkronkan lagi.`;
      return;
    }

    if (res.foundTabs > 0) {
      errorMsg.value =
        'Tab BacoKitab ditemukan, tetapi sesi login tidak terbaca atau belum login. Silakan refresh halaman bacokitab.web.id lalu klik Sinkronkan lagi.';
      return;
    }

    infoMsg.value =
      'Tab https://bacokitab.web.id dibuka. Jika sudah login di sana, tunggu sebentar hingga halaman termuat penuh lalu buka kembali ekstensi ini.';
    await openWebLoginAndAutoSync();
  } catch (err) {
    errorMsg.value = err?.message || 'Gagal menyinkronkan sesi dari tab web.';
  } finally {
    isBusy.value = false;
    loadingAction.value = '';
  }
};

const copyRedirectUrl = async () => {
  if (!redirectUrl.value) return;
  await navigator.clipboard.writeText(redirectUrl.value);
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 1800);
};
</script>
