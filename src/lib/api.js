
import { API_URL } from '../config/api';
import { authClient } from './auth-client';

export async function apiFetch(path, { method = 'GET', body, headers } = {}) {
  const cookie = await authClient.getCookie();

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      accept: 'application/json',
      ...(body !== undefined
        ? { 'content-type': 'application/json' }
        : {}),
      'expo-origin': 'hireloop://',
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed (${response.status}).`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
