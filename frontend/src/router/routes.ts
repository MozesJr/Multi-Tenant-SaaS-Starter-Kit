import { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
    // ─────────────────────────────────────────
    // Auth Routes (guest only)
    // ─────────────────────────────────────────
    {
        path: '/auth',
        component: () => import('layouts/AuthLayout.vue'),
        meta: { requiresGuest: true },
        children: [
            { path: '', redirect: '/auth/login' },
            { path: 'login', name: 'login', component: () => import('pages/auth/LoginPage.vue') },
            {
                path: 'register',
                name: 'register',
                component: () => import('pages/auth/RegisterPage.vue'),
            },
            {
                path: 'forgot-password',
                name: 'forgot-password',
                component: () => import('pages/auth/ForgotPasswordPage.vue'),
            },
            {
                path: 'reset-password',
                name: 'reset-password',
                component: () => import('pages/auth/ResetPasswordPage.vue'),
            },
        ],
    },

    // ─────────────────────────────────────────
    // Main App Routes (authenticated only)
    // ─────────────────────────────────────────
    {
        path: '/',
        component: () => import('layouts/MainLayout.vue'),
        meta: { requiresAuth: true },
        children: [
            { path: '', name: 'dashboard', component: () => import('pages/dashboard/IndexPage.vue') },
            {
                path: 'tenants',
                name: 'tenants',
                component: () => import('pages/tenants/TenantListPage.vue'),
            },
            {
                path: 'tenants/:tenantId/members',
                name: 'tenant-members',
                component: () => import('pages/tenants/TenantMembersPage.vue'),
                props: true,
            },
            {
                path: 'settings',
                name: 'settings',
                component: () => import('pages/SettingsPage.vue'),
            },
        ],
    },

    // ─────────────────────────────────────────
    // Catch all 404
    // ─────────────────────────────────────────
    {
        path: '/:catchAll(.*)*',
        component: () => import('pages/ErrorNotFound.vue'),
    },
];

export default routes;