import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { defineConfig } from 'astro/config';

if (existsSync('.env')) loadEnvFile('.env');

const site = new URL(process.env.SITE_URL || 'https://versalo.example');
if (!['https:', 'http:'].includes(site.protocol) || site.href !== site.origin + '/') {
  throw new Error('SITE_URL must be an HTTP(S) origin. Set BASE_PATH separately for a subdirectory.');
}

const base = process.env.BASE_PATH || '/';
if (!base.startsWith('/') || base.includes('//') || new URL(base, site).pathname !== base) {
  throw new Error('BASE_PATH must be an absolute URL path, such as / or /versalo.');
}

export default defineConfig({
  output: 'static',
  site: site.origin,
  base,
  build: { inlineStylesheets: 'always' },
});
