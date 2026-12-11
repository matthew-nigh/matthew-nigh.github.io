import { directoryIndex } from '../utils/preview';
import { getThemeConfig } from '../utils/theme';
import ThemeChanger from './theme-changer';

const NotFoundPage = ({
  authorName,
  themeConfig,
  stylesheets,
  themeScript,
}: {
  authorName: string;
  themeConfig?: ThemeConfig;
  stylesheets: string[];
  themeScript: string;
}) => {
  const { defaultTheme, disableSwitch } = getThemeConfig(themeConfig);
  const homePath = import.meta.env.BASE_URL;

  return (
    <html lang="en" data-theme={defaultTheme}>
      <head>
        <meta charSet="UTF-8" />
        <meta
          name="theme-color"
          content={defaultTheme === 'night' ? '#000000' : '#ffffff'}
        />
        <script
          id="site-theme"
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{`Page not found | ${authorName}`}</title>
        <link rel="icon" href={`${homePath}favicon.ico`} />
        {stylesheets.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
      </head>
      <body className="min-h-screen bg-base-200 text-base-content">
        <main className="max-w-3xl mx-auto p-4 sm:p-8">
          {!disableSwitch && (
            <div className="mb-4 flex justify-end">
              <ThemeChanger />
            </div>
          )}
          <div className="rounded-box bg-base-100 p-6 sm:p-8 shadow-lg space-y-3">
            <h1 className="text-2xl sm:text-3xl font-bold">Page not found</h1>
            <p>The page you were looking for may have moved or been removed.</p>
            <a
              className="link inline-flex min-h-[30px] items-center px-2"
              href={`${homePath}${directoryIndex}`}
            >
              Back to homepage
            </a>
          </div>
        </main>
      </body>
    </html>
  );
};

export default NotFoundPage;
