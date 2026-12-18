import { supabase } from './extSupabase.js';

const ENV_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const PROD_API_BASE_URL = ENV_API_BASE_URL.replace(/\/webhook-test$/, '/webhook');
const TURATH_API_BASE = 'https://api.turath.io';

const getAuthHeaders = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return session ? { 'x-auth': `Bearer ${session.access_token}` } : {};
};

const postApi = async (endpoint, body) => {
  const authHeaders = await getAuthHeaders();

  let customBase = '';
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const stored = await chrome.storage.local.get(['bacokitab_custom_api_url']);
    customBase = (stored?.bacokitab_custom_api_url || '').replace(/\/+$/, '');
  }

  const candidates = customBase
    ? [customBase]
    : PROD_API_BASE_URL !== ENV_API_BASE_URL
      ? [PROD_API_BASE_URL, ENV_API_BASE_URL]
      : [ENV_API_BASE_URL];

  let lastResponse = null;

  for (const baseUrl of candidates) {
    if (!baseUrl) continue;
    const response = await fetch(`${baseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(body),
    });

    lastResponse = response;
    if (response.ok) return response;
    if (response.status !== 404) break;
  }

  let serverMsg = '';
  try {
    const text = await lastResponse?.text();
    if (text) {
      const parsed = JSON.parse(text);
      serverMsg = parsed?.message || parsed?.error || '';
    }
  } catch {
    // ignore parse error
  }

  throw new Error(
    `HTTP error! status: ${lastResponse?.status || 'unknown'}${serverMsg ? ` (${serverMsg})` : ''}`
  );
};

export const analyzeText = async (text, isShort = true) => {
  const response = await postApi('/analyze', {
    text,
    type: isShort ? 'ringkas' : 'detail',
  });
  return response.json();
};

export const getWordDetail = async (text) => {
  const response = await postApi('/detail', { text });
  return response.json();
};

export const sendChatMessage = async (text) => {
  const response = await postApi('/chat', { text });

  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const data = await response.json();
    if (Array.isArray(data) && data.length > 0 && data[0].output) return data[0].output;
    if (data.output) return data.output;
    if (data.text) return data.text;
    return JSON.stringify(data);
  }
  return response.text();
};

export const extractOcrFromBase64 = async (base64Image) => {
  const response = await postApi('/ocr', { image: base64Image });
  const result = await response.json();
  if (!result.text) {
    throw new Error('Tidak ada teks Arab ditemukan pada gambar.');
  }
  return result.text;
};

// ==========================================
// TURATH KITAB DIGITAL DIRECT HELPERS
// ==========================================

export const QUICK_KITAB_CHIPS = [
  { name: 'الآجرومية', query: 'الآجرومية' },
  { name: 'ألفية ابن مالك', query: 'ألفية ابن مالك' },
  { name: 'فتح القريب', query: 'فتح القريب المجيب' },
  { name: 'رياض الصالحين', query: 'رياض الصالحين' },
  { name: 'الأربعون النووية', query: 'الأربعون النووية' },
  { name: 'جامع العلوم والحكم', query: 'جامع العلوم والحكم' },
  { name: 'تفسير الجلالين', query: 'تفسير الجلالين' },
];

export function normalizeArabic(text) {
  if (!text) return '';
  return text
    .replace(/[ً-ْۖ-ٰۜ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
}

export function cleanTurathText(rawText) {
  if (!rawText) return '';
  return rawText
    .replace(/<s\d+>/gi, '')
    .replace(/<\/s\d+>/gi, '')
    .replace(/<span[^>]*>/gi, '')
    .replace(/<\/span>/gi, '')
    .replace(/<em>/gi, '')
    .replace(/<\/em>/gi, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .trim();
}

let cachedCatalog = null;

export async function loadTurathCatalog() {
  if (cachedCatalog) return cachedCatalog;
  try {
    const url =
      typeof chrome !== 'undefined' && chrome.runtime?.getURL
        ? chrome.runtime.getURL('data/turath_catalog.json')
        : './data/turath_catalog.json';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Gagal memuat katalog kitab lokal');
    cachedCatalog = await res.json();
    return cachedCatalog;
  } catch (err) {
    console.warn('Catalog fallback:', err);
    return [];
  }
}

export async function searchTurath(query, page = 1) {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) return { uniqueBooks: [] };

  const normalizedQuery = normalizeArabic(cleanQuery);
  const catalog = await loadTurathCatalog();

  const bookMap = new Map();

  for (const [id, name, author, cat] of catalog) {
    const normTitle = normalizeArabic(name);
    const normAuthor = normalizeArabic(author);

    if (normTitle.includes(normalizedQuery)) {
      bookMap.set(id, {
        bookId: id,
        bookName: name,
        authorName: author || 'Ulama Klasik',
        category: cat || 'Umum',
        page: 1,
        matchType: 'title',
        relevanceScore: 3,
      });
    } else if (normAuthor.includes(normalizedQuery)) {
      bookMap.set(id, {
        bookId: id,
        bookName: name,
        authorName: author || 'Ulama Klasik',
        category: cat || 'Umum',
        page: 1,
        matchType: 'author',
        relevanceScore: 2,
      });
    }
  }

  // Fallback / enrichment from api.turath.io directly (allowed via host_permissions)
  try {
    const params = new URLSearchParams({ ver: '3', q: cleanQuery, page: String(page) });
    const res = await fetch(`${TURATH_API_BASE}/search?${params.toString()}`);
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.data)) {
        for (const item of json.data) {
          let meta = {};
          if (typeof item.meta === 'string') {
            try { meta = JSON.parse(item.meta); } catch { meta = {}; }
          } else if (item.meta && typeof item.meta === 'object') {
            meta = item.meta;
          }

          const bId = item.book_id || meta.book_id;
          if (!bId || bookMap.has(bId)) continue;

          const bookName = meta.book_name || item.book_name || 'Kitab';
          const authorName = meta.author_name || item.author_name || 'Ulama Klasik';
          bookMap.set(bId, {
            bookId: bId,
            bookName,
            authorName,
            category: '',
            page: meta.page || 1,
            snip: cleanTurathText(item.snip || item.text || ''),
            matchType: normalizeArabic(bookName).includes(normalizedQuery) ? 'title' : 'content',
            relevanceScore: normalizeArabic(bookName).includes(normalizedQuery) ? 3 : 1,
          });
        }
      }
    }
  } catch (err) {
    console.warn('Turath API search skipped:', err);
  }

  const uniqueBooks = Array.from(bookMap.values())
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, 40);

  return { uniqueBooks };
}

export async function getTurathBook(bookId) {
  const params = new URLSearchParams({ ver: '3', id: String(bookId), include: 'indexes' });
  const res = await fetch(`${TURATH_API_BASE}/book?${params.toString()}`);
  if (!res.ok) throw new Error(`Gagal memuat kitab (HTTP ${res.status})`);
  const json = await res.json();
  const meta = json.meta || {};
  return {
    id: meta.id || bookId,
    name: meta.name || 'Kitab',
    author: meta.author_name || meta.author || 'Ulama Klasik',
    totalPages: meta.pages_count || meta.pages || 100,
    indexes: Array.isArray(json.indexes) ? json.indexes : [],
  };
}

export async function getTurathPage(bookId, page = 1) {
  const params = new URLSearchParams({ ver: '3', book_id: String(bookId), pg: String(page) });
  const res = await fetch(`${TURATH_API_BASE}/page?${params.toString()}`);
  if (!res.ok) throw new Error(`Gagal memuat halaman ${page}`);
  const json = await res.json();
  let meta = {};
  if (typeof json.meta === 'string') {
    try { meta = JSON.parse(json.meta); } catch { meta = {}; }
  } else if (json.meta && typeof json.meta === 'object') {
    meta = json.meta;
  }
  return {
    page: meta.page || page,
    vol: meta.vol || '1',
    headings: meta.headings || [],
    text: cleanTurathText(json.text || ''),
  };
}
