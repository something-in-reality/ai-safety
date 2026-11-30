import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// viteSingleFile inlines scripts and styles so dist/index.html opens from disk.
export default defineConfig({
  plugins: [svelte(), viteSingleFile()],
});
