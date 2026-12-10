/**
 * Preview builds (VITE_SITE_PREVIEW=1) are served from a static file host that
 * does not map directories to index.html, so internal links name the file.
 * Production builds never set the flag and keep the clean directory URLs.
 */
export const isPreviewBuild = import.meta.env.VITE_SITE_PREVIEW === '1';
export const directoryIndex = isPreviewBuild ? 'index.html' : '';
