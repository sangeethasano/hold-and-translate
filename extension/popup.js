const language = document.getElementById("language");
const statusLine = document.getElementById("status");
async function checkPage() {
  const pageStatus = document.getElementById("page-status");
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const reply = await chrome.tabs.sendMessage(tab.id, { type: "check-page" }, { frameId: 0 });
    if (reply?.ready) {
      pageStatus.textContent = "Ready on this page.";
      return;
    }
  } catch { /* Pages opened before installation and restricted pages have no receiver. */ }
  pageStatus.textContent = "The extension isn’t active on this page. On a regular HTTPS page, refresh the tab and check site access in the Extensions menu.";
}
checkPage();
translationLanguages.fill(language, "Ask on the next translation");
chrome.storage.local.get("target").then(({ target }) => {
  language.value = translationLanguages.normalize(target);
  language.disabled = false;
}).catch(() => { statusLine.textContent = "Reopen the extension to load your preference."; });
language.addEventListener("change", async () => {
  try {
    await chrome.storage.local.set({ target: language.value });
    statusLine.textContent = language.value ? "Default language saved." : "You’ll choose a language next time.";
  } catch { statusLine.textContent = "Couldn’t save the language. Reopen the extension and try again."; }
});
