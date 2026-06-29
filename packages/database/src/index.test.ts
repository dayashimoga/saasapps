import { describe, it, expect } from 'vitest';
import { D1Store, KVStore, MissingBindingError, DatabaseQueryError } from './index';

describe('Database Bindings Validation', () => {
  it('should throw MissingBindingError when KV binding is undefined', () => {
    expect(() => new KVStore(undefined)).toThrow(MissingBindingError);
  });

  it('should throw MissingBindingError when D1 binding is undefined', () => {
    expect(() => new D1Store(undefined)).toThrow(MissingBindingError);
  });

  it('should format clean DatabaseQueryError when database prep fails', async () => {
    // Simulated broken binding executing prepare
    const brokenD1 = {
      prepare(query: string) {
        return {
          bind() {
            return {
              async all() {
                return { results: [], success: false, error: 'Table not found' };
              },
              async run() {
                return { success: false, error: 'Table not found' };
              }
            };
          }
        };
      }
    } as any;

    const d1 = new D1Store(brokenD1);
    await expect(d1.executeQuery('SELECT * FROM non_existent')).rejects.toThrow(DatabaseQueryError);
  });
});
