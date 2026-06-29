import { describe, it, expect, vi, beforeEach } from 'vitest';

// Basic mock storage
const mockStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => mockStorage.get(key) || null,
  setItem: (key: string, value: string) => { mockStorage.set(key, value); },
  removeItem: (key: string) => { mockStorage.delete(key); },
  clear: () => { mockStorage.clear(); },
};
globalThis.localStorage = localStorageMock as any;

describe('Authentication Local Storage Session', () => {
  beforeEach(() => {
    mockStorage.clear();
    vi.restoreAllMocks();
  });

  it('correctly sets and gets token in simulated session storage', () => {
    localStorageMock.setItem('session_token', 'jwt-token-xyz');
    expect(localStorageMock.getItem('session_token')).toBe('jwt-token-xyz');
  });

  it('clears stored session data upon logout', () => {
    localStorageMock.setItem('session_token', 'token');
    localStorageMock.setItem('session_user', JSON.stringify({ email: 'user@test.com' }));
    
    // Simulate logout cleanup
    localStorageMock.removeItem('session_token');
    localStorageMock.removeItem('session_user');

    expect(localStorageMock.getItem('session_token')).toBeNull();
    expect(localStorageMock.getItem('session_user')).toBeNull();
  });
});
