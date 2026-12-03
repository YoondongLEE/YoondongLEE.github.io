import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
export default defineConfig({site:'https://yoondonglee.github.io',integrations:[mdx(),sitemap()],trailingSlash:'always'});
