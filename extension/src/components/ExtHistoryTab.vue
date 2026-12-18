<template>
  <div class="h-full flex flex-col">
    <!-- Detail View -->
    <template v-if="selectedItem">
      <div class="flex items-center gap-2 pb-2.5 border-b border-gray-200 dark:border-gray-800 shrink-0">
        <button
          @click="selectedItem = null"
          class="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300"
        >
          <span class="material-symbols-outlined text-lg">arrow_back</span>
        </button>
        <h3 class="text-xs font-extrabold text-gray-900 dark:text-white flex-1 truncate">
          Detail Riwayat Analisa
        </h3>
        <button
          @click="$emit('load-into-analisa', selectedItem)"
          class="px-2.5 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-[11px] font-bold"
        >
          Muat ke Analisa
        </button>
      </div>

      <div class="flex-1 overflow-y-auto ext-scrollbar py-3 min-h-0">
        <ExtResultView :result="selectedItem.result_data" />
      </div>
    </template>

    <!-- List View -->
    <template v-else>
      <div class="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-gray-800 shrink-0">
        <h2 class="text-xs font-extrabold text-gray-800 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
          <span class="material-symbols-outlined text-primary text-lg">history</span>
          <span>Riwayat Analisa</span>
        </h2>
        <button
          @click="fetchHistory(true)"
          :disabled="isLoading"
          class="text-[11px] font-semibold text-gray-500 hover:text-primary flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <span class="material-symbols-outlined text-sm" :class="{ 'animate-spin': isLoading }">refresh</span>
          <span>Muat Ulang</span>
        </button>
      </div>

      <div class="flex-1 overflow-y-auto ext-scrollbar py-2.5 space-y-2.5 min-h-0">
        <div v-if="isLoading && history.length === 0" class="py-12 text-center">
          <span class="material-symbols-outlined animate-spin text-3xl text-primary">progress_activity</span>
        </div>

        <div v-else-if="history.length === 0" class="py-12 text-center text-gray-400 space-y-1.5">
          <span class="material-symbols-outlined text-4xl opacity-40">history</span>
          <p class="text-xs">Belum ada riwayat analisa.</p>
        </div>

        <div
          v-else
          v-for="item in history"
          :key="item.id"
          @click="selectedItem = item"
          class="p-3.5 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-primary/40 cursor-pointer transition-all space-y-2 shadow-sm"
        >
          <div class="flex items-center justify-between text-[10px] text-gray-400 font-semibold">
            <span>{{ formatDate(item.created_at) }}</span>
            <span class="material-symbols-outlined text-sm text-primary">chevron_right</span>
          </div>
          <p class="arabic-text text-base text-right text-[#111814] dark:text-white line-clamp-2 leading-[2rem]" dir="rtl">
            {{ item.input_text }}
          </p>
          <p v-if="item.result_data?.terjemahan" class="text-[11px] text-gray-500 dark:text-gray-400 italic line-clamp-1">
            "{{ item.result_data.terjemahan }}"
          </p>
        </div>

        <button
          v-if="hasMore && history.length > 0"
          @click="fetchHistory(false)"
          :disabled="isLoading"
          class="w-full py-2 text-xs font-bold text-primary hover:bg-primary/10 rounded-xl transition-colors"
        >
          {{ isLoading ? 'Memuat...' : 'Muat Lebih Banyak' }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import ExtResultView from './ExtResultView.vue';
import { user, getAnalysisHistory } from '../extSupabase.js';

defineEmits(['load-into-analisa']);

const history = ref([]);
const isLoading = ref(false);
const page = ref(0);
const hasMore = ref(true);
const selectedItem = ref(null);

const fetchHistory = async (reset = false) => {
  if (!user.value?.id || isLoading.value) return;
  if (reset) {
    page.value = 0;
    hasMore.value = true;
    history.value = [];
  }
  if (!hasMore.value) return;

  isLoading.value = true;
  try {
    const rows = await getAnalysisHistory(user.value.id, page.value, 12);
    if (rows.length < 12) hasMore.value = false;
    history.value = [...history.value, ...rows];
    page.value++;
  } finally {
    isLoading.value = false;
  }
};

const formatDate = (iso) => {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

onMounted(() => {
  fetchHistory(true);
});
</script>
