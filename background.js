const DEFAULT_SITES = ["instagram.com"];

function normalizeHost(value) {
  let input = String(value || "").trim().toLowerCase();
  if (!input) return null;
  try {
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) input = "https://" + input;
    const host = new URL(input).hostname.toLowerCase().replace(/^www\./, "");
    return host && host.includes(".") && !/\s/.test(host) ? host : null;
  } catch { return null; }
}

async function getBlockedSites() {
  const { blockedSites } = await chrome.storage.sync.get({ blockedSites: DEFAULT_SITES });
  return [...new Set(blockedSites.map(normalizeHost).filter(Boolean))];
}

async function closeIfBlocked(tabId, url) {
  if (!url || tabId === undefined) return;
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    const sites = await getBlockedSites();
    if (sites.some(site => host === site || host.endsWith("." + site))) {
      await chrome.tabs.remove(tabId);
    }
  } catch { /* Ignore non-web URLs and already-closed tabs. */ }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const url = changeInfo.url || tab.url;
  if (url) closeIfBlocked(tabId, url);
});
chrome.tabs.onCreated.addListener(tab => {
  if (tab.url) closeIfBlocked(tab.id, tab.url);
});
async function scanOpenTabs() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) if (tab.id !== undefined && tab.url) closeIfBlocked(tab.id, tab.url);
}
chrome.runtime.onStartup.addListener(scanOpenTabs);
chrome.runtime.onInstalled.addListener(scanOpenTabs);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.blockedSites) scanOpenTabs();
});
