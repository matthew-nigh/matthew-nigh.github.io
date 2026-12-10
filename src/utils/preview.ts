/**
 * Preview links also work on snapshot hosts that require explicit index.html.
 * Production uses directory URLs.
 */
export const isPreviewBuild = import.meta.env.VITE_SITE_PREVIEW === '1';
export const directoryIndex = isPreviewBuild ? 'index.html' : '';
