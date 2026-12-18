<template>
  <div class="relative w-full h-full bg-gray-950 flex items-center justify-center overflow-hidden select-none">
    <!-- Top Instruction Bar -->
    <div class="fixed top-3 left-1/2 -translate-x-1/2 z-40 bg-gray-900/95 backdrop-blur-md text-white px-4 py-2 rounded-2xl shadow-2xl border border-white/15 flex items-center gap-3 max-w-[95vw]">
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-primary text-lg">screenshot_region</span>
        <span class="text-xs font-bold whitespace-nowrap">
          {{ hasValidSelection ? 'Area siap — klik Ekstrak Teks (OCR)' : 'Tarik kotak pada teks Arab / PDF yang ingin di-OCR' }}
        </span>
      </div>
      <div class="h-4 w-px bg-white/15"></div>
      <button
        type="button"
        @click="cancelCapture"
        class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-red-500/80 text-xs font-bold transition-colors flex items-center gap-1"
      >
        <span class="material-symbols-outlined text-sm">close</span>
        <span>Batal (Esc)</span>
      </button>
    </div>

    <!-- Error / Empty Draft State -->
    <div v-if="errorMsg" class="z-30 bg-white text-gray-900 p-6 rounded-2xl shadow-2xl max-w-sm text-center space-y-3">
      <span class="material-symbols-outlined text-4xl text-red-500">error</span>
      <p class="text-sm font-semibold">{{ errorMsg }}</p>
      <button
        @click="cancelCapture"
        class="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold"
      >
        Tutup
      </button>
    </div>

    <!-- Screenshot Canvas Stage -->
    <div
      v-else-if="screenshotUrl"
      ref="stageRef"
      class="relative w-full h-full flex items-center justify-center cursor-crosshair"
      @mousedown="onMouseDown"
    >
      <div class="relative inline-block max-w-full max-h-full">
        <img
          ref="imgRef"
          :src="screenshotUrl"
          alt="Captured Tab"
          draggable="false"
          @load="onImageLoad"
          class="block max-w-screen max-h-screen object-contain pointer-events-none"
        />

        <!-- Dimmed Overlay when no selection yet -->
        <div
          v-if="!hasSelection"
          class="absolute inset-0 bg-black/40 pointer-events-none"
        ></div>

        <!-- Selection Cutout Box (box-shadow dims outside area cleanly) -->
        <div
          v-if="hasSelection"
          class="absolute border-2 border-primary pointer-events-none"
          :style="{
            left: `${selectionRect.x}px`,
            top: `${selectionRect.y}px`,
            width: `${selectionRect.w}px`,
            height: `${selectionRect.h}px`,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)',
          }"
        >
          <!-- Corner Markers -->
          <span class="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-primary rounded-sm"></span>
          <span class="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-primary rounded-sm"></span>
          <span class="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-primary rounded-sm"></span>
          <span class="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-primary rounded-sm"></span>

          <!-- Size Badge -->
          <span class="absolute -top-6 left-0 px-1.5 py-0.5 rounded bg-primary text-white text-[10px] font-bold shadow">
            {{ Math.round(selectionRect.w) }} × {{ Math.round(selectionRect.h) }}
          </span>
        </div>
      </div>
    </div>

    <!-- Action Bar for Completed Selection -->
    <div
      v-if="hasValidSelection && !isDragging"
      class="fixed z-50 bg-gray-900/95 backdrop-blur-md text-white p-1.5 rounded-xl shadow-2xl border border-white/20 flex items-center gap-1.5"
      :style="actionBarStyle"
      @mousedown.stop
    >
      <button
        type="button"
        @click="confirmCapture"
        :disabled="isSubmitting"
        class="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-60"
      >
        <span v-if="isSubmitting" class="material-symbols-outlined text-sm animate-spin">progress_activity</span>
        <span v-else class="material-symbols-outlined text-sm">document_scanner</span>
        <span>{{ isSubmitting ? 'Memproses...' : 'Ekstrak Teks (OCR)' }}</span>
      </button>

      <button
        type="button"
        @click="resetSelection"
        class="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors"
      >
        Ulangi
      </button>

      <button
        type="button"
        @click="cancelCapture"
        class="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-red-500/70 transition-colors"
        title="Batal"
      >
        <span class="material-symbols-outlined text-base">close</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';

const DRAFT_KEY = 'bacokitab_screenshot_draft';

const screenshotUrl = ref('');
const draftMeta = ref(null);
const errorMsg = ref('');
const imgRef = ref(null);
const imgBounds = ref(null);

const isDragging = ref(false);
const startPoint = ref({ x: 0, y: 0 });
const currentPoint = ref({ x: 0, y: 0 });
const isSubmitting = ref(false);

const selectionRect = computed(() => {
  const x = Math.min(startPoint.value.x, currentPoint.value.x);
  const y = Math.min(startPoint.value.y, currentPoint.value.y);
  const w = Math.abs(currentPoint.value.x - startPoint.value.x);
  const h = Math.abs(currentPoint.value.y - startPoint.value.y);
  return { x, y, w, h };
});

const hasSelection = computed(() => selectionRect.value.w > 2 && selectionRect.value.h > 2);
const hasValidSelection = computed(() => selectionRect.value.w >= 16 && selectionRect.value.h >= 16);

