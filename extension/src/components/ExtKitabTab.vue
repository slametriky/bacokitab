<template>
  <div class="h-full flex flex-col">
    <!-- LIST / SEARCH MODE -->
    <template v-if="!activeBook">
      <form @submit.prevent="executeSearch()" class="flex gap-2 shrink-0">
        <div class="relative flex-1">
          <span class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
            <span class="material-symbols-outlined text-base">search</span>
          </span>
          <input
            type="text"
            v-model="searchQuery"
            dir="auto"
            placeholder="Cari judul kitab Arab (contoh: الآجرومية)..."
            class="w-full pl-9 pr-9 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-primary outline-none"
          />
          <button
            v-if="searchQuery"
            type="button"
            @click="searchQuery = ''"
            class="absolute inset-y-0 right-0 flex items-center justify-center w-8 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <span class="material-symbols-outlined text-sm">close</span>
          </button>
        </div>
        <button
          type="submit"
          :disabled="isSearching || !searchQuery.trim()"
          class="px-3.5 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary/90 disabled:opacity-50 shrink-0"
        >
          Cari
        </button>
      </form>

      <!-- Quick Chips -->
      <div class="flex items-center gap-1.5 overflow-x-auto ext-scrollbar py-2 shrink-0">
        <button
          v-for="chip in QUICK_KITAB_CHIPS"
          :key="chip.name"
          type="button"
          @click="executeSearch(chip.query)"
          class="px-2.5 py-1 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-amber-400 text-xs font-arabic text-gray-800 dark:text-gray-200 shrink-0 transition-colors"
        >
          {{ chip.name }}
        </button>
      </div>

      <!-- Results Area -->
      <div class="flex-1 overflow-y-auto ext-scrollbar space-y-2.5 pt-1 min-h-0">
        <div v-if="isSearching" class="py-12 text-center text-gray-500 space-y-2">
          <span class="material-symbols-outlined animate-spin text-3xl text-primary">progress_activity</span>
          <p class="text-xs">Mencari kitab di Turath...</p>
        </div>

        <div v-else-if="!hasSearched" class="py-12 text-center text-gray-400 space-y-2">
          <span class="material-symbols-outlined text-4xl opacity-40">library_books</span>
          <p class="text-xs px-4">Ketik judul kitab Arab atau pilih rekomendasi di atas untuk membaca langsung di extension.</p>
        </div>

        <div v-else-if="results.length === 0" class="py-12 text-center text-gray-400 space-y-1">
          <span class="material-symbols-outlined text-3xl opacity-50">search_off</span>
          <p class="text-xs">Kitab tidak ditemukan.</p>
        </div>

        <div
          v-else
          v-for="book in results"
          :key="book.bookId"
          @click="openBook(book.bookId, book.page || 1)"
          class="p-3 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-amber-400 cursor-pointer transition-all space-y-1.5 shadow-sm"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              ID: {{ book.bookId }}
            </span>
            <span
              v-if="book.matchType === 'title'"
              class="text-[10px] font-bold text-emerald-600 dark:text-emerald-400"
            >
              Judul Cocok
            </span>
          </div>
          <h3 class="font-arabic text-base font-bold text-gray-900 dark:text-white text-right leading-relaxed" dir="rtl">
            {{ book.bookName }}
          </h3>
          <p class="text-[11px] text-gray-500 dark:text-gray-400 truncate">
            {{ book.authorName }}
          </p>
        </div>
      </div>
    </template>

    <!-- READER MODE -->
    <template v-else>
      <!-- Reader Top Bar -->
      <div class="flex items-center justify-between gap-2 pb-2 border-b border-gray-200 dark:border-gray-800 shrink-0">
        <button
          @click="closeBook"
          class="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-lg text-gray-600 dark:text-gray-300 shrink-0"
          title="Kembali ke Pencarian Kitab"
        >
          <span class="material-symbols-outlined text-lg">arrow_back</span>
        </button>

        <div class="min-w-0 flex-1 text-right">
          <h3 class="font-arabic text-sm font-bold text-gray-900 dark:text-white truncate" dir="rtl">
            {{ activeBook.name }}
          </h3>
          <p class="text-[10px] text-gray-400 truncate">Hal. {{ currentPage }} / {{ activeBook.totalPages }}</p>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button
            @click="fontSize = Math.max(14, fontSize - 2)"
            class="px-1.5 py-1 rounded bg-gray-100 dark:bg-gray-800 text-[11px] font-bold"
          >
            A-
          </button>
          <button
            @click="fontSize = Math.min(30, fontSize + 2)"
            class="px-1.5 py-1 rounded bg-gray-100 dark:bg-gray-800 text-[11px] font-bold"
          >
            A+
          </button>
        </div>
      </div>

      <!-- Page Content -->
      <div
        class="relative flex-1 overflow-y-auto ext-scrollbar py-3 px-2 bg-[#fcfaf2] dark:bg-gray-900 rounded-xl my-2 border border-amber-200/60 dark:border-gray-800 min-h-0"
        @mouseup="handleTextSelection"
      >
        <div v-if="isPageLoading" class="py-16 text-center text-gray-400 space-y-2">
          <span class="material-symbols-outlined animate-spin text-3xl text-primary">progress_activity</span>
          <p class="text-xs">Memuat halaman {{ currentPage }}...</p>
        </div>

        <div v-else-if="pageError" class="py-10 text-center text-red-500 text-xs space-y-2">
          <p>{{ pageError }}</p>
          <button @click="loadPage(currentPage)" class="px-3 py-1 bg-primary text-white rounded-lg font-bold">
            Coba Lagi
          </button>
        </div>

        <div v-else class="space-y-3">
          <div v-if="pageData?.headings?.length" class="border-b border-amber-200/60 dark:border-gray-800 pb-2 text-right">
            <p
              v-for="(h, i) in pageData.headings"
              :key="i"
              class="font-arabic font-bold text-amber-800 dark:text-amber-300 text-sm"
              dir="rtl"
            >
              {{ h }}
            </p>
          </div>

          <div
            class="font-arabic text-right whitespace-pre-wrap select-text text-[#2c251d] dark:text-gray-100 px-1"
            :style="{ fontSize: `${fontSize}px`, lineHeight: '2.2' }"
            dir="rtl"
          >
            {{ pageData?.text || 'Halaman kosong.' }}
          </div>
        </div>
      </div>

      <!-- Floating Selection Bar / Page Footer Controls -->
      <div v-if="selectedText" class="mb-2 p-2 rounded-xl bg-gray-900 text-white flex items-center justify-between gap-2 shrink-0">
        <span class="text-[11px] text-amber-300 font-semibold truncate">
          {{ selectedText.length }} karakter dipilih
        </span>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            @click="$emit('analyze-text', selectedText); selectedText = ''"
            class="px-3 py-1 bg-primary hover:bg-primary/90 rounded-lg text-[11px] font-bold flex items-center gap-1"
          >
            <span class="material-symbols-outlined text-sm">analytics</span>
            <span>Analisa Pilihan</span>
          </button>
          <button @click="selectedText = ''" class="p-1 text-gray-400 hover:text-white">
            <span class="material-symbols-outlined text-sm">close</span>
          </button>
        </div>
      </div>

      <!-- Page Navigation -->
      <div class="flex items-center justify-between gap-2 pt-1 shrink-0">
        <div class="flex items-center gap-1">
          <button
            @click="loadPage(currentPage - 1)"
            :disabled="currentPage <= 1 || isPageLoading"
            class="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 disabled:opacity-40"
          >
            <span class="material-symbols-outlined text-base">chevron_left</span>
          </button>
          <button
            @click="loadPage(currentPage + 1)"
            :disabled="currentPage >= activeBook.totalPages || isPageLoading"
            class="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 disabled:opacity-40"
          >
            <span class="material-symbols-outlined text-base">chevron_right</span>
          </button>
        </div>

        <button
          @click="$emit('analyze-text', pageData?.text || '')"
          :disabled="!pageData?.text"
          class="px-3 py-1.5 rounded-lg bg-primary text-white text-[11px] font-bold flex items-center gap-1 disabled:opacity-50"
        >
          <span class="material-symbols-outlined text-sm">analytics</span>
          <span>Analisa Halaman</span>
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import {
  QUICK_KITAB_CHIPS,
  searchTurath,
  getTurathBook,
  getTurathPage,
} from '../extApi.js';

