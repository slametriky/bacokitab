<script setup>
import { ref, computed, onMounted } from "vue";
import {
  FwbCard,
  FwbBadge,
  FwbButton,
  FwbSpinner,
} from "flowbite-vue";
import TheNavbar from "./TheNavbar.vue";
import { user, getTokenPackages } from "../lib/supabase.js";
import { useHead } from "@unhead/vue";

useHead({
  title: "Beranda - BacoKitab",
});

const tokenPackages = ref([]);
const isLoadingPromo = ref(true);
const isPromoCollapsed = ref(true);
const showAllPackagesMobile = ref(false);

const loadDashboardTokenData = async () => {
  isLoadingPromo.value = true;
  try {
    tokenPackages.value = (await getTokenPackages()) || [];
  } finally {
    isLoadingPromo.value = false;
  }
};

const monthlyPackages = [
  {
    id: "monthly-30k",
    price: 10000,
    dailyTokens: 30000,
    durationLabel: "Aktif 30 hari",
    isRecommended: false,
  },
  {
    id: "monthly-50k",
    price: 15000,
    dailyTokens: 50000,
    durationLabel: "Aktif 30 hari",
    isRecommended: true,
  },
];

const lowestPriceText = computed(() => {
  const prices = [
    ...monthlyPackages.map((p) => Number(p.price) || 0),
    ...tokenPackages.value.map((p) => Number(p.price) || 0),
  ].filter((p) => p > 0);
  if (!prices.length) return "";
  return `Rp ${Math.min(...prices).toLocaleString("id-ID")}`;
});

const popularPackageIndex = computed(() => {
  const len = tokenPackages.value.length;
  if (len <= 1) return -1;
  return len === 2 ? 1 : Math.floor(len / 2);
});

const openWhatsAppOrder = (text) => {
  const waUrl = `https://wa.me/62895352414040?text=${encodeURIComponent(text)}`;
  window.open(waUrl, "_blank");
};

const buyMonthlyPackage = (pkg) => {
  const userEmail = user.value?.email || "Guest";
  const dailyStr = pkg.dailyTokens.toLocaleString("id-ID");
  const priceStr = pkg.price.toLocaleString("id-ID");
  const text = `Halo Admin, saya ingin membeli Paket Bulanan BacoKitab.\n\nPaket: ${dailyStr} Token / hari (${pkg.durationLabel})\nHarga: Rp ${priceStr}\nEmail Akun: ${userEmail}\n\nMohon info pembayarannya.`;
  openWhatsAppOrder(text);
};

const buyPackage = (pkg) => {
  const userEmail = user.value?.email || "Guest";
  const tokenAmountStr = (pkg.token_amount || 0).toLocaleString("id-ID");
  const priceStr = (pkg.price || 0).toLocaleString("id-ID");
  const text = `Halo Admin, saya ingin membeli paket token BacoKitab.\n\nPaket: ${tokenAmountStr} Token\nHarga: Rp ${priceStr}\nEmail Akun: ${userEmail}\n\nMohon info pembayarannya.`;
  openWhatsAppOrder(text);
};

onMounted(() => {
  const saved = sessionStorage.getItem("bacokitab_promo_collapsed");
  isPromoCollapsed.value = saved === null ? true : saved === "1";
  loadDashboardTokenData();
});

const togglePromoCollapse = () => {
  isPromoCollapsed.value = !isPromoCollapsed.value;
  sessionStorage.setItem("bacokitab_promo_collapsed", isPromoCollapsed.value ? "1" : "0");
};

