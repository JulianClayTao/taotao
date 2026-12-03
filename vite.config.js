import { defineConfig } from 'vite';
import { URL, fileURLToPath } from 'node:url';
import wasm from 'vite-plugin-wasm';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [vue(), wasm()],
    // Worker 只在打开文件时启动，提前处理其依赖，避免首次导入触发开发页面刷新。
    optimizeDeps: {
        include: [
            'saxes',
            'manifold-3d',
            'three/addons/libs/fflate.module.js',
            'three/addons/loaders/STLLoader.js'
        ]
    },
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    server: {
        proxy: {
            '/api': {
                target: 'http://172.21.10.8:9001',
                changeOrigin: true
            }
        },
        open:true,
        host:'0.0.0.0'
    }
});
