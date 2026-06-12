import { defineStore } from 'pinia';
import { api } from 'src/boot/axios';

export interface User {
    id: string;
    email: string;
    full_name: string;
    avatar_url?: string | null;
    global_role: 'SUPERADMIN' | 'USER';
    is_active: boolean;
}

export interface Tenant {
    id: string;
    name: string;
    slug: string;
    status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL';
    logo_url?: string | null;
    my_role?: 'ADMIN' | 'MEMBER';
}

interface AuthState {
    user: User | null;
    accessToken: string | null;
    refreshToken: string | null;
    activeTenant: Tenant | null;
    tenants: Tenant[];
}

const STORAGE_KEY = 'saas_auth';

export const useAuthStore = defineStore('auth', {
    state: (): AuthState => ({
        user: null,
        accessToken: null,
        refreshToken: null,
        activeTenant: null,
        tenants: [],
    }),

    getters: {
        isAuthenticated: (state): boolean => !!state.accessToken && !!state.user,
        isSuperadmin: (state): boolean => state.user?.global_role === 'SUPERADMIN',
        activeTenantRole: (state): 'ADMIN' | 'MEMBER' | undefined => state.activeTenant?.my_role,
        isTenantAdmin(): boolean {
            return this.activeTenantRole === 'ADMIN' || this.isSuperadmin;
        },
    },

    actions: {
        // ─────────────────────────────────────────
        // Login
        // ─────────────────────────────────────────
        async login(email: string, password: string) {
            const { data } = await api.post('/auth/login', { email, password });
            const { user, access_token, refresh_token } = data.data;

            this.setAuth(user, access_token, refresh_token);
            await this.loadTenants();
        },

        // ─────────────────────────────────────────
        // Register
        // ─────────────────────────────────────────
        async register(payload: { email: string; password: string; full_name: string }) {
            const { data } = await api.post('/auth/register', payload);
            const { user, access_token, refresh_token } = data.data;

            this.setAuth(user, access_token, refresh_token);
            await this.loadTenants();
        },

        // ─────────────────────────────────────────
        // Refresh Access Token
        // ─────────────────────────────────────────
        async refreshAccessToken(): Promise<string> {
            if (!this.refreshToken) {
                throw new Error('No refresh token available');
            }

            const { data } = await api.post('/auth/refresh', {
                refresh_token: this.refreshToken,
            });

            const { access_token, refresh_token } = data.data;
            this.accessToken = access_token;
            this.refreshToken = refresh_token;
            this.persist();

            return access_token;
        },

        // ─────────────────────────────────────────
        // Logout
        // ─────────────────────────────────────────
        async logout() {
            try {
                if (this.refreshToken) {
                    await api.post('/auth/logout', { refresh_token: this.refreshToken });
                }
            } catch {
                // ignore — tetap clear local state
            } finally {
                this.clearAuth();
            }
        },

        // ─────────────────────────────────────────
        // Load Tenants (list tenant milik user)
        // ─────────────────────────────────────────
        async loadTenants() {
            const { data } = await api.get('/tenants');
            this.tenants = data.data;

            // Set active tenant: restore from storage, atau default tenant pertama
            if (this.tenants.length > 0) {
                const savedTenantId = localStorage.getItem('saas_active_tenant');
                const found = this.tenants.find((t) => t.id === savedTenantId);
                this.activeTenant = found ?? this.tenants[0];
            } else {
                this.activeTenant = null;
            }
        },

        // ─────────────────────────────────────────
        // Switch Active Tenant
        // ─────────────────────────────────────────
        setActiveTenant(tenant: Tenant) {
            this.activeTenant = tenant;
            localStorage.setItem('saas_active_tenant', tenant.id);
        },

        // ─────────────────────────────────────────
        // Internal helpers
        // ─────────────────────────────────────────
        setAuth(user: User, accessToken: string, refreshToken: string) {
            this.user = user;
            this.accessToken = accessToken;
            this.refreshToken = refreshToken;
            this.persist();
        },

        clearAuth() {
            this.user = null;
            this.accessToken = null;
            this.refreshToken = null;
            this.activeTenant = null;
            this.tenants = [];
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem('saas_active_tenant');
        },

        persist() {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({
                    user: this.user,
                    accessToken: this.accessToken,
                    refreshToken: this.refreshToken,
                }),
            );
        },

        // ─────────────────────────────────────────
        // Restore session dari localStorage (dipanggil saat app init)
        // ─────────────────────────────────────────
        async restoreSession(): Promise<boolean> {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return false;

            try {
                const parsed = JSON.parse(raw) as {
                    user: User;
                    accessToken: string;
                    refreshToken: string;
                };

                this.user = parsed.user;
                this.accessToken = parsed.accessToken;
                this.refreshToken = parsed.refreshToken;

                await this.loadTenants();
                return true;
            } catch {
                this.clearAuth();
                return false;
            }
        },
    },
});