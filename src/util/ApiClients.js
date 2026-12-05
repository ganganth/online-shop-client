import axios from 'axios';
import { getToken, clearSession } from './auth';

const apiClient = axios.create({
    baseURL: process.env.REACT_APP_CLIENT_API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

apiClient.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        // Session expired / invalid: drop it and send the admin back to login.
        if (error.response?.status === 401 && getToken()) {
            clearSession();
            if (window.location.pathname.startsWith('/admin')) {
                window.location.assign('/rj-specialPu/login');
            }
        }
        return Promise.reject(error);
    }
);

export const getErrorMessage = (error, fallback = 'Something went wrong') =>
    error?.response?.data?.message || error?.message || fallback;

export default apiClient;
