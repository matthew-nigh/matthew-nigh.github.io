import { LOCAL_STORAGE_KEY_NAME } from '../constants';
import { DEFAULT_THEMES } from '../constants/default-themes';
import type { SanitizedThemeConfig } from '../interfaces/sanitized-config';

export const getThemeConfig = (config?: ThemeConfig): SanitizedThemeConfig => ({
  defaultTheme: config?.defaultTheme || DEFAULT_THEMES[0],
  disableSwitch: config?.disableSwitch || false,
  respectPrefersColorScheme: config?.respectPrefersColorScheme || false,
  displayAvatarRing: config?.displayAvatarRing ?? true,
  themes: config?.themes || DEFAULT_THEMES,
});

// This function runs inline in the head and must have no module dependencies.
function initializeTheme(config: SanitizedThemeConfig, storageKey: string) {
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function getInitialTheme() {
    if (config.disableSwitch) return config.defaultTheme;
    try {
      const savedTheme = window.localStorage.getItem(storageKey);
      if (savedTheme && config.themes.includes(savedTheme)) return savedTheme;
    } catch {
      // Fall back to the system preference or default if storage is blocked.
    }
    if (
      config.respectPrefersColorScheme &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return config.defaultTheme;
  }

  function applyTheme(theme: string) {
    root.dataset.theme = theme;
    themeColor?.setAttribute(
      'content',
      theme === 'night' ? '#000000' : '#ffffff',
    );
  }

  applyTheme(getInitialTheme());
  if (config.disableSwitch) return;

  root.setAttribute('data-theme-switch', '');
  document.addEventListener('click', (event) => {
    if (
      !(event.target instanceof Element) ||
      !event.target.closest('[data-theme-toggle]')
    ) {
      return;
    }
    const theme = root.dataset.theme === 'night' ? 'nord' : 'night';
    applyTheme(theme);
    try {
      window.localStorage.setItem(storageKey, theme);
    } catch {
      // The theme still applies to this page if storage is blocked.
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) applyTheme(getInitialTheme());
  });
}

export const createThemeScript = (config: SanitizedThemeConfig): string =>
  `(${initializeTheme.toString()})(${JSON.stringify(config).replace(/</g, '\\u003c')}, ${JSON.stringify(LOCAL_STORAGE_KEY_NAME)});`;