const menus = [
  {
    title: "Analisa I'rab",
    description:
      "Analisa teks bahasa Arab, nahwu, shorof, dan i'rab dari teks atau foto.",
    icon: "analytics",
    link: "/analisa",
    color: "bg-blue-50/80 border border-blue-100 text-blue-600 dark:bg-blue-950/40 dark:border-blue-900/40 dark:text-blue-400",
  },
  {
    title: "Tashrif",
    description:
      "Jelajahi perubahan bentuk kata bahasa Arab dengan tashrif istilahi dan lughawi.",
    icon: "auto_stories",
    link: "/tashrif",
    color:
      "bg-indigo-50/80 border border-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:border-indigo-900/40 dark:text-indigo-400",
  },
  {
    title: "Chat AI",
    description:
      "Tanya jawab seputar tata bahasa Arab dengan asisten AI pintar.",
    icon: "chat",
    link: "/chat",
    color:
      "bg-purple-50/80 border border-purple-100 text-purple-600 dark:bg-purple-950/40 dark:border-purple-900/40 dark:text-purple-400",
  },
  {
    title: "Latihan",
    description: "Uji pemahaman Anda dengan soal-soal latihan interaktif.",
    icon: "menu_book",
    link: "/latihan",
    color:
      "bg-amber-50/80 border border-amber-100 text-amber-600 dark:bg-amber-950/40 dark:border-amber-900/40 dark:text-amber-400",
  },
  {
    title: "Kitab Digital",
    description: "Akses ribuan kitab Arab klasik secara langsung dalam teks digital murni.",
    icon: "library_books",
    link: "/kitab-digital",
    color:
      "bg-amber-50/80 border border-amber-100 text-amber-600 dark:bg-amber-950/40 dark:border-amber-900/40 dark:text-amber-400",
  },
  {
    title: "Kitab PDF",
    description: "Simpan daftar link kitab PDF dan baca langsung di aplikasi.",
    icon: "picture_as_pdf",
    link: "/kitab",
    color:
      "bg-rose-50/80 border border-rose-100 text-rose-600 dark:bg-rose-950/40 dark:border-rose-900/40 dark:text-rose-400",
  },
  {
    title: "Ekstensi Chrome",
    description: "Pasang ekstensi Chrome untuk analisa teks web & screenshot PDF instan.",
    icon: "extension",
    link: "/ekstensi",
    color:
      "bg-sky-50/80 border border-sky-100 text-sky-600 dark:bg-sky-950/40 dark:border-sky-900/40 dark:text-sky-400",
  },
  {
    title: "Support",
    description: "Butuh bantuan atau punya saran? Silahkan hubungi Developer.",
    icon: "support_agent",
    link: "https://wa.me/62895352414040?text=Assalamualaikum...",
    color: "bg-emerald-50/80 border border-emerald-100 text-emerald-600 dark:bg-emerald-950/40 dark:border-emerald-900/40 dark:text-emerald-400",
    external: true
  },
];
</script>

