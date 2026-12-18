<template>
  <div class="space-y-4">
    <!-- Input Header & Token Counter -->
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-sm font-extrabold text-[#111814] dark:text-white">
        Input Kalimat
      </h2>
      <div
        v-if="tokenStats"
        class="text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1"
        :class="
          tokenStats.isLimitReached
            ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
            : 'bg-primary/10 text-primary'
        "
      >
        <span v-if="tokenStats.isPremium" class="material-symbols-outlined text-[13px]">workspace_premium</span>
        <span>
          Token: {{ (tokenStats.remaining || 0).toLocaleString('id-ID') }}
          <template v-if="!tokenStats.isPremium"> / {{ (tokenStats.limit || 0).toLocaleString('id-ID') }}</template>
        </span>
      </div>
    </div>

    <!-- Error Alert -->
    <div
      v-if="errorMsg"
      class="p-3 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start justify-between gap-2"
    >
      <span>{{ errorMsg }}</span>
      <button @click="errorMsg = ''" class="text-red-500 hover:text-red-700 shrink-0">
        <span class="material-symbols-outlined text-base">close</span>
      </button>
    </div>

    <!-- Textarea Box -->
    <div class="relative">
      <textarea
        ref="textareaRef"
        v-model="inputText"
        @input="adjustTextareaHeight"
        @paste="handlePaste"
        dir="auto"
        :maxlength="maxCharacters"
        :class="[
          'w-full min-h-[120px] p-3.5 rounded-xl border border-primary/20 bg-white focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-gray-400 resize-none overflow-hidden outline-none transition-colors',
          isArabicText ? 'arabic-text text-lg leading-[2.2rem]' : 'text-sm'
        ]"
        placeholder="Ketik / tempel kalimat Arab di sini, atau paste gambar kitab (Ctrl+V) untuk OCR..."
      ></textarea>

      <!-- OCR Loading Overlay -->
      <div
        v-if="isOcrLoading"
        class="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/85 dark:bg-gray-900/85 backdrop-blur-sm rounded-xl border border-primary/20"
      >
        <span class="material-symbols-outlined animate-spin text-3xl text-primary mb-1.5">progress_activity</span>
        <p class="text-xs font-bold text-gray-700 dark:text-gray-200">Mengekstrak Teks Gambar...</p>
      </div>

      <!-- Toolbar under textarea -->
      <div class="flex items-center justify-between mt-1.5 px-0.5">
        <div class="flex items-center gap-1.5">
          <!-- Screenshot Area (Works on PDF & Webpages) -->
          <button
            type="button"
            @click="startScreenshot"
            :disabled="isOcrLoading || isStartingScreenshot || (tokenStats?.isLimitReached ?? false)"
            class="px-2.5 py-1.5 text-primary bg-primary/5 hover:bg-primary/15 rounded-lg border border-primary/20 flex items-center gap-1 text-[11px] font-bold disabled:opacity-50 transition-colors"
            title="Screenshot / Print Screen area PDF atau halaman web untuk OCR"
          >
            <span v-if="isStartingScreenshot" class="material-symbols-outlined animate-spin text-base">progress_activity</span>
            <span v-else class="material-symbols-outlined text-base">screenshot_region</span>
            <span>Screenshot</span>
          </button>

          <!-- Upload OCR (best in sidepanel so popup won't auto-close on file dialog) -->
          <button
            v-if="isSidePanel"
            type="button"
            @click="ocrFileInput?.click()"
            :disabled="isOcrLoading || (tokenStats?.isLimitReached ?? false)"
            class="px-2.5 py-1.5 text-primary hover:bg-primary/10 rounded-lg border border-primary/20 flex items-center gap-1 text-[11px] font-semibold disabled:opacity-50"
            title="Unggah Gambar Kitab (OCR)"
          >
            <span class="material-symbols-outlined text-base">photo_camera</span>
            <span>OCR Gambar</span>
          </button>
          <input
            ref="ocrFileInput"
            type="file"
            accept="image/*"
            class="hidden"
            @change="handleFileSelect"
          />

          <button
            v-if="inputText.length > 0"
            type="button"
            @click="inputText = ''"
            :disabled="isLoading"
            class="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-900/30 flex items-center justify-center disabled:opacity-50"
            title="Hapus Teks"
          >
            <span class="material-symbols-outlined text-base">delete</span>
          </button>
        </div>

        <span
          class="text-[11px] font-medium"
          :class="inputText.length >= maxCharacters ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-gray-400'"
        >
          {{ inputText.length }} / {{ maxCharacters }}
        </span>
      </div>
    </div>

    <!-- Option + Analyze Button -->
    <div class="flex items-center justify-between gap-3">
      <label class="flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
        <input
          type="checkbox"
          v-model="isShortIrab"
          class="w-4 h-4 text-primary bg-white border-gray-300 rounded focus:ring-primary dark:bg-gray-800 dark:border-gray-600 cursor-pointer"
        />
        <span>I'rab Ringkas</span>
      </label>

      <span class="text-[10px] text-gray-400">Tip: Ctrl+V gambar untuk OCR</span>
    </div>

    <button
      v-if="tokenStats?.isLimitReached"
      @click="openTopupWeb"
      class="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all"
    >
      <span class="material-symbols-outlined text-lg">shopping_cart</span>
      <span>Token Habis - Tambah Token di Web</span>
    </button>

    <button
      v-else
      @click="runAnalysis"
      :disabled="isLoading || isOcrLoading || !inputText.trim()"
      class="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
    >
      <span v-if="isLoading" class="material-symbols-outlined animate-spin text-lg">progress_activity</span>
      <span v-else class="material-symbols-outlined text-lg">analytics</span>
      <span>{{ isLoading ? 'Sedang Menganalisis...' : 'Analisis Kalimat' }}</span>
    </button>

    <!-- Result -->
    <ExtResultView v-if="result" :result="result" />
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue';
import ExtResultView from './ExtResultView.vue';
import { analyzeText, extractOcrFromBase64 } from '../extApi.js';
import { user, saveAnalysisToHistory } from '../extSupabase.js';

const props = defineProps({
  tokenStats: { type: Object, default: null },
  isSidePanel: { type: Boolean, default: false },
  panelMode: { type: String, default: 'popup' },
});

const emit = defineEmits(['refresh-stats']);

const inputText = ref('');
const isShortIrab = ref(true);
const isLoading = ref(false);
const isOcrLoading = ref(false);
const isStartingScreenshot = ref(false);
const errorMsg = ref('');
const result = ref(null);
const ocrFileInput = ref(null);
const textareaRef = ref(null);

const isArabicText = computed(() => /[\u0600-\u06FF]/.test(inputText.value));
const maxCharacters = computed(() => (props.tokenStats?.isPremium ? 1000 : 400));

const adjustTextareaHeight = () => {
  const el = textareaRef.value;
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.max(el.scrollHeight, 120)}px`;
};

watch([inputText, isArabicText], () => {
  nextTick(() => {
    adjustTextareaHeight();
  });
});

onMounted(() => {
  nextTick(() => {
    adjustTextareaHeight();
  });
});

const setTextAndOptionallyAnalyze = (text, autoRun = false) => {
  const clean = (text || '').trim().slice(0, maxCharacters.value);
  inputText.value = clean;
  errorMsg.value = '';
  result.value = null;
  if (autoRun && clean && !props.tokenStats?.isLimitReached) {
    runAnalysis();
  }
};

const showResultDirectly = (savedResult, rawInput = '') => {
  if (rawInput) inputText.value = rawInput;
  result.value = savedResult;
};

const runOcrFromDataUrl = async (dataUrl) => {
  if (!dataUrl) return;
  if (props.tokenStats?.isLimitReached) {
    errorMsg.value = 'Limit token habis. Tidak dapat memproses OCR.';
    return;
  }

  isOcrLoading.value = true;
  errorMsg.value = '';
  result.value = null;

  try {
    const extracted = await extractOcrFromBase64(dataUrl);
    inputText.value = extracted.trim().slice(0, maxCharacters.value);
    emit('refresh-stats');
  } catch (err) {
    errorMsg.value = err?.message || 'Gagal mengekstrak teks dari hasil screenshot.';
  } finally {
    isOcrLoading.value = false;
  }
};

const startScreenshot = async () => {
  if (isStartingScreenshot.value || isOcrLoading.value) return;
  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    errorMsg.value = 'Fitur screenshot hanya tersedia di Chrome Extension.';
    return;
  }

  isStartingScreenshot.value = true;
  errorMsg.value = '';

  try {
    const res = await chrome.runtime.sendMessage({
      type: 'BACOKITAB_START_SCREENSHOT',
      returnMode: props.panelMode === 'sidepanel' ? 'sidepanel' : 'floating',
    });
    if (res && res.ok === false) {
      errorMsg.value = res.error || 'Gagal memulai screenshot.';
    }
  } catch (err) {
    errorMsg.value = err?.message || 'Gagal memulai screenshot.';
  } finally {
    isStartingScreenshot.value = false;
  }
};

defineExpose({ setTextAndOptionallyAnalyze, showResultDirectly, runOcrFromDataUrl });

const runAnalysis = async () => {
  const text = inputText.value.trim();
  if (!text || isLoading.value) return;

  isLoading.value = true;
  errorMsg.value = '';
  result.value = null;

  try {
    const response = await analyzeText(text, isShortIrab.value);
    result.value = { ...response, isShort: isShortIrab.value };

    if (user.value?.id) {
      await saveAnalysisToHistory(user.value.id, text, result.value);
    }
    emit('refresh-stats');
  } catch (err) {
    errorMsg.value = 'Gagal menganalisis: ' + (err?.message || 'Terjadi kesalahan server.');
  } finally {
    isLoading.value = false;
  }
};

const fileToCompressedBase64 = (file, maxDimension = 1600) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const processImageFile = async (file) => {
  if (!file) return;
  if (props.tokenStats?.isLimitReached) {
    errorMsg.value = 'Limit token habis. Tidak dapat memproses OCR.';
    return;
  }

  isOcrLoading.value = true;
  errorMsg.value = '';

  try {
    const base64 = await fileToCompressedBase64(file);
    const extracted = await extractOcrFromBase64(base64);
    inputText.value = extracted.trim().slice(0, maxCharacters.value);
    emit('refresh-stats');
  } catch (err) {
    errorMsg.value = err?.message || 'Gagal mengekstrak teks dari gambar.';
  } finally {
    isOcrLoading.value = false;
  }
};

const handlePaste = async (event) => {
  const items = event.clipboardData?.items;
  if (!items) return;
  for (let i = 0; i < items.length; i++) {
    if (items[i].type.indexOf('image') !== -1) {
      event.preventDefault();
      const file = items[i].getAsFile();
      if (file) await processImageFile(file);
      break;
    }
  }
};

const handleFileSelect = async (event) => {
  const file = event.target.files?.[0];
  if (file) await processImageFile(file);
  if (ocrFileInput.value) ocrFileInput.value.value = '';
};

const openTopupWeb = () => {
  const url = 'https://bacokitab.web.id/analisa';
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank');
  }
};
</script>
