<script setup>
import { ref, onMounted } from 'vue';
import TheNavbar from './TheNavbar.vue';
import { useHead } from '@unhead/vue';
import { user } from '../lib/supabase.js';

useHead({
  title: 'Ekstensi Chrome BacoKitab - Download & Panduan Pasang',
  meta: [
    {
      name: 'description',
      content: 'Download gratis Chrome Extension BacoKitab untuk analisa I\'rab, blok teks web, dan screenshot OCR saat membaca PDF langsung dari browser.',
    },
  ],
});

const versionInfo = ref({
  version: '1.0.0',
  downloadUrl: '/downloads/bacokitab-extension.zip',
  notes: "Analisa I'rab & Detail Kata, Riwayat, Ikon Seleksi Teks Mengambang, dan Screenshot OCR PDF.",
  updatedAt: '',
});

onMounted(async () => {
  try {
    const res = await fetch('/extension-version.json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.version) {
        versionInfo.value = {
          ...versionInfo.value,
          ...data,
        };
      }
    }
  } catch {
    // Gunakan fallback info bawaan
  }
});
</script>

<template>
  <div class="min-h-screen flex flex-col bg-gray-50 dark:bg-background-dark">
    <TheNavbar />

    <main class="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8 pb-16 space-y-6">
      <!-- Top Back + Title -->
      <div class="flex items-center gap-3">
        <router-link
          :to="user ? '/home' : '/'"
          class="p-2 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 rounded-xl transition-colors text-gray-600 dark:text-gray-300 shadow-sm"
          title="Kembali"
        >
          <span class="material-symbols-outlined block">arrow_back</span>
        </router-link>
        <div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Ekstensi Chrome BacoKitab
          </h1>
          <p class="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Analisa I'rab langsung dari halaman web maupun kitab PDF tanpa membuka tab aplikasi.
          </p>
        </div>
      </div>

      <!-- Download Card -->
      <section class="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <img
              src="/menu_book.svg"
              alt="Logo BacoKitab"
              class="w-14 h-14 rounded-2xl shadow-md shrink-0"
            />
            <div class="space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <h2 class="text-lg font-extrabold text-gray-900 dark:text-white">
                  BacoKitab Extension
                </h2>
                <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                  v{{ versionInfo.version }}
                </span>
              </div>
              <p class="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                {{ versionInfo.notes }}
              </p>
            </div>
          </div>

          <a
            href="/downloads/bacokitab-extension.zip"
            download="bacokitab-extension.zip"
            class="inline-flex items-center justify-center gap-2 px-5 py-3 bg-primary hover:bg-primary/90 text-white font-bold text-sm rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98] shrink-0"
          >
            <span class="material-symbols-outlined text-xl">download</span>
            <span>Download Ekstensi (.zip)</span>
          </a>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
          <div class="p-3 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-700/60 flex items-start gap-2.5">
            <span class="material-symbols-outlined text-primary text-xl mt-0.5">touch_app</span>
            <div>
              <p class="text-xs font-bold text-gray-900 dark:text-white">Blok Teks Instan</p>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                Blok kalimat Arab di web, klik ikon BacoKitab untuk menyalin ke analisa.
              </p>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-700/60 flex items-start gap-2.5">
            <span class="material-symbols-outlined text-primary text-xl mt-0.5">screenshot_region</span>
            <div>
              <p class="text-xs font-bold text-gray-900 dark:text-white">Screenshot PDF (OCR)</p>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                Tarik kotak area kitab PDF scan untuk ekstrak teks Arab otomatis.
              </p>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-700/60 flex items-start gap-2.5">
            <span class="material-symbols-outlined text-primary text-xl mt-0.5">side_navigation</span>
            <div>
              <p class="text-xs font-bold text-gray-900 dark:text-white">Popup & Side Panel</p>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                Bisa tetap terbuka di sisi layar sambil membaca kitab atau website.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- Installation Guide -->
      <section class="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm space-y-4">
        <h3 class="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
          <span class="material-symbols-outlined text-primary">install_desktop</span>
          Cara Pasang Pertama Kali di Google Chrome
        </h3>

        <ol class="space-y-3 text-sm text-gray-700 dark:text-gray-300">
          <li class="flex items-start gap-3">
            <span class="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">1</span>
            <div>
              Klik tombol <strong>Download Ekstensi (.zip)</strong> di atas, lalu ekstrak file tersebut ke satu folder tetap di komputer Anda (jangan dihapus setelah dipasang).
            </div>
          </li>
          <li class="flex items-start gap-3">
            <span class="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">2</span>
            <div>
              Buka tab baru di Google Chrome dan kunjungi alamat:
              <code class="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-900 text-primary font-mono text-xs font-bold">chrome://extensions</code>
            </div>
          </li>
          <li class="flex items-start gap-3">
            <span class="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">3</span>
            <div>
              Aktifkan saklar <strong>Developer mode</strong> (Mode pengembang) di pojok kanan atas halaman tersebut.
            </div>
          </li>
          <li class="flex items-start gap-3">
            <span class="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">4</span>
            <div>
              Klik tombol <strong>Load unpacked</strong> (Muat yang belum dipaketkan), lalu pilih folder hasil ekstrak tadi. Ekstensi <strong>BacoKitab</strong> siap digunakan!
            </div>
          </li>
        </ol>

        <div class="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          <strong>Tips PDF Lokal (file://):</strong> Jika Anda ingin menggunakan fitur Screenshot OCR pada file PDF yang dibuka langsung dari komputer, klik <strong>Details</strong> pada ekstensi BacoKitab di <code class="font-mono">chrome://extensions</code> lalu aktifkan <strong>Allow access to file URLs</strong>.
        </div>
      </section>

      <!-- Update Guide -->
      <section class="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm space-y-3">
        <h3 class="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
          <span class="material-symbols-outlined text-emerald-600">system_update_alt</span>
          Cara Update Saat Ada Versi Baru
        </h3>
        <p class="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
          Ekstensi BacoKitab otomatis mengecek pembaruan dan menampilkan notifikasi jika ada versi baru:
        </p>
        <ol class="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
          <li>Download ulang file <code class="font-mono text-primary">bacokitab-extension.zip</code> dari halaman ini.</li>
          <li>Ekstrak dan timpa (<em>replace</em>) isi folder ekstensi lama Anda.</li>
          <li>Buka <code class="font-mono text-primary">chrome://extensions</code> lalu klik tombol <strong>Reload (↻)</strong> pada kartu BacoKitab.</li>
        </ol>
      </section>
    </main>
  </div>
</template>
