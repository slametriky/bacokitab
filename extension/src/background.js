const MENU_ANALYZE = 'bacokitab-analyze-selection';
const MENU_SCREENSHOT = 'bacokitab-screenshot-page';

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
    chrome.contextMenus.create({
      id: MENU_SCREENSHOT,
      title: 'Screenshot Area (OCR) ke BacoKitab',
      contexts: ['page', 'image'],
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

  if (preferSidePanel && windowId && chrome.sidePanel?.open) {
    try {
      await chrome.sidePanel.open({ windowId });
      return;
    } catch (err) {
      console.warn('sidePanel.open fallback ke popup:', err?.message || err);
    }
  }

  await createFloatingPopup(windowId);
}

async function findTargetBrowserTab(preferredWindowId) {
  if (preferredWindowId) {
    try {
      const win = await chrome.windows.get(preferredWindowId, { populate: true });
      if (win?.type === 'normal') {
        const activeTab = win.tabs?.find((t) => t.active);
        if (activeTab) return { win, tab: activeTab };
      }
    } catch {
      // ignore
    }
  }

  const lastNormal = await chrome.windows.getLastFocused({
    windowTypes: ['normal'],
    populate: true,
  }).catch(() => null);

  if (lastNormal) {
    const activeTab = lastNormal.tabs?.find((t) => t.active);
    if (activeTab) return { win: lastNormal, tab: activeTab };
  }

  const allNormals = await chrome.windows.getAll({
    windowTypes: ['normal'],
    populate: true,
  });

  for (const win of allNormals) {
    const activeTab = win.tabs?.find((t) => t.active);
    if (activeTab) return { win, tab: activeTab };
  }

  return null;
}

async function startScreenshotCapture({ windowId, returnMode = 'floating', senderTab = null }) {
  let targetWinId = windowId;
  let targetTab = senderTab;

  if (!targetTab || !targetWinId) {
    const found = await findTargetBrowserTab(windowId);
    if (!found) {
      throw new Error('Tidak ada tab browser aktif yang bisa di-screenshot.');
    }
    targetWinId = found.win.id;
    targetTab = found.tab;
  }

  const url = targetTab?.url || '';
  if (url.startsWith('chrome://') || url.startsWith('edge://') || url.startsWith('chrome-extension://')) {
    throw new Error('Halaman sistem Chrome tidak dapat di-screenshot. Buka halaman web atau PDF terlebih dahulu.');
  }

  // Capture visible tab pixels (works on HTML pages AND Chrome PDF Viewer!)
  let dataUrl = '';
  try {
    dataUrl = await chrome.tabs.captureVisibleTab(targetWinId, { format: 'png' });
  } catch (err) {
    if (url.startsWith('file://')) {
      throw new Error("Untuk PDF lokal (file://), aktifkan 'Allow access to file URLs' di halaman detail ekstensi chrome://extensions.");
    }
    throw new Error(err?.message || 'Gagal mengambil screenshot layar.');
  }

  await chrome.storage.local.set({
    bacokitab_screenshot_draft: {
      dataUrl,
      sourceTabId: targetTab.id,
      sourceWindowId: targetWinId,
      returnMode,
      createdAt: Date.now(),
    },
  });

  if (returnMode === 'floating' || returnMode === 'popup') {
    await closeExistingFloatingPopups();
  }

  await chrome.tabs.create({
    windowId: targetWinId,
    url: chrome.runtime.getURL('capture.html'),
    active: true,
    index: typeof targetTab.index === 'number' ? targetTab.index + 1 : undefined,
  });
}

async function restoreAfterCapture(captureTabId, sourceTabId, sourceWindowId, returnMode, ocrPayload = null) {
  if (ocrPayload) {
    await chrome.storage.local.set({ bacokitab_pending_ocr: ocrPayload });
  }

  if (sourceTabId) {
    await chrome.tabs.update(sourceTabId, { active: true }).catch(() => {});
  }
  if (sourceWindowId) {
    await chrome.windows.update(sourceWindowId, { focused: true }).catch(() => {});
  }
  if (captureTabId) {
    await chrome.tabs.remove(captureTabId).catch(() => {});
  }

  if (!ocrPayload) return;

  if (await hasOpenSidePanel()) {
    try {
      const ack = await chrome.runtime.sendMessage({
        type: 'BACOKITAB_PENDING_OCR',
        payload: ocrPayload,
      });
      if (ack?.received) return;
    } catch {
      // fallback below
    }
  }

  if (returnMode === 'sidepanel' && sourceWindowId && chrome.sidePanel?.open) {
    try {
      await chrome.sidePanel.open({ windowId: sourceWindowId });
      return;
    } catch {
      // fallback to floating popup
    }
  }

  await createFloatingPopup(sourceWindowId);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === MENU_ANALYZE) {
    const selected = (info.selectionText || '').trim();
    if (!selected) return;

    const payload = {
      action: 'analyze',
      text: selected,
      autoAnalyze: false,
      timestamp: Date.now(),
    };

    await openExtensionWithPayload(payload, tab?.windowId, true);
    return;
  }

  if (info.menuItemId === MENU_SCREENSHOT) {
    try {
      const sideOpen = await hasOpenSidePanel();
      await startScreenshotCapture({
        windowId: tab?.windowId,
        returnMode: sideOpen ? 'sidepanel' : 'floating',
        senderTab: tab,
      });
    } catch (err) {
      console.warn('Screenshot gagal:', err?.message || err);
    }
  }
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

  if (message?.type === 'BACOKITAB_START_SCREENSHOT') {
    startScreenshotCapture({
      windowId: message.windowId,
      returnMode: message.returnMode || 'popup',
    })
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Gagal memulai screenshot.' }));
    return true;
  }

  if (message?.type === 'BACOKITAB_SCREENSHOT_CROPPED') {
    const ocrPayload = {
      imageDataUrl: message.imageDataUrl,
      timestamp: Date.now(),
    };
    restoreAfterCapture(
      sender?.tab?.id,
      message.sourceTabId,
      message.sourceWindowId,
      message.returnMode,
      ocrPayload
    )
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === 'BACOKITAB_CANCEL_SCREENSHOT') {
    restoreAfterCapture(
      sender?.tab?.id,
      message.sourceTabId,
      message.sourceWindowId,
      message.returnMode,
      null
    )
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
});
