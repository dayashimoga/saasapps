import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sdk, ApiError } from '../index';

describe('ApiClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Request Flow and Error Handling', () => {
    it('throws ApiError on non-2xx response', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response('Internal Server Error', { status: 500 })
      );

      await expect(sdk.getMemories()).rejects.toThrow(ApiError);
    });

    it('sets proper JWT Authorization header if token exists in localStorage', async () => {
      // Mock window to simulate browser environment
      const originalWindow = globalThis.window;
      const originalLocalStorage = globalThis.localStorage;

      const mockLocalStorage = {
        getItem: vi.fn().mockReturnValue('mock-token'),
        setItem: vi.fn(),
        removeItem: vi.fn(),
      };

      // Set window context
      globalThis.window = {} as any;
      globalThis.localStorage = mockLocalStorage as any;

      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify([]), { status: 200 })
      );

      await sdk.getMemories();

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [, options] = mockFetch.mock.calls[0];
      const headers = options?.headers as Headers;
      expect(headers.get('Authorization')).toBe('Bearer mock-token');

      // Cleanup
      globalThis.window = originalWindow;
      globalThis.localStorage = originalLocalStorage;
    });
  });

  describe('1. AI Memory Layer', () => {
    it('getMemories parses lists successfully', async () => {
      const mockData = [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          text: 'Remember this fact',
          tags: ['user'],
          timestamp: '2024-01-15T10:30:00.000Z',
          score: 0.9,
        },
      ];
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockData), { status: 200 })
      );

      const res = await sdk.getMemories();
      expect(res).toEqual(mockData);
    });

    it('addMemory sends POST request and parses result', async () => {
      const mockResult = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        text: 'Save this',
        tags: ['web'],
        timestamp: '2024-01-15T10:30:00.000Z',
        score: 0.88,
      };
      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockResult), { status: 200 })
      );

      const res = await sdk.addMemory('Save this', ['web']);
      expect(res).toEqual(mockResult);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [, options] = mockFetch.mock.calls[0];
      expect(options?.method).toBe('POST');
      expect(JSON.parse(options?.body as string)).toEqual({ text: 'Save this', tags: ['web'] });
    });
  });

  describe('2. Autonomous Digital Employees', () => {
    it('getEmployees and addEmployee succeed with valid formats', async () => {
      const empData = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Agent Alpha',
        role: 'Data Analyst',
        systemPrompt: 'Instructions',
        status: 'idle' as const,
        skills: ['SQL'],
      };

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response(JSON.stringify([empData]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify(empData), { status: 200 }));

      const list = await sdk.getEmployees();
      expect(list[0]).toEqual(empData);

      const created = await sdk.addEmployee({
        name: 'Agent Alpha',
        role: 'Data Analyst',
        systemPrompt: 'Instructions',
        status: 'idle',
        skills: ['SQL'],
      });
      expect(created).toEqual(empData);
    });
  });

  describe('3. Reality Search Engine', () => {
    it('searchReality formats search query in URL', async () => {
      const mockResponse = {
        query: 'GPS coordinates',
        timestamp: '2024-01-15T10:30:00.000Z',
        results: [
          {
            title: 'Result Location',
            url: 'https://example.com',
            snippet: 'Information',
            reliability: 98,
          },
        ],
      };
      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      );

      const res = await sdk.searchReality('GPS coordinates');
      expect(res).toEqual(mockResponse);
      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('q=GPS%20coordinates');
    });
  });

  describe('4. Enterprise Search', () => {
    it('searchEnterprise formats search query in URL', async () => {
      const mockResponse = [
        {
          docId: '550e8400-e29b-41d4-a716-446655440000',
          title: 'Document',
          content: 'Details',
          type: 'pdf' as const,
          lastModified: '2024-01-15T10:30:00.000Z',
        },
      ];
      const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      );

      const res = await sdk.searchEnterprise('Jira tickets');
      expect(res).toEqual(mockResponse);
      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('q=Jira%20tickets');
    });
  });

  describe('5. Personal Data Vault', () => {
    it('getVaultSecrets and addVaultSecret function correctly', async () => {
      const secret = {
        recordId: '550e8400-e29b-41d4-a716-446655440000',
        secretName: 'DB_PASSWORD',
        encryptedValue: 'abc-123',
        updatedBy: 'user-1',
        lastUpdated: '2024-01-15T10:30:00.000Z',
      };

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response(JSON.stringify([secret]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify(secret), { status: 200 }));

      const list = await sdk.getVaultSecrets();
      expect(list[0]).toEqual(secret);

      const added = await sdk.addVaultSecret('DB_PASSWORD', 'raw-pass');
      expect(added).toEqual(secret);
    });
  });

  describe('6. AI Contract Operating System', () => {
    it('getContracts and addContract function correctly', async () => {
      const contract = {
        contractId: '550e8400-e29b-41d4-a716-446655440000',
        title: 'NDA',
        clientName: 'Partner',
        value: 0,
        status: 'draft' as const,
        clauses: ['Termination SLA'],
        signatures: [],
      };

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response(JSON.stringify([contract]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify(contract), { status: 200 }));

      const list = await sdk.getContracts();
      expect(list[0]).toEqual(contract);

      const added = await sdk.addContract('NDA', 'Partner', 0, ['Termination SLA']);
      expect(added).toEqual(contract);
    });
  });

  describe('7. Customer Feedback Intelligence', () => {
    it('getFeedback and addFeedback function correctly', async () => {
      const feedback = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        customerEmail: 'cust@domain.com',
        feedbackText: 'Love it',
        rating: 5,
        sentiment: 'positive' as const,
        category: 'Support',
        timestamp: '2024-01-15T10:30:00.000Z',
      };

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response(JSON.stringify([feedback]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify(feedback), { status: 200 }));

      const list = await sdk.getFeedback();
      expect(list[0]).toEqual(feedback);

      const added = await sdk.addFeedback('cust@domain.com', 'Love it', 5, 'positive', 'Support');
      expect(added).toEqual(feedback);
    });
  });

  describe('8. Company Knowledge Graph', () => {
    it('getKnowledgeGraph retrieves complete nodes and edges', async () => {
      const graph = {
        nodes: [{ id: 'n1', label: 'Inc', type: 'company', properties: {} }],
        edges: [{ id: 'e1', source: 'n1', target: 'n2', relationship: 'PARENT' }],
      };
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(graph), { status: 200 })
      );

      const res = await sdk.getKnowledgeGraph();
      expect(res).toEqual(graph);
    });
  });

  describe('9. Smart Shopping Assistant', () => {
    it('getShoppingDeals fetches matching products', async () => {
      const deals = [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          query: 'shoes',
          productName: 'Sneakers',
          originalPrice: 100,
          dealPrice: 80,
          storeName: 'ShoePalace',
          savingPercent: 20,
        },
      ];
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(deals), { status: 200 })
      );

      const res = await sdk.getShoppingDeals('shoes');
      expect(res).toEqual(deals);
    });
  });

  describe('10. AI Investment Co-Pilot', () => {
    it('getInvestmentRecommendations retrieves lists', async () => {
      const recs = [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          ticker: 'AAPL',
          action: 'buy' as const,
          riskLevel: 'low' as const,
          priceAtRecommendation: 180.5,
          ratingReason: 'Good sales',
          timestamp: '2024-01-15T10:30:00.000Z',
        },
      ];
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(recs), { status: 200 })
      );

      const res = await sdk.getInvestmentRecommendations();
      expect(res).toEqual(recs);
    });
  });

  describe('11. Creator Micro-Payments', () => {
    it('getTransactions and sendMicroPayment function correctly', async () => {
      const tx = {
        paymentId: '550e8400-e29b-41d4-a716-446655440000',
        creatorId: 'creator-x',
        amount: 2.5,
        currency: 'USD',
        timestamp: '2024-01-15T10:30:00.000Z',
        senderNote: 'Tip',
      };

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response(JSON.stringify([tx]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify(tx), { status: 200 }));

      const list = await sdk.getTransactions();
      expect(list[0]).toEqual(tx);

      const created = await sdk.sendMicroPayment('creator-x', 2.5, 'Tip');
      expect(created).toEqual(tx);
    });
  });

  describe('12. Gamified Learning Companion', () => {
    it('getLearningModules and completeLesson function correctly', async () => {
      const mod = {
        lessonId: '550e8400-e29b-41d4-a716-446655440000',
        title: 'Lesson 1',
        subject: 'Math',
        completed: false,
        pointsEarned: 50,
        quizQuestions: [],
      };

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response(JSON.stringify([mod]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify({ success: true }), { status: 200 }));

      const list = await sdk.getLearningModules();
      expect(list[0]).toEqual(mod);

      const isCompleted = await sdk.completeLesson('550e8400-e29b-41d4-a716-446655440000');
      expect(isCompleted).toBe(true);
    });
  });

  describe('13. Sustainability Tracker', () => {
    it('getFootprints and addActivityFootprint function correctly', async () => {
      const footprint = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        activityType: 'energy' as const,
        carbonOutputKg: 20,
        carbonOffsetKg: 20,
        pointsEarned: 60,
        timestamp: '2024-01-15T10:30:00.000Z',
      };

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response(JSON.stringify([footprint]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify(footprint), { status: 200 }));

      const list = await sdk.getFootprints();
      expect(list[0]).toEqual(footprint);

      const added = await sdk.addActivityFootprint('energy', 20, 20);
      expect(added).toEqual(footprint);
    });
  });
});
