const DEFAULT_SETTINGS = {
  enabled: true,
  sites: {
    "chatgpt.com": true,
    "claude.ai": true,
    "gemini.google.com": true
  }
};

const api = globalThis.browser ?? globalThis.chrome;

const extStorage = {
  async getSettings() {
    const raw = globalThis.browser?.storage?.local
      ? await api.storage.local.get(DEFAULT_SETTINGS)
      : await new Promise((resolve) => api.storage.local.get(DEFAULT_SETTINGS, resolve));

    return {
      enabled: Boolean(raw.enabled),
      sites: { ...DEFAULT_SETTINGS.sites, ...(raw.sites || {}) }
    };
  },
  setSettings(next) {
    if (globalThis.browser?.storage?.local) {
      return api.storage.local.set(next);
    }
    return new Promise((resolve) => api.storage.local.set(next, resolve));
  },
  onChanged: api.storage.onChanged
};
