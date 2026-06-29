import { describe, it, expect } from 'vitest';
import { AIClient, MissingApiKeyError } from './index';

describe('AI Abstraction Verification', () => {
  it('should throw MissingApiKeyError when invoking OpenAI without key', async () => {
    const client = new AIClient({ provider: 'openai' });
    await expect(client.generateText('test')).rejects.toThrow(MissingApiKeyError);
  });

  it('should throw MissingApiKeyError when invoking Anthropic without key', async () => {
    const client = new AIClient({ provider: 'anthropic' });
    await expect(client.generateText('test')).rejects.toThrow(MissingApiKeyError);
  });

  it('should throw an error for empty prompt inputs', async () => {
    const client = new AIClient({ provider: 'openai', apiKey: 'mock' });
    await expect(client.generateText('   ')).rejects.toThrow('Prompt cannot be empty');
  });

  it('should compute valid 128-dimensional embedding vectors deterministically', async () => {
    const client = new AIClient({ provider: 'gemini' });
    const vec = await client.embedText('sustainability ledger');
    expect(vec.length).toBe(128);
    // Vector must be normalized (magnitude ~1.0)
    const mag = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0));
    expect(mag).toBeCloseTo(1.0, 5);
  });
});
