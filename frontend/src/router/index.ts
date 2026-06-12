import { route } from 'quasar/wrappers';
import {
    createMemoryHistory,
    createRouter,
    createWebHashHistory,
    createWebHistory,
} from 'vue-router';
import routes from './routes';
import { useAuthStore } from 'src/stores/auth';

export default route(function (/* { store, ssrContext } */) {
    const createHistory = process.env.SERVER
        ? createMemoryHistory
        : process.env.VUE_ROUTER_MODE === 'history'
            ? createWebHistory
            : createWebHashHistory;

    const Router = createRouter({
        scrollBehavior: () => ({ left: 0, top: 0 }),
        routes,
        history: createHistory(process.env.VUE_ROUTER_BASE),
    });

    // ─────────────────────────────────────────
    // Global Navigation Guard — JWT-based
    // ─────────────────────────────────────────
    Router.beforeEach(async (to, from, next) => {
        const authStore = useAuthStore();

        // Restore session jika belum ter-load (refresh page)
        if (!authStore.user && localStorage.getItem('saas_auth')) {
            await authStore.restoreSession();
        }

        const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);
        const requiresGuest = to.matched.some((record) => record.meta.requiresGuest);

        if (requiresAuth && !authStore.isAuthenticated) {
            return next({ name: 'login', query: { redirect: to.fullPath } });
        }

        if (requiresGuest && authStore.isAuthenticated) {
            return next({ name: 'dashboard' });
        }

        return next();
    });

    return Router;
});