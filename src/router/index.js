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
    },
    {
        path: '/fcol-viewer',
        name: 'FcolViewer',
        component: () => import('@/views/FcolViewer.vue')
    },
    {
        path: '/3mf-viewer',
        name: 'ThreeMfViewer',
        component: () => import('@/views/ThreeMfViewer.vue')
    },
    {
        path: '/scad-viewer',
        name: 'ScadViewer',
        component: () => import('@/views/ScadViewer.vue')
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes
});

export default router;
