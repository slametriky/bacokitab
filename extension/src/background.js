const MENU_ANALYZE = 'bacokitab-analyze-selection';

async function reinjectContentScripts() {
  if (!chrome.scripting?.executeScript || !chrome.tabs?.query) return;

  try {
    const allTabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
    for (const tab of allTabs) {
      if (!tab?.id || !tab.url) continue;

      chrome.scripting
        .executeScript({
          target: { tabId: tab.id },
          files: ['content-selection.js'],
        })
        .catch(() => {});

      if (
        tab.url.includes('bacokitab.web.id') ||
        tab.url.startsWith('http://localhost') ||
        tab.url.startsWith('http://127.0.0.1')
      ) {
        chrome.scripting
          .executeScript({
            target: { tabId: tab.id },
            files: ['content-sync.js'],
          })
          .catch(() => {});
      }
    }
  } catch {
    // ignore
  }
}

chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});
  }

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ANALYZE,
      title: "Analisa I'rab di BacoKitab",
      contexts: ['selection'],
    });
  });

  reinjectContentScripts();
});

async function hasOpenSidePanel() {
  if (typeof chrome.runtime.getContexts !== 'function') return false;
  try {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ['SIDE_PANEL'],
    });
    return Array.isArray(contexts) && contexts.length > 0;
  } catch {
    return false;
  }
}

async function closeExistingFloatingPopups() {
  try {
    const floatingUrlPattern = chrome.runtime.getURL('popup.html*');
    const tabs = await chrome.tabs.query({ url: floatingUrlPattern });
    const windowIds = [...new Set(tabs.map((t) => t.windowId).filter(Boolean))];
    for (const wid of windowIds) {
      await chrome.windows.remove(wid).catch(() => {});
    }
  } catch {
    // ignore
  }
}

async function createFloatingPopup(anchorWindowId) {
  await closeExistingFloatingPopups();

  const createOptions = {
    url: chrome.runtime.getURL('popup.html?floating=1'),
    type: 'popup',
    width: 440,
    height: 620,
    focused: true,
  };

  if (anchorWindowId) {
    try {
      const hostWin = await chrome.windows.get(anchorWindowId);
      if (hostWin && typeof hostWin.left === 'number' && typeof hostWin.width === 'number') {
        createOptions.left = Math.max(0, Math.round(hostWin.left + hostWin.width - 460));
        createOptions.top = Math.max(0, Math.round((hostWin.top || 0) + 80));
      }
    } catch {
      // ignore positioning error
    }
  }

  await chrome.windows.create(createOptions);
}

async function openExtensionWithPayload(payload, windowId, preferSidePanel = false) {
  await chrome.storage.local.set({ bacokitab_pending_action: payload });

  // 1. Jika Side Panel sedang terbuka, langsung kirim teks ke Side Panel tersebut
  if (await hasOpenSidePanel()) {
    try {
      const ack = await chrome.runtime.sendMessage({
        type: 'BACOKITAB_PENDING_ACTION',
        payload,
      });
      if (ack?.received) return;
    } catch {
      // lanjut buka popup/side panel
    }
  }

  // 2. Untuk Context Menu (punya user gesture asli), coba buka Side Panel
  if (preferSidePanel && windowId && chrome.sidePanel?.open) {
    try {
      await chrome.sidePanel.open({ windowId });
      return;
    } catch (err) {
      console.warn('sidePanel.open fallback ke popup:', err?.message || err);
    }
  }

  // 3. Buka jendela popup mengambang BacoKitab yang selalu tampil di depan
  await createFloatingPopup(windowId);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ANALYZE) return;
  const selected = (info.selectionText || '').trim();
  if (!selected) return;

  const payload = {
    action: 'analyze',
    text: selected,
    autoAnalyze: false,
    timestamp: Date.now(),
  };

  await openExtensionWithPayload(payload, tab?.windowId, true);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'BACOKITAB_OPEN_WITH_TEXT') {
    const selected = (message.text || '').trim();
    if (!selected) {
      sendResponse({ ok: false });
      return;
    }

    const payload = {
      action: 'analyze',
      text: selected,
      autoAnalyze: false,
      timestamp: Date.now(),
    };

    openExtensionWithPayload(payload, sender?.tab?.windowId, false)
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
});
