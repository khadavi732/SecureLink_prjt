export type AuthUser = {
  id: number;
  name: string;
  email: string;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T | null;
};

const apiBaseUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

async function post<T>(path: string, values: Record<string, string>): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}/api/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Pastikan backend sedang berjalan.');
  }

  let result: ApiResponse<T>;
  try {
    result = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`Respons server tidak valid (HTTP ${response.status}).`);
  }
  if (!response.ok || !result.success || result.data === null) {
    throw new Error(result.message || 'Permintaan gagal. Silakan coba lagi.');
  }
  return result.data;
}

export function login(email: string, password: string) {
  return post<{ access_token: string; user: AuthUser }>('login', { email, password });
}

export function register(name: string, email: string, password: string) {
  return post<AuthUser>('register', { name, email, password });
}
