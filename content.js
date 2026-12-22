let chatgptClicked = false;

const CHATGPT_HANDLER = {
  enable() {
    const guardKey = "atc_done_chatgpt.com";

    if (document.querySelector('button[aria-label="Turn off temporary chat"]')) {
      sessionStorage.setItem(guardKey, "1");
      stopObserver();
      return "done";
    }

    if (chatgptClicked || sessionStorage.getItem(guardKey) === "1") {
      return "done";
    }

    const btns = [
      ...document.querySelectorAll('button[aria-label="Temporary chat"], button[aria-label*="Temporary" i]')
    ];
    const btn = btns.find((el) => el.offsetParent !== null) || btns[0];
    if (!btn) return "wait";

    chatgptClicked = true;
    btn.click();

    setTimeout(() => {
      if (document.querySelector('button[aria-label="Turn off temporary chat"]')) {
        sessionStorage.setItem(guardKey, "1");
        stopObserver();
      } else {
        chatgptClicked = false;
      }
    }, 600);

    return "wait";
  }
};


const SITE_HANDLERS = {
  "chatgpt.com": CHATGPT_HANDLER,

  "claude.ai": {
    enable() {
      const guardKey = "atc_done_claude.ai";
      const triedKey = "atc_tried_claude.ai";
      const params = new URLSearchParams(location.search);

      if (params.get("incognito") === "true") {
        sessionStorage.setItem(guardKey, "1");
        return "done";
      }

      if (sessionStorage.getItem(guardKey) === "1" || sessionStorage.getItem(triedKey) === "1") {
        return "done";
      }

      const link =
        document.querySelector('a[data-action="incognito"]') ||
        document.querySelector('a[aria-label="Use incognito"]') ||
        document.querySelector('a[href*="incognito=true"]');

      if (!link) return "wait";

      sessionStorage.setItem(triedKey, "1");
      link.click();

      setTimeout(() => {
        const nowIncognito = new URLSearchParams(location.search).get("incognito") === "true";
        if (nowIncognito) {
          sessionStorage.setItem(guardKey, "1");
        } else if (link.href && link.href.startsWith("https://claude.ai/")) {
          location.assign(link.href);
        }
      }, 600);

      return "done";
    }
  },

  "gemini.google.com": {
    enable() {
      return "wait";
    }
  }
};

let observer = null;

function resolveSiteKey(hostname) {
  if (SITE_HANDLERS[hostname]) return hostname;
  return Object.keys(SITE_HANDLERS).find((key) => hostname.endsWith(`.${key}`)) || null;
}

function stopObserver() {
  if (!observer) return;
  observer.disconnect();
  observer = null;
}

function attemptToggle(siteKey) {
  const guardKey = `atc_done_${siteKey}`;
  if (sessionStorage.getItem(guardKey) === "1") return true;

  const handler = SITE_HANDLERS[siteKey];
  if (!handler) return false;

  try {
    const res = handler.enable();
    console.log("[ATC]", siteKey, "enable() ->", res);
    if (res === "done" || res === true) {
      return true;
    }
    return false;
  } catch (err) {
    console.error("[ATC] handler error:", siteKey, err);
    return false;
  }
}

async function init() {
  try {
    const siteKey = resolveSiteKey(location.hostname);
    if (!siteKey) return;

    const settings = await extStorage.getSettings();
    console.log("[ATC] init:", siteKey, settings);

    if (!settings.enabled || !settings.sites[siteKey]) {
      stopObserver();
      return;
    }

    if (attemptToggle(siteKey)) {
      stopObserver();
      return;
    }

    stopObserver();
    observer = new MutationObserver(() => {
      if (attemptToggle(siteKey)) {
        stopObserver();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(() => {
      if (attemptToggle(siteKey)) stopObserver();
    }, 1200);
  } catch (err) {
    console.error("[ATC] init failed:", err);
  }
}

init();

if (extStorage?.onChanged?.addListener) {
  extStorage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes.enabled || changes.sites)) {
      init();
    }
  });
}