<template>
  <div class="min-h-screen flex flex-col bg-gradient-to-b from-[#fbf6ee] via-[#f5ebda] to-[#ecdcc4] dark:from-[#17120a] dark:via-[#221b0e] dark:to-[#16110a]">
    <TheNavbar />

    <main class="flex-1 max-w-3xl mx-auto w-full px-4 py-6 sm:py-8 pb-24 space-y-6">
      <!-- Flowbite Card Pengumuman Promosi Paket Token -->
      <FwbCard
        aria-label="Pengumuman Promo Paket Token"
        class="!max-w-none w-full !rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-md"
      >
        <!-- Flowbite Card Header -->
        <div
          @click="togglePromoCollapse"
          :class="[
            'p-4 sm:p-5 bg-gradient-to-r from-blue-50 via-indigo-50/70 to-amber-50/70 dark:from-gray-800 dark:via-gray-800 dark:to-gray-900 flex items-center justify-between gap-3 cursor-pointer select-none',
            !isPromoCollapsed ? 'border-b border-gray-100 dark:border-gray-700' : ''
          ]"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <span class="material-symbols-outlined text-[22px] sm:text-2xl">workspace_premium</span>
            </div>
            <div class="min-w-0 space-y-1">
              <h2 class="text-sm sm:text-lg font-extrabold text-gray-900 dark:text-white leading-snug">
                <template v-if="isPromoCollapsed">
                  Promo Paket 30 Hari &amp; Token
                  <span v-if="lowestPriceText" class="text-blue-600 dark:text-blue-400">mulai {{ lowestPriceText }}</span>
                </template>
                <template v-else>
                  Pilih Paket 30 Hari atau Token Sekali Beli
                </template>
              </h2>
              <div v-if="!isPromoCollapsed" class="flex flex-wrap items-center gap-1.5">
                <FwbBadge type="green" size="xs" class="font-medium py-0.5">
                  <template #icon>
                    <span class="material-symbols-outlined text-[13px] mr-1">check_circle</span>
                  </template>
                  Analisa sampai 1.000 karakter (untuk semua paket)
                </FwbBadge>
              </div>
            </div>
          </div>

          <FwbButton
            color="alternative"
            size="xs"
            pill
            @click.stop="togglePromoCollapse"
            class="shrink-0 inline-flex items-center gap-1"
            :aria-expanded="!isPromoCollapsed"
          >
            <span class="sm:hidden">{{ isPromoCollapsed ? "Lihat" : "Tutup" }}</span>
            <span class="hidden sm:inline">{{ isPromoCollapsed ? "Lihat Paket" : "Ringkas" }}</span>
            <span
              class="material-symbols-outlined text-[18px] transition-transform duration-200"
              :class="{ 'rotate-180': !isPromoCollapsed }"
            >
              expand_more
            </span>
          </FwbButton>
        </div>

        <!-- Flowbite Card Body -->
        <div v-show="!isPromoCollapsed" class="p-4 sm:p-5 space-y-5">
          <!-- Section 1: Promo Paket Bulanan (Token Harian) -->
          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[18px] text-cyan-600 dark:text-cyan-400">calendar_month</span>
                <h3 class="text-xs sm:text-sm font-extrabold text-gray-800 dark:text-gray-100 uppercase tracking-wide">
                  Paket 30 Hari (Kuota Harian)
                </h3>
              </div>
              <FwbBadge type="indigo" size="xs" class="font-bold">
                Aktif 30 Hari
              </FwbBadge>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FwbCard
                v-for="mPkg in monthlyPackages"
                :key="mPkg.id"
                :class="[
                  '!max-w-none w-full !rounded-xl !shadow-sm transition-all relative',
                  mPkg.isRecommended
                    ? '!border-cyan-500 ring-1 ring-cyan-500/30 !bg-cyan-50/40 dark:!bg-cyan-950/20'
                    : 'hover:!border-cyan-300 dark:hover:!border-cyan-700'
                ]"
              >
                <div class="p-3.5 sm:p-4 flex sm:flex-col items-center sm:items-stretch justify-between gap-3">
                  <div class="min-w-0 flex-1 space-y-1">
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-baseline gap-1 flex-wrap">
                        <span class="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
                          Rp {{ mPkg.price.toLocaleString("id-ID") }}
                        </span>
                        <span class="text-[11px] font-medium text-gray-500 dark:text-gray-400">/ 30 hari</span>
                      </div>
                      <FwbBadge
                        v-if="mPkg.isRecommended"
                        type="green"
                        size="xs"
                        class="font-bold uppercase tracking-wider shrink-0"
                      >
                        Lebih Hemat
                      </FwbBadge>
                    </div>

                    <p class="text-xs sm:text-sm font-bold text-cyan-700 dark:text-cyan-400 flex items-center gap-1">
                      <span class="material-symbols-outlined text-[15px]">bolt</span>
                      <span>{{ mPkg.dailyTokens.toLocaleString("id-ID") }} Token / hari</span>
                    </p>
                    <p class="text-[11px] text-gray-500 dark:text-gray-400">
                      {{ mPkg.durationLabel }} • Reset setiap hari
                    </p>
                  </div>

                  <FwbButton
                    @click="buyMonthlyPackage(mPkg)"
                    :gradient="mPkg.isRecommended ? 'cyan-blue' : null"
                    color="default"
                    :outline="!mPkg.isRecommended"
                    size="sm"
                    class="shrink-0 sm:w-full inline-flex items-center justify-center font-bold"
                  >
                    <template #prefix>
                      <span class="material-symbols-outlined text-[16px]">shopping_bag</span>
                    </template>
                    Beli
                  </FwbButton>
                </div>
              </FwbCard>
            </div>
          </div>

          <!-- Section 2: Paket Token Premium (Sekali Beli) -->
          <div class="space-y-2.5 pt-4 border-t border-gray-100 dark:border-gray-700">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[18px] text-blue-600 dark:text-blue-400">generating_tokens</span>
                  <h3 class="text-xs sm:text-sm font-extrabold text-gray-800 dark:text-gray-100 uppercase tracking-wide">
                    Paket Token Premium
                  </h3>
                </div>
                <FwbBadge type="yellow" size="xs" class="font-bold">
                  Sekali Beli
                </FwbBadge>
              </div>

              <div class="flex flex-wrap gap-1.5">
                <FwbBadge type="default" size="xs" class="font-medium py-0.5">
                  <template #icon>
                    <span class="material-symbols-outlined text-[13px] mr-1">auto_awesome</span>
                  </template>
                  Analisa I'rab lebih akurat
                </FwbBadge>
              </div>
            </div>

            <!-- Loading State -->
            <div v-if="isLoadingPromo" class="flex items-center justify-center gap-2.5 py-6 text-sm text-gray-500 dark:text-gray-400">
              <FwbSpinner size="6" color="blue" />
              <span>Memuat paket token...</span>
            </div>

            <!-- Flowbite Pricing Cards Grid (Responsive: compact stack on HP, 3 columns on Tablet/Desktop) -->
            <div v-else-if="tokenPackages.length > 0" class="space-y-3">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FwbCard
                v-for="(pkg, idx) in tokenPackages"
                :key="pkg.id"
                :class="[
                  '!max-w-none w-full !rounded-xl !shadow-sm transition-all relative',
                  idx === popularPackageIndex
                    ? '!border-blue-500 ring-1 ring-blue-500/30 !bg-blue-50/40 dark:!bg-blue-950/20'
                    : 'hover:!border-blue-300 dark:hover:!border-blue-700',
                  !showAllPackagesMobile && idx > 1 ? 'hidden sm:block' : ''
                ]"
              >
                <div class="p-3.5 sm:p-4 flex sm:flex-col items-center sm:items-stretch justify-between gap-3">
                  <!-- Popular Ribbon on Desktop -->
                  <div v-if="idx === popularPackageIndex" class="hidden sm:flex justify-end -mt-1 -mb-2">
                    <FwbBadge type="default" size="xs" class="font-bold uppercase tracking-wider">
                      Terlaris
                    </FwbBadge>
                  </div>

                  <div class="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
                        Rp {{ (pkg.price || 0).toLocaleString("id-ID") }}
                      </span>
                      <FwbBadge
                        v-if="idx === popularPackageIndex"
                        type="default"
                        size="xs"
                        class="sm:hidden font-bold uppercase"
                      >
                        Terlaris
                      </FwbBadge>
                    </div>
                    <p class="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 truncate">
                      {{ (pkg.token_amount || 0).toLocaleString("id-ID") }} Token
                    </p>
                    <p class="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                      ~{{ Math.round(((pkg.token_amount || 0) / 5000) * 400).toLocaleString("id-ID") }} karakter
                    </p>
                  </div>

                  <FwbButton
                    @click="buyPackage(pkg)"
                    :gradient="idx === popularPackageIndex ? 'purple-blue' : null"
                    :color="idx === popularPackageIndex ? 'default' : 'default'"
                    :outline="idx !== popularPackageIndex"
                    size="sm"
                    class="shrink-0 sm:w-full inline-flex items-center justify-center font-bold"
                  >
                    <template #prefix>
                      <span class="material-symbols-outlined text-[16px]">shopping_bag</span>
                    </template>
                    Beli
                  </FwbButton>
                </div>
              </FwbCard>
            </div>

            <!-- Mobile Show All Packages Toggle -->
            <FwbButton
              v-if="tokenPackages.length > 2"
              color="alternative"
              size="xs"
              class="w-full sm:hidden inline-flex items-center justify-center gap-1 font-bold"
              @click="showAllPackagesMobile = !showAllPackagesMobile"
            >
              <span>{{ showAllPackagesMobile ? "Tampilkan Lebih Sedikit" : `Lihat Semua ${tokenPackages.length} Paket` }}</span>
              <template #suffix>
                <span class="material-symbols-outlined text-base transition-transform" :class="{ 'rotate-180': showAllPackagesMobile }">
                  expand_more
                </span>
              </template>
            </FwbButton>
            </div>
          </div>
        </div>
      </FwbCard>

      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 gap-3 sm:gap-4">
        <template v-for="menu in menus" :key="menu.title">
          <router-link
            v-if="!menu.external"
            :to="menu.link"
            class="bg-white dark:bg-[#22190f] rounded-2xl p-4 sm:p-5 border border-[#e5d4b5] dark:border-[#42321c] hover:border-[#c59a3f] dark:hover:border-[#d9ad4f] shadow-[0_6px_22px_-4px_rgba(180,130,40,0.08)] hover:shadow-[0_14px_32px_-6px_rgba(200,145,45,0.22)] hover:-translate-y-0.5 transition-all duration-300 group flex flex-col items-center sm:items-start text-center sm:text-left gap-3 sm:gap-4 active:scale-[0.98]"
          >
            <div
              :class="[
                'w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 mx-auto sm:mx-0 shadow-sm',
                menu.color,
              ]"
            >
              <span class="material-symbols-outlined text-2xl">{{ menu.icon }}</span>
            </div>
            <div class="w-full">
              <h3 class="text-base sm:text-lg font-bold text-[#2e200f] dark:text-[#fcf7ee] group-hover:text-[#b38428] dark:group-hover:text-[#e0b75d] transition-colors">
                {{ menu.title }}
              </h3>
              <p class="hidden sm:block text-sm text-[#83683f] dark:text-[#c9b493] leading-relaxed mt-1">
                {{ menu.description }}
              </p>
            </div>
          </router-link>
          <a
            v-else
            :href="menu.link"
            target="_blank"
            rel="noopener noreferrer"
            class="bg-white dark:bg-[#22190f] rounded-2xl p-4 sm:p-5 border border-[#e5d4b5] dark:border-[#42321c] hover:border-[#c59a3f] dark:hover:border-[#d9ad4f] shadow-[0_6px_22px_-4px_rgba(180,130,40,0.08)] hover:shadow-[0_14px_32px_-6px_rgba(200,145,45,0.22)] hover:-translate-y-0.5 transition-all duration-300 group flex flex-col items-center sm:items-start text-center sm:text-left gap-3 sm:gap-4 active:scale-[0.98]"
          >
            <div
              :class="[
                'w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 mx-auto sm:mx-0 shadow-sm',
                menu.color,
              ]"
            >
              <span class="material-symbols-outlined text-2xl">{{ menu.icon }}</span>
            </div>
            <div class="w-full">
              <h3 class="text-base sm:text-lg font-bold text-[#2e200f] dark:text-[#fcf7ee] group-hover:text-[#b38428] dark:group-hover:text-[#e0b75d] transition-colors">
                {{ menu.title }}
              </h3>
              <p class="hidden sm:block text-sm text-[#83683f] dark:text-[#c9b493] leading-relaxed mt-1">
                {{ menu.description }}
              </p>
            </div>
          </a>
        </template>
      </div>
    </main>
  </div>
</template>
