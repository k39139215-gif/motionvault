// local-source:C:\Users\kartik\Documents\Codex\2026-09-15\files-pasted-by-the-user-you\outputs\motionvault\src\popup.ts
var tabId;
var status = document.querySelector("#status");
var pick = document.querySelector("#pick");
document.querySelector("#version").textContent = "v" + chrome.runtime.getManifest().version;
pick.disabled = true;
void chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  tabId = tab?.id;
  document.querySelector("#url").textContent = tab?.url || "Open a normal website first.";
  pick.disabled = tabId === void 0 || !/^https?:/.test(tab?.url || "");
  if (pick.disabled) status.textContent = "Open an HTTP(S) website first.";
}).catch((e) => {
  status.textContent = String(e.message || e);
});
pick.addEventListener("click", () => {
  void (async () => {
    if (tabId === void 0) throw new Error("Open a website first.");
    pick.disabled = true;
    status.textContent = "Starting picker on the page\u2026";
    const response = await chrome.runtime.sendMessage({ type: "START_MOTION", tabId });
    if (!response?.ok) throw new Error(response?.error || "Extension did not respond. Reload MotionVault, then refresh the website.");
    if (response.pickerReady !== true) throw new Error("Picker visibility was not confirmed. Reload MotionVault, then refresh the website.");
    window.close();
  })().catch((e) => {
    pick.disabled = false;
    status.textContent = String(e.message || e);
  });
});
document.querySelector("#library").addEventListener("click", () => void chrome.tabs.create({ url: chrome.runtime.getURL("library.html") }));
//# sourceMappingURL=popup.js.map
