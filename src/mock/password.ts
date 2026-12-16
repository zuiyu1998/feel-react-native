export const DEMO_PASSWORD = 'feel-demo-123456';
export const SMS_MOCK_CODE = '123456';

/**
 * Mock 密码哈希（djb2 变体，仅避免明文落盘，非安全哈希；真实后端用 Argon2id）。
 */
export function hashPassword(password: string): string {
  let hash = 5381;
  for (let i = 0; i < password.length; i += 1) {
    hash = ((hash << 5) + hash + password.charCodeAt(i)) >>> 0;
  }
  return `mock-pw:${hash.toString(16).padStart(8, '0')}`;
}

export function isValidPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 64;
}
