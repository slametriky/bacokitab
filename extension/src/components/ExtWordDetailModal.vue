<template>
  <div
    v-if="show"
    class="fixed inset-0 z-50 flex items-center justify-center p-3"
  >
    <div
      class="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
      @click="$emit('close')"
    ></div>

    <div class="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-primary/20 overflow-hidden flex flex-col max-h-[88vh]">
      <!-- Header -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-primary/10 bg-primary/5 shrink-0">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <span class="material-symbols-outlined text-lg">menu_book</span>
          </div>
          <div>
            <h3 class="text-sm font-bold text-[#111814] dark:text-white">Detail Kata</h3>
            <p class="text-[11px] text-gray-500 dark:text-gray-400">Analisis Morfologi & Sintaksis</p>
          </div>
        </div>
        <button
          @click="$emit('close')"
          class="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
        >
          <span class="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <!-- Content -->
      <div class="p-4 overflow-y-auto ext-scrollbar flex-1 space-y-4">
        <div class="text-center space-y-1.5">
          <span class="arabic-text text-4xl font-bold text-primary block leading-[3.5rem]" dir="rtl">
            {{ word?.kata }}
          </span>
          <p v-if="word?.detail?.makna" class="text-sm font-medium text-[#111814] dark:text-gray-200">
            "{{ word.detail.makna }}"
          </p>

          <div v-if="word?.detail" class="pt-1 flex flex-wrap justify-center gap-1.5">
            <span
              v-if="word?.detail?.jenis_kata && word?.detail?.jenis_kata !== '-'"
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20"
            >
              {{ word.detail.jenis_kata }}
            </span>
            <span
              v-if="word?.detail?.shighat && word?.detail?.shighat !== '-'"
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800"
            >
              {{ word.detail.shighat }}
            </span>
            <span
              v-if="word?.detail?.kategori_huruf && word?.detail?.kategori_huruf !== '-'"
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50"
            >
              {{ word.detail.kategori_huruf }}
            </span>
            <span
              v-if="word?.detail?.jenis_jama && word?.detail?.jenis_jama !== '-'"
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
            >
              {{ word.detail.jenis_jama }}
            </span>
            <span
              v-if="word?.detail?.bina && word?.detail?.bina !== '-'"
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
            >
              {{ word.detail.bina }}
            </span>
          </div>
        </div>

        <div
          v-if="word?.detail?.makna_huruf"
          class="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-3 py-2.5 rounded-xl border border-blue-100 dark:border-blue-800/30 text-xs"
        >
          <span class="block text-[10px] font-bold uppercase tracking-wider mb-1.5 opacity-80">
            Kemungkinan Makna Huruf
          </span>
          <ul v-if="Array.isArray(word.detail.makna_huruf)" class="space-y-1">
            <li v-for="(makna, idx) in word.detail.makna_huruf" :key="idx" class="flex items-start gap-1.5">
              <span>•</span>
              <span>{{ makna }}</span>
            </li>
          </ul>
          <span v-else>{{ word.detail.makna_huruf }}</span>
        </div>

        <div
          class="grid grid-cols-2 gap-2.5"
          v-if="
            (word?.detail?.asal_kata && word?.detail?.asal_kata !== '-') ||
            (word?.detail?.wazan && word?.detail?.wazan !== '-')
          "
        >
          <div
            v-if="word?.detail?.asal_kata && word?.detail?.asal_kata !== '-'"
            class="bg-primary/5 rounded-xl p-3 border border-primary/10"
          >
            <span class="block text-[10px] font-bold text-primary uppercase tracking-wider mb-1">Asal Kata</span>
            <span class="arabic-text text-xl font-bold text-[#111814] dark:text-white block text-right" dir="rtl">
              {{ word.detail.asal_kata }}
            </span>
          </div>
          <div
            v-if="word?.detail?.wazan && word?.detail?.wazan !== '-'"
            class="bg-primary/5 rounded-xl p-3 border border-primary/10"
          >
            <span class="block text-[10px] font-bold text-primary uppercase tracking-wider mb-1">Wazan</span>
            <span class="arabic-text text-xl font-bold text-[#111814] dark:text-white block text-right" dir="rtl">
              {{ word.detail.wazan }}
            </span>
          </div>
        </div>

        <div
          v-if="word?.detail?.tashrif && word?.detail?.tashrif !== '-'"
          class="bg-primary/5 rounded-xl p-3 border border-primary/10 space-y-2"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-bold text-primary uppercase tracking-wider">Tashrif</span>
            <button
              v-if="canShowTashrif(word)"
              @click="openTashrifWeb(word?.kata)"
              class="flex items-center gap-1 text-[11px] font-bold text-white bg-primary hover:bg-primary/90 px-2.5 py-1 rounded-lg transition-colors"
            >
              <span class="material-symbols-outlined text-[13px]">open_in_new</span>
              Tashrif Lengkap
            </button>
          </div>
          <span class="arabic-text text-xl text-[#111814] dark:text-white block text-right leading-relaxed" dir="rtl">
            {{ word.detail.tashrif }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  show: { type: Boolean, default: false },
  word: { type: Object, default: () => ({}) },
});

defineEmits(['close']);

const canShowTashrif = (wordObj) => {
  if (!wordObj?.detail) return false;
  const jenis = (wordObj.detail.jenis_kata || '').toLowerCase();
  const shighat = (wordObj.detail.shighat || '').toLowerCase();

  const forbidden = ['huruf', 'jamid', 'dzat', 'mabni', 'isyarah', 'dhomir', 'maushul', 'istifham', 'syarat', 'tafdhil'];
  if (forbidden.some((k) => jenis.includes(k) || shighat.includes(k))) return false;
  if (wordObj.detail.tashrif && wordObj.detail.tashrif !== '-') return true;

  const valid = ['musytaq', "fi'il", 'fiil', "fa'il", 'fail', "maf'ul", 'maful', 'zaman', 'makan', 'alat', 'alah', 'masdar', 'mashdar', 'mudhari', 'madhi', 'amr', 'nahyi', 'nahi'];
  return valid.some((k) => jenis.includes(k) || shighat.includes(k));
};

const openTashrifWeb = (kata) => {
  const url = `https://bacokitab.web.id/tashrif?q=${encodeURIComponent(kata || '')}`;
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank');
  }
};
</script>