const actionBarStyle = computed(() => {
  if (!imgBounds.value) return { bottom: '24px', left: '50%', transform: 'translateX(-50%)' };
  const r = selectionRect.value;
  const barWidth = 260;
  const barHeight = 44;

  let left = imgBounds.value.left + r.x + r.w - barWidth;
  if (left < 12) left = imgBounds.value.left + r.x;
  left = Math.max(12, Math.min(left, window.innerWidth - barWidth - 12));

  let top = imgBounds.value.top + r.y + r.h + 10;
  if (top + barHeight > window.innerHeight - 12) {
    top = Math.max(60, imgBounds.value.top + r.y - barHeight - 10);
  }

  return {
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
  };
});

const updateImageBounds = () => {
  if (!imgRef.value) return;
  const rect = imgRef.value.getBoundingClientRect();
  imgBounds.value = rect;
};

const onImageLoad = () => {
  updateImageBounds();
};

const clampToImage = (clientX, clientY) => {
  updateImageBounds();
  if (!imgBounds.value) return { x: 0, y: 0 };
  const b = imgBounds.value;
  const x = Math.max(0, Math.min(clientX - b.left, b.width));
  const y = Math.max(0, Math.min(clientY - b.top, b.height));
  return { x, y };
};

const onMouseDown = (e) => {
  if (e.button !== 0 || !imgRef.value) return;
  updateImageBounds();
  const pt = clampToImage(e.clientX, e.clientY);
  startPoint.value = pt;
  currentPoint.value = pt;
  isDragging.value = true;
};

const onWindowMouseMove = (e) => {
  if (!isDragging.value) return;
  currentPoint.value = clampToImage(e.clientX, e.clientY);
};

const onWindowMouseUp = () => {
  if (!isDragging.value) return;
  isDragging.value = false;
  if (!hasValidSelection.value) {
    resetSelection();
  }
};

const resetSelection = () => {
  startPoint.value = { x: 0, y: 0 };
  currentPoint.value = { x: 0, y: 0 };
};

const cancelCapture = async () => {
  try {
    await chrome.storage.local.remove([DRAFT_KEY]);
    await chrome.runtime.sendMessage({
      type: 'BACOKITAB_CANCEL_SCREENSHOT',
      sourceTabId: draftMeta.value?.sourceTabId,
      sourceWindowId: draftMeta.value?.sourceWindowId,
      returnMode: draftMeta.value?.returnMode,
    });
  } catch {
    window.close();
  }
};

const confirmCapture = async () => {
  if (!hasValidSelection.value || !imgRef.value || isSubmitting.value) return;
  isSubmitting.value = true;

  try {
    updateImageBounds();
    const img = imgRef.value;
    const b = imgBounds.value;
    const r = selectionRect.value;

    const scaleX = img.naturalWidth / b.width;
    const scaleY = img.naturalHeight / b.height;

    const sx = Math.max(0, Math.round(r.x * scaleX));
    const sy = Math.max(0, Math.round(r.y * scaleY));
    const sw = Math.max(1, Math.round(r.w * scaleX));
    const sh = Math.max(1, Math.round(r.h * scaleY));

    const maxDim = 1800;
    let outW = sw;
    let outH = sh;
    if (outW > maxDim || outH > maxDim) {
      if (outW > outH) {
        outH = Math.round((outH * maxDim) / outW);
        outW = maxDim;
      } else {
        outW = Math.round((outW * maxDim) / outH);
        outH = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

    const imageDataUrl = canvas.toDataURL('image/jpeg', 0.9);
    await chrome.storage.local.remove([DRAFT_KEY]);

    await chrome.runtime.sendMessage({
      type: 'BACOKITAB_SCREENSHOT_CROPPED',
      imageDataUrl,
      sourceTabId: draftMeta.value?.sourceTabId,
      sourceWindowId: draftMeta.value?.sourceWindowId,
      returnMode: draftMeta.value?.returnMode,
    });
  } catch (err) {
    errorMsg.value = err?.message || 'Gagal memotong hasil screenshot.';
    isSubmitting.value = false;
  }
};

const onKeyDown = (e) => {
  if (e.key === 'Escape') {
    cancelCapture();
  } else if (e.key === 'Enter' && hasValidSelection.value && !isDragging.value) {
    confirmCapture();
  }
};

onMounted(async () => {
  window.addEventListener('mousemove', onWindowMouseMove);
  window.addEventListener('mouseup', onWindowMouseUp);
  window.addEventListener('resize', updateImageBounds);
  window.addEventListener('keydown', onKeyDown);

  try {
    const res = await chrome.storage.local.get([DRAFT_KEY]);
    const draft = res?.[DRAFT_KEY];
    if (!draft?.dataUrl) {
      errorMsg.value = 'Screenshot tidak ditemukan atau sudah kadaluarsa.';
      return;
    }
    draftMeta.value = draft;
    screenshotUrl.value = draft.dataUrl;
  } catch {
    errorMsg.value = 'Gagal memuat gambar screenshot.';
  }
});

onUnmounted(() => {
  window.removeEventListener('mousemove', onWindowMouseMove);
  window.removeEventListener('mouseup', onWindowMouseUp);
  window.removeEventListener('resize', updateImageBounds);
  window.removeEventListener('keydown', onKeyDown);
});
</script>
