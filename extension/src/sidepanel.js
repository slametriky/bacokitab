import { createApp } from 'vue';
import './style.css';
import ExtensionApp from './ExtensionApp.vue';

createApp(ExtensionApp, { mode: 'sidepanel' }).mount('#app');
