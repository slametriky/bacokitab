import { createRouter, createWebHistory } from 'vue-router';
import { nextTick } from 'vue';
import AboutPage from '../components/About.vue';
import LandingPage from '../components/LandingPage.vue';
import AppPage from '../components/AppPage.vue';
import HistoryPage from '../components/HistoryPage.vue';
import LoginPage from '../components/LoginPage.vue';
import PracticePage from '../components/PracticePage.vue';
import PracticeListPage from '../components/PracticeListPage.vue';
import HiwarPage from '../components/HiwarPage.vue';
import HiwarRoleplayPage from '../components/HiwarRoleplayPage.vue';
import TransactionLogsPage from '../components/TransactionLogsPage.vue';
import ChatPage from '../components/ChatPage.vue';
import HomePage from '../components/HomePage.vue';
import TashrifPage from '../components/TashrifPage.vue';
import AdminUsersPage from '../components/AdminUsersPage.vue';
import KitabLibraryPage from '../components/KitabLibraryPage.vue';
import KitabReaderPage from '../components/KitabReaderPage.vue';
import TurathLibraryPage from '../components/TurathLibraryPage.vue';
import TurathReaderPage from '../components/TurathReaderPage.vue';
import ExtensionDownloadPage from '../components/ExtensionDownloadPage.vue';
import { supabase } from '../lib/supabase.js';
import { trackPageView } from '../lib/analytics.js';

const routes = [
  {
    path: '/',
    name: 'Landing',
    component: LandingPage,
  },
  {
    path: '/home',
    name: 'Home',
    component: HomePage,
    meta: { requiresAuth: true },
  },
  {
    path: '/transaksi',
    name: 'TransactionLogs',
    component: TransactionLogsPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/analisa',
    name: 'App',
    component: AppPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/history',
    name: 'History',
    component: HistoryPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/latihan',
    name: 'PracticeList',
    component: PracticeListPage,
  },
  {
    path: '/latihan/:id',
    name: 'Practice',
    component: PracticePage,
  },
  {
    path: '/hiwar',
    name: 'Hiwar',
    component: HiwarPage,
  },
  {
    path: '/hiwar/:id',
    name: 'HiwarRoleplay',
    component: HiwarRoleplayPage,
  },
  {
    path: '/about',
    name: 'About',
    component: AboutPage,
  },
  {
    path: '/ekstensi',
    name: 'ExtensionDownload',
    component: ExtensionDownloadPage,
  },
  {
    path: '/login',
    name: 'Login',
    component: LoginPage,
  },
  {
    path: '/chat',
    name: 'Chat',
    component: ChatPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/tashrif',
    name: 'Tashrif',
    component: TashrifPage,
  },
  {
    path: '/kitab',
    name: 'KitabLibrary',
    component: KitabLibraryPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/kitab/:id',
    name: 'KitabReader',
    component: KitabReaderPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/kitab-digital',
    name: 'TurathLibrary',
    component: TurathLibraryPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/kitab-digital/:bookId',
    name: 'TurathReader',
    component: TurathReaderPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin',
    redirect: '/admin/users',
  },
  {
    path: '/admin/users',
    name: 'AdminUsers',
    component: AdminUsersPage,
    meta: { requiresAuth: true, requiresAdmin: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to, from, next) => {
  const { data: { session } } = await supabase.auth.getSession();
  
  // Jika user sudah login dan mencoba ke halaman login atau landing, redirect ke home
  if ((to.name === 'Login' || to.name === 'Landing') && session) {
    return next({ name: 'Home' });
  }

  // Jika halaman butuh admin
  if (to.meta.requiresAdmin) {
    if (!session) {
      return next({ name: 'Login' });
    }
    const { data: userData } = await supabase
      .from('users')
      .select('is_admin')
      .eq('id', session.user.id)
      .single();

    if (!userData?.is_admin) {
      return next({ name: 'Home' });
    }
  }

  // Jika halaman butuh auth tetapi user belum login, redirect ke login
  if (to.meta.requiresAuth && !session) {
    return next({ name: 'Login' });
  }

  next();
});

router.afterEach((to) => {
  nextTick(() => {
    trackPageView(to.fullPath, document.title);
  });
});

export default router;
