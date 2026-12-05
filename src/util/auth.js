const TOKEN_KEY = 'rj_admin_token';
const USER_KEY = 'rj_admin_user';

const safeStorage = () => {
    try {
        return window.localStorage;
    } catch {
        return null;
    }
};

const decodeExpiry = (token) => {
    try {
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        return payload.exp ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
};

export const getToken = () => {
    const token = safeStorage()?.getItem(TOKEN_KEY);
    if (!token) return null;

    const expiry = decodeExpiry(token);
    if (expiry && expiry < Date.now()) {
        clearSession();
        return null;
    }
    return token;
};

export const getUser = () => {
    try {
        return JSON.parse(safeStorage()?.getItem(USER_KEY) || 'null');
    } catch {
        return null;
    }
};

export const saveSession = (token, user) => {
    const storage = safeStorage();
    storage?.setItem(TOKEN_KEY, token);
    storage?.setItem(USER_KEY, JSON.stringify(user || null));
};

export const clearSession = () => {
    const storage = safeStorage();
    storage?.removeItem(TOKEN_KEY);
    storage?.removeItem(USER_KEY);
};

export const isAuthenticated = () => Boolean(getToken());
