import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts'],
  format: 'esm',
  platform: 'node',
  dts: true,
  fixedExtension: false,
  deps: { neverBundle: ['vite', 'webextension-polyfill'] },
  clean: true,
})
