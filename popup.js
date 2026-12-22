const toggle = document.getElementById("toggle");
const status = document.getElementById("status");

chrome.storage.local.get({ autoTempChat: true }, (data) => {
  toggle.checked = Boolean(data.autoTempChat);
  status.textContent = toggle.checked ? "Enabled on AI chats" : "Disabled";
});

toggle.addEventListener("change", () => {
  const enabled = toggle.checked;
  chrome.storage.local.set({ autoTempChat: enabled }, () => {
    status.textContent = enabled ? "Enabled on AI chats" : "Disabled";
  });
});
