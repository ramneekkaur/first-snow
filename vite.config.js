import { defineConfig } from 'vite';

// Chat apps need the full address of the preview picture. Vercel knows the address of the site when it builds it.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  base: './',
  plugins: [{ name: 'site-address', transformIndexHtml: (html) => (site ? html.replaceAll('YOUR-SITE.vercel.app', site) : html) }],
  build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: ['index.html', 'privacy.html', 'keeper.html'] } },
});
