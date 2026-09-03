import { createRouter, createWebHistory } from 'vue-router';

const routes = [
    {
        path: '/',
        name: 'Home',
        component: () => import('@/views/Home.vue')
    },
    {
        path: '/color-quantization',
        name: 'ColorQuantization',
        component: () => import('@/views/ColorQuantization.vue')
    },
    {
        path: '/fcol-generate',
        name: 'FcolGenerate',
        component: () => import('@/views/FcolGenerate.vue')
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes
});

export default router;
