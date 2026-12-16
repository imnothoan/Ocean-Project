// Files kept by the Express API: from(bucket).upload / remove / list / createSignedUrl / getPublicUrl.
import { api, apiUrl, auth, qs, request, type ApiError } from './api';

import { File } from 'expo-file-system';
import { Platform } from 'react-native';

export type UploadBody = ArrayBuffer | ArrayBufferView | Blob | File;

// Keep local files on the native side instead of copying all image bytes
// into the JS heap and back through React Native's fetch implementation.
export async function openPhoto(uri: string) {
  if (Platform.OS !== 'web') return new File(uri);
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Không đọc được ảnh đã chọn.');
  return response.blob();
}

async function send(url: string, bytes: UploadBody, headers: Record<string, string>) {
  if ('upload' in bytes) {
    const { status, body } = await bytes.upload(url, { headers, httpMethod: 'POST', sessionType: 'foreground' });
    let json = null;
    try { json = JSON.parse(body); } catch { /* E.g. a proxy rejecting a large file. */ }
    return { status, json };
  }
  const response = await fetch(url, { method: 'POST', headers, body: bytes as BodyInit });
  return { status: response.status, json: await response.json().catch(() => null) };
}

async function uploadBytes(bucket: string, path: string, bytes: UploadBody, contentType: string, upsert: boolean) {
  const { data } = await auth.getSession();
  try {
    const url = `${apiUrl}/api/storage/${bucket}/object${qs({ path, upsert: upsert || undefined })}`;
    const { status, json } = await send(url, bytes, {
      'Content-Type': contentType,
      ...(data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
    });
    if (status < 200 || status >= 300 || !json?.path) {
      const error = Object.assign(new Error(json?.error?.message ?? 'Upload failed'), {
        status,
        code: json?.error?.code,
      }) as ApiError;
      return { data: null, error };
    }
    return { data: json as { path: string; avatarUri?: string }, error: null };
  } catch (error) {
    return { data: null, error: Object.assign(new Error(`Không tải được ảnh lên (${apiUrl}).`), { cause: error }) as ApiError };
  }
}

export function bucket(id: string) {
  return {
    upload(path: string, bytes: UploadBody, options: { contentType?: string; upsert?: boolean; cacheControl?: string } = {}) {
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

export async function readAvatar(id: string, signal?: AbortSignal) {
  const { data, error } = await api.get<{ uri: string }>('/api/profiles/' + encodeURIComponent(id) + '/avatar', signal);
  if (error) throw error;
  return data.uri;
}

// A local picker URI and a full-screen viewer must always keep the original.
export function albumCard(uri: string) {
  return uri.startsWith(apiUrl + '/files/community-photos/') || uri.startsWith(apiUrl + '/files/event-photos/')
    ? uri + '?size=card'
    : uri;
}

export async function evidencePreview(path: string, signal: AbortSignal) {
  const { data, error } = await api.get<{ uri: string }>(
    '/api/storage/report-evidence/preview' + qs({ path }), signal,
  );
  if (error) throw error;
  return data.uri;
}
