import { describe, it, expect } from 'vitest';
import { AIMemorySchema, ContractSchema } from './index';

describe('Zod Schema Verification', () => {
  it('should validate correct AI Memory object structure', () => {
    const memory = {
      id: 'd9b232a0-4829-4ab2-921a-e8f08518cfcf',
      text: 'Meeting notes on product alignment',
      tags: ['work', 'meeting'],
      timestamp: new Date().toISOString(),
      score: 0.92
    };
    const parsed = AIMemorySchema.safeParse(memory);
    expect(parsed.success).toBe(true);
  });

  it('should reject invalid AI Memory score limits', () => {
    const memory = {
      id: 'd9b232a0-4829-4ab2-921a-e8f08518cfcf',
      text: 'Meeting notes on product alignment',
      tags: ['work'],
      timestamp: new Date().toISOString(),
      score: 1.5 // Invalid (must be <= 1.0)
    };
    const parsed = AIMemorySchema.safeParse(memory);
    expect(parsed.success).toBe(false);
  });

  it('should validate contract status values', () => {
    const contract = {
      contractId: '04a29a03-7f8e-4a0b-9c2b-e7b8c2d1b092',
      title: 'Service Agreement',
      clientName: 'Google LLC',
      value: 50000,
      status: 'pending_signature',
      clauses: ['Clause A'],
      signatures: []
    };
    const parsed = ContractSchema.safeParse(contract);
    expect(parsed.success).toBe(true);
  });
});
