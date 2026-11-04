import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({root:fileURLToPath(new URL('./',import.meta.url)),publicDir:fileURLToPath(new URL('../cityline/public/',import.meta.url)),resolve:{dedupe:['react','react-dom','react-router-dom']},server:{host:'127.0.0.1',port:5274,strictPort:true,fs:{allow:[fileURLToPath(new URL('../../',import.meta.url))]},proxy:{'/api':{target:'http://127.0.0.1:4201',changeOrigin:false}}},build:{outDir:'dist',emptyOutDir:true}});
