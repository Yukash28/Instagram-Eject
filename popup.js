const DEFAULT_SITES = ["instagram.com"];
const input = document.getElementById("site");
const list = document.getElementById("sites");
const count = document.getElementById("count");
const status = document.getElementById("status");

function normalizeHost(value) {
  let raw = String(value || "").trim().toLowerCase();
  if (!raw) return null;
  try {
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = "https://" + raw;
    const host = new URL(raw).hostname.toLowerCase().replace(/^www\./, "");
    return host && host.includes(".") && !/\s/.test(host) ? host : null;
  } catch { return null; }
}
async function loadSites() {
  const { blockedSites } = await chrome.storage.sync.get({ blockedSites: DEFAULT_SITES });
  return [...new Set(blockedSites.map(normalizeHost).filter(Boolean))];
}
async function saveSites(sites) { await chrome.storage.sync.set({ blockedSites: sites }); render(sites); }
function render(sites) {
  list.replaceChildren(); count.textContent = String(sites.length);
  if (!sites.length) { const empty = document.createElement("li"); empty.className = "empty"; empty.textContent = "No websites blocked."; list.append(empty); return; }
  for (const domain of sites) {
    const item = document.createElement("li");
    const name = document.createElement("span"); name.className = "domain"; name.textContent = domain;
    const remove = document.createElement("button"); remove.className = "remove"; remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove ${domain}`);
    remove.addEventListener("click", async () => { const current = await loadSites(); await saveSites(current.filter(site => site !== domain)); status.textContent = `${domain} removed.`; });
    item.append(name, remove); list.append(item);
  }
}
async function addSite() {
  const domain = normalizeHost(input.value);
  if (!domain) { status.textContent = "Enter a valid domain, like tiktok.com."; return; }
  const sites = await loadSites();
  if (sites.includes(domain)) { status.textContent = "That website is already blocked."; return; }
  sites.push(domain); await saveSites(sites); input.value = ""; status.textContent = `${domain} added to the eject list.`; input.focus();
}
document.getElementById("add").addEventListener("click", addSite);
input.addEventListener("keydown", event => { if (event.key === "Enter") addSite(); });
loadSites().then(render);
