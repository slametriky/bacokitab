<template>
  <section v-if="result" class="space-y-4">
    <!-- Top Header -->
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <h3 class="text-sm font-extrabold text-[#111814] dark:text-white">Hasil Analisis</h3>
        <span class="text-[10px] font-bold text-primary px-2 py-0.5 bg-primary/10 rounded-full uppercase">AI</span>
      </div>
      <button
        @click="copyFullShareText"
        class="px-2.5 py-1 text-primary hover:bg-primary/10 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-bold"
        title="Salin Teks Lengkap"
      >
        <span class="material-symbols-outlined text-base">content_copy</span>
        <span>Salin Lengkap</span>
      </button>
    </div>

    <!-- Sentence Card -->
    <div class="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-primary/15 p-4 space-y-3">
      <div class="flex items-center justify-between">
        <button
          @click="copyText(result.teks_berharokat, 'Teks berharokat')"
          class="px-2 py-1 text-primary hover:bg-primary/10 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-bold"
        >
          <span class="material-symbols-outlined text-sm">content_copy</span>
          <span>Salin Arab</span>
        </button>
        <span v-if="result.isShort" class="text-[11px] text-primary flex items-center gap-1 font-medium">
          <span class="material-symbols-outlined text-[14px]">touch_app</span>
          Klik kata untuk I'rab
        </span>
      </div>

      <!-- Interactive Words (Ringkas) -->
      <div
        v-if="result.isShort && result.analisis_irab?.length"
        class="flex flex-wrap gap-x-2 gap-y-2 justify-start text-right arabic-text"
        dir="rtl"
      >
        <button
          v-for="(item, index) in result.analisis_irab"
          :key="index"
          type="button"
          @click="selectedWordIndex = selectedWordIndex === index ? null : index"
          :class="[
            'px-1.5 py-0.5 rounded-lg text-lg leading-[2.4rem] transition-all border-b border-dashed',
            selectedWordIndex === index
              ? 'bg-primary/15 text-primary border-primary font-bold'
              : 'text-[#111814] dark:text-white border-primary/30 hover:text-primary'
          ]"
        >
          {{ item.kata }}
        </button>
      </div>

      <p
        v-else
        class="arabic-text leading-[2.4rem] text-[#111814] dark:text-white text-lg text-right"
        dir="rtl"
      >
        {{ result.teks_berharokat }}
      </p>

      <!-- Selected Word Inline I'rab Card (Ringkas Mode) -->
      <div
        v-if="result.isShort && selectedWord"
        class="p-3 rounded-xl bg-gray-900 dark:bg-gray-800 text-white space-y-2 border border-gray-700"
      >
        <div class="flex items-center justify-between gap-2">
          <button
            @click="openWordDetail(selectedWord, selectedWordIndex)"
            :disabled="loadingWordIndex !== null"
            class="px-2.5 py-1 rounded-lg bg-primary text-white hover:bg-primary/90 text-[11px] font-bold flex items-center gap-1 disabled:opacity-60"
          >
            <span v-if="loadingWordIndex === selectedWordIndex" class="material-symbols-outlined text-sm animate-spin">progress_activity</span>
            <span v-else class="material-symbols-outlined text-sm">info</span>
            <span>Detail Shorof</span>
          </button>
          <span class="arabic-text text-xl font-bold text-amber-300" dir="rtl">{{ selectedWord.kata }}</span>
        </div>
        <p class="arabic-text text-base text-right leading-[2.2rem] text-gray-100" dir="rtl">
          {{ selectedWord.irab || selectedWord.irab_lengkap }}
        </p>
      </div>
    </div>

    <!-- Translation Card -->
    <div class="flex gap-3 p-3.5 rounded-xl bg-primary/5 border-l-4 border-primary items-start">
      <span class="material-symbols-outlined text-primary text-lg mt-0.5">translate</span>
      <div class="space-y-1 flex-1 min-w-0">
        <p class="text-xs font-bold text-primary">Terjemahan</p>
        <p class="text-[#111814] dark:text-gray-200 italic text-xs leading-relaxed">
          "{{ result.terjemahan }}"
        </p>
      </div>
    </div>

    <!-- Detail Mode: Word-by-Word Cards -->
    <div v-if="!result.isShort && result.analisis_irab?.length" class="space-y-2.5">
      <p class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-0.5">
        Rincian I'rab Per Kata
      </p>

      <div
        v-for="(item, index) in result.analisis_irab"
        :key="index"
        class="bg-white dark:bg-gray-900 rounded-xl border border-primary/10 p-3.5 space-y-2 shadow-sm"
      >
        <div class="flex items-center justify-between gap-2 border-b border-gray-100 dark:border-gray-800 pb-2">
          <div class="flex items-center gap-1.5">
            <button
              @click="openWordDetail(item, index)"
              :disabled="loadingWordIndex === index"
              class="px-2 py-1 text-primary bg-primary/10 hover:bg-primary/20 rounded-lg text-[11px] font-bold flex items-center gap-1 disabled:opacity-50"
              title="Detail Kata & Shorof"
            >
              <span v-if="loadingWordIndex === index" class="material-symbols-outlined text-sm animate-spin">progress_activity</span>
              <span v-else class="material-symbols-outlined text-sm">info</span>
              <span>Detail</span>
            </button>
            <button
              @click="copyText(`${item.kata}\n\n${item.irab || item.irab_lengkap}`, 'Kata & I\'rab')"
              class="p-1.5 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
              title="Salin Kata & I'rab"
            >
              <span class="material-symbols-outlined text-sm">content_copy</span>
            </button>
          </div>
          <span class="arabic-text text-xl font-bold text-[#111814] dark:text-white" dir="rtl">
            {{ item.kata }}
          </span>
        </div>

        <p class="arabic-text text-sm text-gray-700 dark:text-gray-300 text-right leading-[2.2rem]" dir="rtl">
          {{ item.irab || item.irab_lengkap }}
        </p>
      </div>
    </div>

    <ExtWordDetailModal
      :show="showDetailModal"
      :word="selectedWordDetail"
      @close="showDetailModal = false"
    />

    <!-- Local Toast -->
    <div
      v-if="toastMsg"
      class="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 bg-gray-900 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 text-xs font-medium whitespace-nowrap"
    >
      <span class="material-symbols-outlined text-green-400 text-base">check_circle</span>
      <span>{{ toastMsg }}</span>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import ExtWordDetailModal from './ExtWordDetailModal.vue';
