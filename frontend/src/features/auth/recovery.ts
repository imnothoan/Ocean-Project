export function normalizeEmail(value: string) {
  return value.trim().normalize('NFC').toLowerCase();
}

// The server sends a six digit code for each password reset request.
export function recoveryProof(input: string, email: string) {
  const value = input.trim();
  if (/^\d{6}$/.test(value)) return { email: normalizeEmail(email), token: value };
  throw new Error('Hãy nhập mã 6 số để đặt lại mật khẩu.');
}