defineEmits(['analyze-text']);

const searchQuery = ref('');
const isSearching = ref(false);
const hasSearched = ref(false);
const results = ref([]);

const activeBook = ref(null);
const currentPage = ref(1);
const pageData = ref(null);
const isPageLoading = ref(false);
const pageError = ref('');
const fontSize = ref(18);
const selectedText = ref('');

const executeSearch = async (customQuery) => {
  const q = (customQuery !== undefined ? customQuery : searchQuery.value).trim();
  if (!q) return;

  searchQuery.value = q;
  isSearching.value = true;
  hasSearched.value = true;

  try {
    const res = await searchTurath(q);
    results.value = res.uniqueBooks || [];
  } catch (err) {
    console.error('Search error:', err);
    results.value = [];
  } finally {
    isSearching.value = false;
  }
};

const openBook = async (bookId, page = 1) => {
  selectedText.value = '';
  isPageLoading.value = true;
  pageError.value = '';

  try {
    const info = await getTurathBook(bookId);
    activeBook.value = info;
    await loadPage(page);
  } catch (err) {
    pageError.value = err?.message || 'Gagal membuka kitab.';
    isPageLoading.value = false;
  }
};

const loadPage = async (page) => {
  if (!activeBook.value || page < 1) return;
  isPageLoading.value = true;
  pageError.value = '';
  selectedText.value = '';

  try {
    const data = await getTurathPage(activeBook.value.id, page);
    pageData.value = data;
    currentPage.value = Number(page);
  } catch (err) {
    pageError.value = err?.message || 'Gagal memuat halaman.';
  } finally {
    isPageLoading.value = false;
  }
};

const closeBook = () => {
  activeBook.value = null;
  pageData.value = null;
  selectedText.value = '';
};

const handleTextSelection = () => {
  const sel = window.getSelection()?.toString()?.trim();
  if (sel && sel.length >= 2) {
    selectedText.value = sel;
  }
};
</script>
