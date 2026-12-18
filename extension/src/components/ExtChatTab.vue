<template>
  <div class="h-full flex flex-col">
    <!-- Chat Header -->
    <div class="flex items-center justify-between px-1 pb-2 border-b border-gray-200 dark:border-gray-800 shrink-0">
      <div class="flex items-center gap-1.5">
        <span class="material-symbols-outlined text-primary text-lg">chat</span>
        <h2 class="text-xs font-extrabold text-gray-800 dark:text-white uppercase tracking-wider">Chat AI Nahwu</h2>
      </div>
      <button
        v-if="messages.length > 1"
        @click="resetChat"
        class="text-[11px] font-semibold text-gray-500 hover:text-primary flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        <span class="material-symbols-outlined text-sm">refresh</span>
        <span>Obrolan Baru</span>
      </button>
    </div>

    <!-- Messages -->
    <div ref="messagesBox" class="flex-1 overflow-y-auto ext-scrollbar py-3 space-y-3 min-h-0">
      <div
        v-for="(msg, idx) in messages"
        :key="idx"
        class="flex"
        :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
      >
        <div
          class="max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm"
          :class="
            msg.role === 'user'
              ? 'bg-primary text-white rounded-br-sm'
              : 'bg-white dark:bg-gray-900 text-[#111814] dark:text-gray-100 border border-gray-200 dark:border-gray-800 rounded-bl-sm'
          "
        >
          <p v-if="msg.role === 'user'" dir="auto" class="whitespace-pre-wrap leading-relaxed">{{ msg.content }}</p>
          <div
            v-else
            dir="auto"
            class="whitespace-pre-wrap leading-relaxed"
            v-html="formatResponse(msg.content)"
          ></div>
        </div>
      </div>

      <div v-if="isLoading" class="flex justify-start">
        <div class="rounded-2xl rounded-bl-sm px-3.5 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex items-center gap-1">
          <div class="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce"></div>
          <div class="w-1.5 h-1.5 rounded-full bg-primary/70 animate-bounce" style="animation-delay: 150ms"></div>
          <div class="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style="animation-delay: 300ms"></div>
        </div>
      </div>
    </div>

    <!-- Input Form -->
    <form @submit.prevent="sendMessage" class="pt-2 shrink-0">
      <div class="flex items-end gap-2 bg-white dark:bg-gray-900 rounded-2xl border border-primary/20 p-1.5 shadow-sm focus-within:ring-2 focus-within:ring-primary/30">
        <textarea
          ref="inputRef"
          v-model="inputText"
          rows="1"
          dir="auto"
          placeholder="Tanya seputar I'rab, Nahwu, Shorof..."
          class="flex-1 bg-transparent border-none focus:ring-0 resize-none py-2 px-2.5 max-h-24 text-xs text-[#111814] dark:text-white outline-none"
          :disabled="isLoading"
          @keydown.enter.exact.prevent="sendMessage"
        ></textarea>
        <button
          type="submit"
          :disabled="!inputText.trim() || isLoading"
          class="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shrink-0 hover:brightness-110 active:scale-95 disabled:opacity-50"
        >
          <span class="material-symbols-outlined text-base">arrow_upward</span>
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue';
import { sendChatMessage } from '../extApi.js';

const emit = defineEmits(['refresh-stats']);

const INITIAL_MESSAGE = {
  role: 'assistant',
  content: 'Ahlan wa sahlan! Saya asisten AI BacoKitab. Tanyakan apa saja seputar I\'rab, Nahwu, Shorof, atau terjemahan bahasa Arab.',
};

const messages = ref([{ ...INITIAL_MESSAGE }]);
const inputText = ref('');
const isLoading = ref(false);
const messagesBox = ref(null);

const scrollToBottom = async () => {
  await nextTick();
  if (messagesBox.value) {
    messagesBox.value.scrollTop = messagesBox.value.scrollHeight;
  }
};

const sendMessageWithText = async (customText) => {
  const text = (customText ?? inputText.value).trim();
  if (!text || isLoading.value) return;

  messages.value.push({ role: 'user', content: text });
  if (customText === undefined) inputText.value = '';
  scrollToBottom();

  isLoading.value = true;
  try {
    const reply = await sendChatMessage(text);
    messages.value.push({ role: 'assistant', content: reply });
    emit('refresh-stats');
  } catch (err) {
    messages.value.push({
      role: 'assistant',
      content: 'Maaf, gagal menghubungi server AI: ' + (err?.message || 'Unknown error'),
    });
  } finally {
    isLoading.value = false;
    scrollToBottom();
  }
};

const sendMessage = () => sendMessageWithText();

const askDirectly = (text) => {
  if (!text?.trim()) return;
  sendMessageWithText(text.trim());
};

defineExpose({ askDirectly });

const resetChat = () => {
  messages.value = [{ ...INITIAL_MESSAGE }];
};

const escapeHtml = (str) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatResponse = (text) => {
  if (!text) return '';
  let safe = escapeHtml(text);
  safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  safe = safe.replace(/\*(.*?)\*/g, '<em>$1</em>');
  return safe;
};
</script>
