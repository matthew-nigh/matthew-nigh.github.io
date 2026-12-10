import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import GitProfile from './components/gitprofile.tsx';

const root = document.getElementById('root')!;
const app = (
  <React.StrictMode>
    <GitProfile config={CONFIG} />
  </React.StrictMode>
);

if (root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
