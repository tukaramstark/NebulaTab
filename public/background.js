/* NebulaTab 3.0 — minimal Manifest V3 service worker.
   No host data is read, no tabs are inspected. Only the extension's own
   new-tab page is opened from the toolbar action. */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

chrome.runtime.onInstalled.addListener((details) => {
  chrome.storage.local.set({
    "nebula.install.v3": {
      installedAt: Date.now(),
      reason: details.reason,
      version: chrome.runtime.getManifest().version,
    },
  });
});

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL("index.html") });
});
