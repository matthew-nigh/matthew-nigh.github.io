import { FiSun, FiMoon } from 'react-icons/fi';

const ThemeChanger = () => (
  <button type="button" className="btn btn-circle btn-ghost" data-theme-toggle>
    <span className="theme-toggle-day">
      <span className="sr-only">Switch to day theme</span>
      <FiSun aria-hidden="true" className="w-6 h-6" />
    </span>
    <span className="theme-toggle-night">
      <span className="sr-only">Switch to night theme</span>
      <FiMoon aria-hidden="true" className="w-6 h-6" />
    </span>
  </button>
);

export default ThemeChanger;
