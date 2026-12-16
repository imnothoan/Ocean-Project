import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export type Preview = { etag: string; uri: string };
const maxBytes = 128 * 1024;
const maxAge = 24 * 60 * 60 * 1000;

// Optional laptop cache for a member's own 256px avatar. Never keep session
// tokens, originals, other members' photos or report evidence on disk.
export function avatarCache(directory: string | undefined, secret: string | undefined, project: string, owner: string) {
  if (!directory || !secret || secret.length < 32) return;
  const derive = (purpose: string) => createHmac('sha256', secret)
    .update(JSON.stringify(['ocean-avatar-v1', purpose, project, owner])).digest();
  // Fixed slots bound the cache to 8 MiB. A collision is just a miss because
  // every project and owner has a different authenticated encryption key.
  const file = join(directory, String(derive('slot')[0] % 64) + '.bin');
  const key = derive('encryption');
  const clear = () => rm(file, { force: true }).catch(() => {});
  return {
    clear,
    async read(): Promise<Preview | undefined> {
      try {
        const data = await readFile(file);
        if (data.length > maxBytes || data.length < 28) return;
        const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
        decipher.setAuthTag(data.subarray(12, 28));
        const text = Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
        const { expires, etag, uri } = JSON.parse(text.toString());
        if (expires > Date.now()) return { etag, uri };
        await clear();
      } catch {
        // Missing/corrupt file, new laptop key, or occupied by another user.
      }
    },
    async write(preview: Preview) {
      const iv = randomBytes(12);
      const temp = file + '.' + iv.toString('hex');
      try {
        const cipher = createCipheriv('aes-256-gcm', key, iv);
        const body = cipher.update(JSON.stringify({ ...preview, expires: Date.now() + maxAge }));
        const tail = cipher.final();
        const data = Buffer.concat([iv, cipher.getAuthTag(), body, tail]);
        if (data.length > maxBytes) return;
        await mkdir(directory, { mode: 0o700, recursive: true });
        await writeFile(temp, data, { mode: 0o600, flag: 'wx' });
        await rename(temp, file);
      } catch {
        await rm(temp, { force: true }).catch(() => {});
      }
    },
  };
}
