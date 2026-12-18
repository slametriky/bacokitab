(() => {
  const HOST_ID = 'bacokitab-floating-selection-host';

  // Bersihkan instance lama jika script disuntikkan ulang setelah reload extension
  if (typeof window.__bacokitabSelectionCleanup === 'function') {
    try {
      window.__bacokitabSelectionCleanup();
    } catch {
      // ignore
    }
  }
  const staleHost = document.getElementById(HOST_ID);
  if (staleHost) staleHost.remove();

  let hostEl = null;
  let btnEl = null;
  let currentSelectedText = '';
  let selectionTimer = null;
  let destroyed = false;

  function isContextValid() {
    try {
      return typeof chrome !== 'undefined' && !!chrome.runtime && !!chrome.runtime.id;
    } catch {
      return false;
    }
  }

  function showRefreshNotice() {
    const notice = document.createElement('div');
    notice.textContent = 'Ekstensi BacoKitab baru dimuat ulang. Silakan refresh halaman ini (F5) sekali.';
    Object.assign(notice.style, {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: '2147483647',
      background: '#111827',
      color: '#ffffff',
      padding: '10px 14px',
      borderRadius: '10px',
      fontSize: '12px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
      maxWidth: '300px',
    });
    (document.body || document.documentElement).appendChild(notice);
    setTimeout(() => notice.remove(), 4000);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (selectionTimer) clearTimeout(selectionTimer);
    if (hostEl) {
      hostEl.remove();
      hostEl = null;
    }
    btnEl = null;
    currentSelectedText = '';
    document.removeEventListener('mouseup', onMouseUp, true);
    document.removeEventListener('keyup', onKeyUp, true);
    document.removeEventListener('mousedown', onMouseDown, true);
    window.removeEventListener('scroll', onScroll, true);
  }

  window.__bacokitabSelectionCleanup = destroy;

  function ensureUI() {
    if (!isContextValid()) {
      destroy();
      return false;
    }
    if (hostEl && document.documentElement.contains(hostEl)) return true;

    let iconUrl = '';
    try {
      iconUrl = chrome.runtime.getURL('icons/icon48.png');
    } catch {
      destroy();
      return false;
    }

    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.style.position = 'fixed';
    hostEl.style.top = '0px';
    hostEl.style.left = '0px';
    hostEl.style.zIndex = '2147483647';
    hostEl.style.display = 'none';
    hostEl.style.pointerEvents = 'none';

    const shadow = hostEl.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      .bk-btn {
        pointer-events: auto;
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: #ffffff;
        border: 1.5px solid rgba(37, 99, 235, 0.35);
        box-shadow: 0 6px 20px rgba(15, 23, 42, 0.22);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
        transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
      }
      .bk-btn:hover {
        transform: scale(1.08);
        border-color: #2563eb;
        box-shadow: 0 8px 24px rgba(37, 99, 235, 0.28);
      }
      .bk-btn:active {
        transform: scale(0.95);
      }
      .bk-btn img {
        width: 22px;
        height: 22px;
        border-radius: 5px;
        display: block;
        pointer-events: none;
      }
    `;

    btnEl = document.createElement('button');
    btnEl.type = 'button';
    btnEl.className = 'bk-btn';
    btnEl.title = "Salin ke BacoKitab untuk Analisa I'rab";

    const img = document.createElement('img');
    img.src = iconUrl;
    img.alt = 'BacoKitab';
    btnEl.appendChild(img);

    btnEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    btnEl.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const textToSend = currentSelectedText;
      hideButton();
      if (!textToSend) return;

      if (!isContextValid()) {
        destroy();
        showRefreshNotice();
        return;
      }

      try {
        const result = chrome.runtime.sendMessage({
          type: 'BACOKITAB_OPEN_WITH_TEXT',
          text: textToSend,
        });
        if (result && typeof result.catch === 'function') {
          result.catch(() => {});
        }
      } catch {
        destroy();
        showRefreshNotice();
      }
    });

    shadow.appendChild(style);
    shadow.appendChild(btnEl);
    (document.body || document.documentElement).appendChild(hostEl);
    return true;
  }

  function hideButton() {
    if (hostEl) {
      hostEl.style.display = 'none';
    }
    currentSelectedText = '';
  }

  function isEditableTarget(node) {
    if (!node) return false;
    const el = node.nodeType === 3 ? node.parentElement : node;
    if (!el || typeof el.closest !== 'function') return false;
    return !!el.closest('input, textarea, [contenteditable="true"]');
  }

  function showButtonAtSelection() {
    if (destroyed) return;
    if (!isContextValid()) {
      destroy();
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      hideButton();
      return;
    }

    if (isEditableTarget(selection.anchorNode)) {
      hideButton();
      return;
    }

    const text = selection.toString().trim();
    if (text.length < 2) {
      hideButton();
      return;
    }

    const range = selection.getRangeAt(0);
    const rects = range.getClientRects();
    const rect = rects.length > 0 ? rects[rects.length - 1] : range.getBoundingClientRect();

    if (!rect || (rect.width === 0 && rect.height === 0)) {
      hideButton();
      return;
    }

    if (!ensureUI()) return;
    currentSelectedText = text;

    const btnSize = 34;
    const gap = 8;
    let left = rect.right + gap;
    let top = rect.bottom + gap;

    if (left + btnSize > window.innerWidth - 8) {
      left = Math.max(8, rect.left);
    }
    if (left < 8) left = 8;

    if (top + btnSize > window.innerHeight - 8) {
      top = Math.max(8, rect.top - btnSize - gap);
    }
    if (top < 8) top = 8;

    hostEl.style.left = `${Math.round(left)}px`;
    hostEl.style.top = `${Math.round(top)}px`;
    hostEl.style.display = 'block';
  }

  function onMouseUp(e) {
    if (hostEl && (e.target === hostEl || hostEl.contains(e.target))) return;
    if (selectionTimer) clearTimeout(selectionTimer);
    selectionTimer = setTimeout(showButtonAtSelection, 20);
  }

  function onKeyUp(e) {
    if (e.key === 'Escape') {
      hideButton();
      return;
    }
    if (e.shiftKey) {
      if (selectionTimer) clearTimeout(selectionTimer);
      selectionTimer = setTimeout(showButtonAtSelection, 40);
    }
  }

  function onMouseDown(e) {
    if (hostEl && (e.target === hostEl || hostEl.contains(e.target))) return;
    hideButton();
  }

  function onScroll() {
    hideButton();
  }

  document.addEventListener('mouseup', onMouseUp, true);
  document.addEventListener('keyup', onKeyUp, true);
  document.addEventListener('mousedown', onMouseDown, true);
  window.addEventListener('scroll', onScroll, { passive: true, capture: true });
})();
