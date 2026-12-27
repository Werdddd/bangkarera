import {defineConfig} from 'vite';

export default defineConfig({
  base:'./',                                        // works from any folder on any host
  build:{target:'es2020',chunkSizeWarningLimit:900} // es2020 keeps older phones working; Three.js is most of the size
});
