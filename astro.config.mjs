import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';

// Coding-test HTML supplies the content for Astro routes at the same URLs.
const staticAssets = '.astro/public-assets';
rmSync(staticAssets, { recursive: true, force: true });
mkdirSync(staticAssets, { recursive: true });
for (const name of readdirSync('public')) {
  if (name !== 'coding-test') cpSync('public/' + name, staticAssets + '/' + name, { recursive: true });
}
export default defineConfig({publicDir:staticAssets,site:'https://yoondonglee.github.io',integrations:[mdx(),sitemap()],trailingSlash:'always'});
