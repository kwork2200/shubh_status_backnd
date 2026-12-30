import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api/admin` : '/api/admin';

export const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !location.pathname.startsWith('/login')) {
      localStorage.removeItem('admin_token');
      location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export async function getList(url: string, params: Record<string, any> = {}) {
  const res = await api.get(url, { params });
  const body = res.data;
  return { items: body.data || [], page: body.page || 1, total: body.total || 0, raw: body };
}

export async function getOne(url: string) {
  const res = await api.get(url);
  return res.data.data;
}

export async function create(url: string, payload: any) {
  const res = await api.post(url, payload);
  return res.data.data;
}

export async function update(url: string, payload: any) {
  const res = await api.patch(url, payload);
  return res.data.data;
}

export async function remove(url: string) {
  const res = await api.delete(url);
  return res.data.data;
}

export function assetUrl(url?: string | null) {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  const base = import.meta.env.VITE_API_URL || '';
  return `${base}${url}`;
}

export function errorMessage(error: any) {
  return error?.response?.data?.message || error?.message || 'Something went wrong';
}
