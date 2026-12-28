import { createRouter, createWebHistory } from 'vue-router';

import { tools, toolSection } from '@/config/tools';
import { lessons } from '@/config/learning';

const routes = [
    {
        path: '/',
        name: 'Home',
        component: () => import('@/views/ExhibitHall.vue')
    },
    {
        path: '/tools',
        name: 'tools',
        meta: { section: 'tools', directory: true },
        component: () => import('@/views/Home.vue')
    },
    {
        path: '/games',
        name: 'games',
        meta: { section: 'games', directory: true },
        component: () => import('@/views/GameHall.vue')
    },
    {
        path: '/learn',
        name: 'learn',
        meta: { section: 'learn', directory: true },
        component: () => import('@/views/LearningHall.vue')
    },
    ...lessons.map((lesson) => ({
        path: lesson.path,
        name: lesson.id,
        meta: { section: 'learn' },
        component: lesson.component
    })),
    { path: '/model-editor', redirect: { name: 'WebglEditor' } },
    ...tools.map((tool) => ({
        path: tool.path,
        name: tool.routeName,
        component: tool.component,
        meta: { section: toolSection(tool) }
    }))
];

const router = createRouter({
    history: createWebHistory(),
    routes
});

export default router;
