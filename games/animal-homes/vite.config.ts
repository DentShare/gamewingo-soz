import {defineConfig} from 'vite';
export default defineConfig({base:'./',server:{port:8812,strictPort:true},build:{rollupOptions:{output:{manualChunks:{phaser:['phaser']}}}}});
