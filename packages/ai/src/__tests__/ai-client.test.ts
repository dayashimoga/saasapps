import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIClient, MissingApiKeyError, ApiConnectionError } from '../index';

describe('AIClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('creates client with valid options', () => {
      const client = new AIClient({ provider: 'openai', apiKey: 'key' });
      expect(client).toBeDefined();
    });

    it('creates client without api key', () => {
      const client = new AIClient({ provider: 'openai' });
      expect(client).toBeDefined();
    });
  });

  describe('generateText', () => {
    it('throws on empty prompt', async () => {
      const client = new AIClient({ provider: 'openai', apiKey: 'key' });
      await expect(client.generateText('')).rejects.toThrow('Prompt cannot be empty');
      await expect(client.generateText('   ')).rejects.toThrow('Prompt cannot be empty');
    });

    it('throws MissingApiKeyError for openai without key', async () => {
      const client = new AIClient({ provider: 'openai' });
      await expect(client.generateText('Hello')).rejects.toThrow(MissingApiKeyError);
    });

    it('throws MissingApiKeyError for anthropic without key', async () => {
      const client = new AIClient({ provider: 'anthropic' });
      await expect(client.generateText('Hello')).rejects.toThrow(MissingApiKeyError);
    });

    it('throws MissingApiKeyError for gemini without key', async () => {
      const client = new AIClient({ provider: 'gemini' });
      await expect(client.generateText('Hello')).rejects.toThrow(MissingApiKeyError);
    });

    it('throws MissingApiKeyError for cloudflare without key', async () => {
      const client = new AIClient({ provider: 'cloudflare' });
      await expect(client.generateText('Hello')).rejects.toThrow(MissingApiKeyError);
    });

    it('throws on unsupported provider', async () => {
      const client = new AIClient({ provider: 'unknown' as any, apiKey: 'key' });
      await expect(client.generateText('Hello')).rejects.toThrow('Unsupported AI provider');
    });

    it('calls OpenAI API with correct parameters', async () => {
      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({
          choices: [{ message: { content: 'Test response' } }],
        }), { status: 200 })
      );

      const client = new AIClient({ provider: 'openai', apiKey: 'test-key' });
      const result = await client.generateText('Hello');

      expect(result).toBe('Test response');
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [url, options] = mockFetch.mock.calls[0];
      expect(url).toBe('https://api.openai.com/v1/chat/completions');
      expect(options?.method).toBe('POST');
    });

    it('calls Anthropic API with correct headers', async () => {
      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({
          content: [{ text: 'Claude response' }],
        }), { status: 200 })
      );

      const client = new AIClient({ provider: 'anthropic', apiKey: 'test-key' });
      const result = await client.generateText('Hello');

      expect(result).toBe('Claude response');
      const [, options] = mockFetch.mock.calls[0];
      const headers = options?.headers as Record<string, string>;
      expect(headers['x-api-key']).toBe('test-key');
      expect(headers['anthropic-version']).toBe('2023-06-01');
    });

    it('calls Gemini API with key in URL', async () => {
      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'Gemini response' }] } }],
        }), { status: 200 })
      );

      const client = new AIClient({ provider: 'gemini', apiKey: 'test-key' });
      const result = await client.generateText('Hello');

      expect(result).toBe('Gemini response');
      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('key=test-key');
    });

    it('throws ApiConnectionError on HTTP error', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('Unauthorized', { status: 401 })
      );

      const client = new AIClient({ provider: 'openai', apiKey: 'bad-key' });
      await expect(client.generateText('Hello')).rejects.toThrow(ApiConnectionError);
    });

    it('throws ApiConnectionError on network failure', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'));

      const client = new AIClient({ provider: 'openai', apiKey: 'key' });
      await expect(client.generateText('Hello')).rejects.toThrow(ApiConnectionError);
    });

    it('uses custom model when provided', async () => {
      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({
          choices: [{ message: { content: 'Response' } }],
        }), { status: 200 })
      );

      const client = new AIClient({ provider: 'openai', apiKey: 'key', model: 'gpt-4' });
      await client.generateText('Hello');

      const [, options] = mockFetch.mock.calls[0];
      const body = JSON.parse(options?.body as string);
      expect(body.model).toBe('gpt-4');
    });

    it('uses custom base URL when provided', async () => {
      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({
          choices: [{ message: { content: 'Response' } }],
        }), { status: 200 })
      );

      const client = new AIClient({ provider: 'openai', apiKey: 'key', baseUrl: 'https://custom.api.com/v1' });
      await client.generateText('Hello');

      const [url] = mockFetch.mock.calls[0];
      expect(url).toBe('https://custom.api.com/v1');
    });

    it('prepends system instruction to prompt', async () => {
      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({
          choices: [{ message: { content: 'Response' } }],
        }), { status: 200 })
      );

      const client = new AIClient({ provider: 'openai', apiKey: 'key' });
      await client.generateText('Analyze this', 'You are a data analyst');

      const [, options] = mockFetch.mock.calls[0];
      const body = JSON.parse(options?.body as string);
      expect(body.messages[0].content).toContain('You are a data analyst');
      expect(body.messages[0].content).toContain('Analyze this');
    });
  });

  describe('embedText', () => {
    it('throws on empty text', async () => {
      const client = new AIClient({ provider: 'openai', apiKey: 'key' });
      await expect(client.embedText('')).rejects.toThrow('Text cannot be empty');
    });

    it('calls OpenAI embeddings API with key', async () => {
      const mockEmbedding = Array.from({ length: 128 }, () => 0.1);
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({
          data: [{ embedding: mockEmbedding }],
        }), { status: 200 })
      );

      const client = new AIClient({ provider: 'openai', apiKey: 'key' });
      const result = await client.embedText('test text');

      expect(result).toEqual(mockEmbedding);
    });

    it('throws MissingApiKeyError for openai embeddings without key', async () => {
      const client = new AIClient({ provider: 'openai' });
      await expect(client.embedText('test')).rejects.toThrow(MissingApiKeyError);
    });

    it('returns deterministic fallback embedding for non-openai providers', async () => {
      const client = new AIClient({ provider: 'anthropic' });
      const result = await client.embedText('test text');

      expect(result).toHaveLength(128);
      expect(typeof result[0]).toBe('number');

      // Verify deterministic: same input = same output
      const result2 = await client.embedText('test text');
      expect(result).toEqual(result2);
    });

    it('returns normalized vectors (unit magnitude)', async () => {
      const client = new AIClient({ provider: 'anthropic' });
      const result = await client.embedText('test text');

      const magnitude = Math.sqrt(result.reduce((sum, val) => sum + val * val, 0));
      expect(magnitude).toBeCloseTo(1.0, 5);
    });

    it('different texts produce different embeddings', async () => {
      const client = new AIClient({ provider: 'anthropic' });
      const result1 = await client.embedText('hello');
      const result2 = await client.embedText('world');

      expect(result1).not.toEqual(result2);
    });
  });
});

describe('Error types', () => {
  it('MissingApiKeyError has correct name', () => {
    const err = new MissingApiKeyError('openai');
    expect(err.name).toBe('MissingApiKeyError');
    expect(err.message).toContain('openai');
    expect(err instanceof Error).toBe(true);
  });

  it('ApiConnectionError has correct name', () => {
    const err = new ApiConnectionError('anthropic', 'timeout');
    expect(err.name).toBe('ApiConnectionError');
    expect(err.message).toContain('anthropic');
    expect(err.message).toContain('timeout');
    expect(err instanceof Error).toBe(true);
  });
});
