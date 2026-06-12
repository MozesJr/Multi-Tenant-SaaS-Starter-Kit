import { boot } from 'quasar/wrappers';
import axios, { AxiosInstance, AxiosError } from 'axios';
import { useAuthStore } from 'src/stores/auth';
import { Router } from 'vue-router';

declare module '@vue/runtime-core' {
    interface ComponentCustomProperties {
        $axios: AxiosInstance;
        $api: AxiosInstance;
    }
}

const api = axios.create({
    baseURL: process.env.API_URL ?? 'http://localhost:3000/api/v1',
});

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

function onRefreshed(token: string) {
    refreshSubscribers.forEach((cb) => cb(token));
    refreshSubscribers = [];
}

export default boot(({ app, router }) => {
    // ─────────────────────────────────────────
    // Request interceptor — attach access token
    // ─────────────────────────────────────────
    api.interceptors.request.use((config) => {
        const authStore = useAuthStore();
        if (authStore.accessToken) {
            config.headers.Authorization = `Bearer ${authStore.accessToken}`;
        }
        return config;
    });

    // ─────────────────────────────────────────
    // Response interceptor — auto refresh on 401
    // ─────────────────────────────────────────
    api.interceptors.response.use(
        (response) => response,
        async (error: AxiosError) => {
            const originalRequest = error.config;
            const authStore = useAuthStore();

            if (
                error.response?.status === 401 &&
                originalRequest &&
                !(originalRequest as { _retry?: boolean })._retry &&
                authStore.refreshToken
            ) {
                if (isRefreshing) {
                    // Tunggu refresh selesai, lalu retry request ini
                    return new Promise((resolve) => {
                        refreshSubscribers.push((token: string) => {
                            originalRequest.headers!.Authorization = `Bearer ${token}`;
                            resolve(api(originalRequest));
                        });
                    });
                }

                (originalRequest as { _retry?: boolean })._retry = true;
                isRefreshing = true;

                try {
                    const newToken = await authStore.refreshAccessToken();
                    isRefreshing = false;
                    onRefreshed(newToken);

                    originalRequest.headers!.Authorization = `Bearer ${newToken}`;
                    return api(originalRequest);
                } catch (refreshError) {
                    isRefreshing = false;
                    authStore.clearAuth();
                    router.push({ name: 'login' } as unknown as Parameters<Router['push']>[0]);
                    return Promise.reject(refreshError);
                }
            }

            return Promise.reject(error);
        },
    );

    app.config.globalProperties.$axios = axios;
    app.config.globalProperties.$api = api;
});

export { api };