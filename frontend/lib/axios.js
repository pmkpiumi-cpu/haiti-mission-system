import axios from 'axios';

const api = axios.create({
    baseURL: typeof window !== 'undefined' 
        ? '/api' 
        : (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api'),
    headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            const isUnauthenticated = error.response?.data?.message === 'Unauthenticated.';
            const url = error.config?.url || '';
            if (isUnauthenticated && !url.includes('/login') && typeof window !== 'undefined' && window.location.pathname !== '/login') {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.replace('/login');
            }
        }
        return Promise.reject(error);
    }
);

export default api;
