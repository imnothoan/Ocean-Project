export function normalizeEmail(value: string) {
  return value.trim().normalize('NFC').toLowerCase();
}

// Consume the original link in Expo Go before the mail app follows its browser redirect.
export function recoveryProof(
  input: string,
  email: string,
  projectUrl: string,
) {
  const type = 'recovery' as const;
  const value = input.trim();
  if (/^\d{6,10}$/.test(value)) return { type, email: normalizeEmail(email), token: value };
  try {
    const url = new URL(value);
    const project = new URL(projectUrl);
    const hash = url.searchParams.get('token');
    if (
      url.origin === project.origin &&
      !url.username &&
      !url.password &&
      url.pathname === '/auth/v1/verify' &&
      url.searchParams.get('type') === type &&
      hash &&
      /^[A-Za-z0-9_-]+$/.test(hash)
    ) {
      return { type, token_hash: hash };
    }
  } catch {
    // A malformed or unrelated link has the same recovery instructions.
  }
  throw new Error(
    'Hãy sao chép liên kết đặt lại mật khẩu từ email của Ocean Project hoặc nhập mã trong email.',
  );
}
