// Files kept by the Express API: from(bucket).upload / remove / list / createSignedUrl / getPublicUrl.
import { api, apiUrl, auth, qs, request, type ApiError } from './api';

type Body = ArrayBuffer | ArrayBufferView | Blob;

async function uploadBytes(bucket: string, path: string, bytes: Body, contentType: string, upsert: boolean) {
  const { data } = await auth.getSession();
  try {
    const response = await fetch(`${apiUrl}/api/storage/${bucket}/object${qs({ path, upsert: upsert || undefined })}`, {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        ...(data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
      },
      body: bytes as BodyInit,
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) {
      const error = Object.assign(new Error(json?.error?.message ?? 'Upload failed'), {
        status: response.status,
        code: json?.error?.code,
      }) as ApiError;
      return { data: null, error };
    }
    return { data: json as { path: string }, error: null };
  } catch (error) {
    return { data: null, error: Object.assign(new Error(`Không tải được ảnh lên (${apiUrl}).`), { cause: error }) as ApiError };
  }
}

export function bucket(id: string) {
  return {
    upload(path: string, bytes: Body, options: { contentType?: string; upsert?: boolean; cacheControl?: string } = {}) {
      return uploadBytes(id, path, bytes, options.contentType ?? 'image/jpeg', Boolean(options.upsert));
    },
    remove(paths: string[]) {
      return request<{ name: string }[]>('DELETE', `/api/storage/${id}/object`, { paths });
    },
    list(prefix: string, options: { search?: string } = {}) {
      return api.get<{ name: string; id: string; updated_at: string; created_at: string }[]>(
        `/api/storage/${id}/list${qs({ prefix, search: options.search })}`,
      );
    },
    async createSignedUrl(path: string, expiresIn: number) {
      const res = await api.post<{ signedUrl: string }>(`/api/storage/${id}/sign`, { path, expiresIn });
      return res.error ? res : { data: { signedUrl: apiUrl + res.data.signedUrl }, error: null };
    },
    getPublicUrl(path: string) {
      return { data: { publicUrl: `${apiUrl}/files/${id}/${path.split('/').map(encodeURIComponent).join('/')}` } };
    },
  };
}

export const storage = { from: bucket };
