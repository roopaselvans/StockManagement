import api from './api.js';

class Auth {
    constructor() {
        this.currentUser = null;
        // Don't call async methods in constructor
    }

    checkAuth() {
        const token = api.getToken();
        if (token) {
            // Call async method but don't await in constructor
            this.getCurrentUser().catch(() => {
                // Silently fail if token is invalid
            });
        }
    }

    async login(username, password) {
        try {
            const response = await api.post('/auth/login', { username, password });
            api.setToken(response.token);
            this.currentUser = response.user;
            return response;
        } catch (error) {
            throw error;
        }
    }

    async getCurrentUser() {
        try {
            const user = await api.get('/auth/me');
            this.currentUser = user;
            return user;
        } catch (error) {
            this.logout();
            throw error;
        }
    }

    logout() {
        api.removeToken();
        this.currentUser = null;
        window.location.href = '/index.html';
    }

    isAuthenticated() {
        return !!api.getToken();
    }

    isAdmin() {
        return this.currentUser && this.currentUser.role === 'admin';
    }

    requireAuth() {
        if (!this.isAuthenticated()) {
            window.location.href = '/index.html';
        }
    }
}

const auth = new Auth();

export default auth;

