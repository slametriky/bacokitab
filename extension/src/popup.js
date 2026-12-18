import { createApp } from 'vue';
import './style.css';
import ExtensionApp from './ExtensionApp.vue';

const params = new URLSearchParams(window.location.search);
const isFloating = params.get('floating') === '1';

if (isFloating) {
  document.body.classList.remove('w-[420px]', 'h-[580px]');
  document.body.classList.add('w-full', 'h-screen');
}

createApp(ExtensionApp, { mode: isFloating ? 'floating' : 'popup' }).mount('#app');
