import { createRouter, createWebHistory } from 'vue-router';

import { tools } from '@/config/tools';

const routes = [
    {
        path: '/',
        name: 'Home',
        component: () => import('@/views/Home.vue')
    },
    { path: '/model-editor', redirect: { name: 'WebglEditor' } },
    ...tools.map(({ path, routeName, component }) => ({ path, name: routeName, component }))
];

const router = createRouter({
    history: createWebHistory(),
    routes
});

export default router;