import { getWordDetail } from '../extApi.js';

const props = defineProps({
  result: { type: Object, required: true },
});

const selectedWordIndex = ref(null);
const loadingWordIndex = ref(null);
const showDetailModal = ref(false);
const selectedWordDetail = ref(null);
const toastMsg = ref('');
let toastTimer = null;

watch(
  () => props.result,
  () => {
    selectedWordIndex.value = null;
  }
);

const selectedWord = computed(() => {
  if (selectedWordIndex.value === null) return null;
  return props.result?.analisis_irab?.[selectedWordIndex.value] || null;
});

const triggerToast = (msg) => {
  if (toastTimer) clearTimeout(toastTimer);
  toastMsg.value = msg;
  toastTimer = setTimeout(() => {
    toastMsg.value = '';
  }, 2000);
};

const copyText = async (text, label = 'Teks') => {
  try {
    await navigator.clipboard.writeText(text || '');
    triggerToast(`${label} berhasil disalin!`);
  } catch {
    triggerToast('Gagal menyalin teks.');
  }
};

const copyFullShareText = async () => {
  const irabText = (props.result?.analisis_irab || [])
    .map((item) => `${item.kata}: ${item.irab || item.irab_lengkap}`)
    .join('\n\n');

  const full = [
    props.result?.teks_berharokat || '-',
    '',
    props.result?.terjemahan || '-',
    '',
    "I'rab:",
    '',
    irabText || '-',
    '',
    'Generated by BacoKitab — https://bacokitab.web.id',
  ].join('\n');

  await copyText(full, 'Hasil lengkap');
};

const openWordDetail = async (item, index) => {
  if (loadingWordIndex.value !== null) return;
  loadingWordIndex.value = index;

  try {
    const detailResponse = await getWordDetail(item.kata);
    let detailData = null;
    let actualWord = item.kata;

    if (detailResponse?.analisis_shorof) {
      detailData = detailResponse.analisis_shorof.detail || null;
      actualWord = detailResponse.analisis_shorof.kata || actualWord;
    } else if (detailResponse?.analisis_irab) {
      detailData = detailResponse.analisis_irab.detail || null;
      actualWord = detailResponse.analisis_irab.kata || actualWord;
    } else if (detailResponse?.detail) {
      detailData = detailResponse.detail;
    }

    selectedWordDetail.value = {
      ...item,
      kata: actualWord,
      detail: detailData,
    };
    showDetailModal.value = true;
  } catch (err) {
    console.error('Gagal memuat detail kata:', err);
    triggerToast('Gagal memuat detail kata.');
  } finally {
    loadingWordIndex.value = null;
  }
};
</script>
