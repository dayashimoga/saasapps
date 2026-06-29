import { describe, it, expect } from 'vitest';
import {
  AIMemorySchema,
  DigitalEmployeeSchema,
  RealitySearchSchema,
  EnterpriseSearchDocSchema,
  VaultRecordSchema,
  ContractSchema,
  FeedbackSchema,
  GraphNodeSchema,
  GraphEdgeSchema,
  KnowledgeGraphSchema,
  ShoppingDealSchema,
  InvestmentRecommendationSchema,
  PaymentTransactionSchema,
  LearningModuleSchema,
  ActivityFootprintSchema,
  ProductConfigSchema,
} from '../index';

describe('AIMemorySchema', () => {
  const validMemory = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    text: 'Remember this important fact',
    tags: ['user', 'web'],
    timestamp: '2024-01-15T10:30:00.000Z',
    score: 0.85,
  };

  it('validates a correct AI memory record', () => {
    expect(() => AIMemorySchema.parse(validMemory)).not.toThrow();
  });

  it('rejects missing required fields', () => {
    expect(() => AIMemorySchema.parse({ id: '550e8400-e29b-41d4-a716-446655440000' })).toThrow();
  });

  it('rejects non-UUID id', () => {
    expect(() => AIMemorySchema.parse({ ...validMemory, id: 'not-a-uuid' })).toThrow();
  });

  it('rejects empty text', () => {
    expect(() => AIMemorySchema.parse({ ...validMemory, text: '' })).toThrow();
  });

  it('rejects score below 0', () => {
    expect(() => AIMemorySchema.parse({ ...validMemory, score: -0.1 })).toThrow();
  });

  it('rejects score above 1', () => {
    expect(() => AIMemorySchema.parse({ ...validMemory, score: 1.1 })).toThrow();
  });

  it('accepts score at boundaries', () => {
    expect(() => AIMemorySchema.parse({ ...validMemory, score: 0 })).not.toThrow();
    expect(() => AIMemorySchema.parse({ ...validMemory, score: 1 })).not.toThrow();
  });

  it('accepts empty tags array', () => {
    expect(() => AIMemorySchema.parse({ ...validMemory, tags: [] })).not.toThrow();
  });
});

describe('DigitalEmployeeSchema', () => {
  const validEmployee = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Agent Alpha',
    role: 'Data Analyst',
    systemPrompt: 'Analyze datasets',
    status: 'idle' as const,
    skills: ['Python', 'SQL'],
  };

  it('validates a correct employee record', () => {
    expect(() => DigitalEmployeeSchema.parse(validEmployee)).not.toThrow();
  });

  it('accepts all valid status values', () => {
    for (const status of ['idle', 'working', 'paused', 'offline'] as const) {
      expect(() => DigitalEmployeeSchema.parse({ ...validEmployee, status })).not.toThrow();
    }
  });

  it('rejects invalid status', () => {
    expect(() => DigitalEmployeeSchema.parse({ ...validEmployee, status: 'terminated' })).toThrow();
  });

  it('rejects missing name', () => {
    const { name, ...noName } = validEmployee;
    expect(() => DigitalEmployeeSchema.parse(noName)).toThrow();
  });
});

describe('RealitySearchSchema', () => {
  const validSearch = {
    query: 'test query',
    timestamp: '2024-01-15T10:30:00.000Z',
    results: [
      {
        title: 'Physical Result',
        url: 'https://example.com',
        snippet: 'A snippet of text',
        reliability: 94,
      },
    ],
  };

  it('validates a correct search result', () => {
    expect(() => RealitySearchSchema.parse(validSearch)).not.toThrow();
  });

  it('rejects reliability above 100', () => {
    const invalid = {
      ...validSearch,
      results: [{ ...validSearch.results[0], reliability: 101 }],
    };
    expect(() => RealitySearchSchema.parse(invalid)).toThrow();
  });

  it('rejects reliability below 0', () => {
    const invalid = {
      ...validSearch,
      results: [{ ...validSearch.results[0], reliability: -1 }],
    };
    expect(() => RealitySearchSchema.parse(invalid)).toThrow();
  });

  it('rejects invalid URL', () => {
    const invalid = {
      ...validSearch,
      results: [{ ...validSearch.results[0], url: 'not-a-url' }],
    };
    expect(() => RealitySearchSchema.parse(invalid)).toThrow();
  });

  it('accepts empty results array', () => {
    expect(() => RealitySearchSchema.parse({ ...validSearch, results: [] })).not.toThrow();
  });
});

describe('EnterpriseSearchDocSchema', () => {
  const validDoc = {
    docId: '550e8400-e29b-41d4-a716-446655440000',
    title: 'Security Architecture',
    content: 'Important content',
    type: 'pdf' as const,
    lastModified: '2024-01-15T10:30:00.000Z',
  };

  it('validates a correct document', () => {
    expect(() => EnterpriseSearchDocSchema.parse(validDoc)).not.toThrow();
  });

  it('accepts all valid document types', () => {
    for (const type of ['pdf', 'slack', 'email', 'notion', 'jira'] as const) {
      expect(() => EnterpriseSearchDocSchema.parse({ ...validDoc, type })).not.toThrow();
    }
  });

  it('rejects invalid document type', () => {
    expect(() => EnterpriseSearchDocSchema.parse({ ...validDoc, type: 'word' })).toThrow();
  });
});

describe('VaultRecordSchema', () => {
  const validRecord = {
    recordId: '550e8400-e29b-41d4-a716-446655440000',
    secretName: 'API_KEY',
    encryptedValue: 'encrypted_data',
    updatedBy: 'user-1',
    lastUpdated: '2024-01-15T10:30:00.000Z',
  };

  it('validates a correct vault record', () => {
    expect(() => VaultRecordSchema.parse(validRecord)).not.toThrow();
  });

  it('rejects missing fields', () => {
    expect(() => VaultRecordSchema.parse({ recordId: validRecord.recordId })).toThrow();
  });
});

describe('ContractSchema', () => {
  const validContract = {
    contractId: '550e8400-e29b-41d4-a716-446655440000',
    title: 'Service Agreement',
    clientName: 'Acme Corp',
    value: 50000,
    status: 'draft' as const,
    clauses: ['Standard SLA'],
    signatures: [],
  };

  it('validates a correct contract', () => {
    expect(() => ContractSchema.parse(validContract)).not.toThrow();
  });

  it('accepts all valid status values', () => {
    for (const status of ['draft', 'pending_signature', 'signed', 'expired'] as const) {
      expect(() => ContractSchema.parse({ ...validContract, status })).not.toThrow();
    }
  });

  it('rejects negative contract value', () => {
    expect(() => ContractSchema.parse({ ...validContract, value: -100 })).toThrow();
  });

  it('validates signatures with datetime', () => {
    const withSig = {
      ...validContract,
      status: 'signed' as const,
      signatures: [{ signerName: 'John Doe', signedAt: '2024-01-15T10:30:00.000Z' }],
    };
    expect(() => ContractSchema.parse(withSig)).not.toThrow();
  });
});

describe('FeedbackSchema', () => {
  const validFeedback = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    customerEmail: 'customer@example.com',
    feedbackText: 'Great product!',
    rating: 5,
    sentiment: 'positive' as const,
    category: 'General',
    timestamp: '2024-01-15T10:30:00.000Z',
  };

  it('validates correct feedback', () => {
    expect(() => FeedbackSchema.parse(validFeedback)).not.toThrow();
  });

  it('rejects invalid email', () => {
    expect(() => FeedbackSchema.parse({ ...validFeedback, customerEmail: 'not-email' })).toThrow();
  });

  it('rejects rating below 1', () => {
    expect(() => FeedbackSchema.parse({ ...validFeedback, rating: 0 })).toThrow();
  });

  it('rejects rating above 5', () => {
    expect(() => FeedbackSchema.parse({ ...validFeedback, rating: 6 })).toThrow();
  });

  it('accepts all sentiment values', () => {
    for (const sentiment of ['positive', 'neutral', 'negative'] as const) {
      expect(() => FeedbackSchema.parse({ ...validFeedback, sentiment })).not.toThrow();
    }
  });
});

describe('KnowledgeGraphSchema', () => {
  it('validates a correct graph', () => {
    const graph = {
      nodes: [{ id: 'n1', label: 'Node 1', type: 'entity' }],
      edges: [{ id: 'e1', source: 'n1', target: 'n2', relationship: 'CONNECTS' }],
    };
    expect(() => KnowledgeGraphSchema.parse(graph)).not.toThrow();
  });

  it('accepts nodes with optional properties', () => {
    const node = { id: 'n1', label: 'Node', type: 'entity', properties: { key: 'value' } };
    expect(() => GraphNodeSchema.parse(node)).not.toThrow();
  });

  it('accepts nodes without properties', () => {
    const node = { id: 'n1', label: 'Node', type: 'entity' };
    expect(() => GraphNodeSchema.parse(node)).not.toThrow();
  });

  it('validates edge structure', () => {
    const edge = { id: 'e1', source: 'n1', target: 'n2', relationship: 'REVIEWS' };
    expect(() => GraphEdgeSchema.parse(edge)).not.toThrow();
  });
});

describe('ShoppingDealSchema', () => {
  const validDeal = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    query: 'laptop',
    productName: 'Best Laptop',
    originalPrice: 1200,
    dealPrice: 999,
    storeName: 'TechStore',
    savingPercent: 17,
  };

  it('validates a correct deal', () => {
    expect(() => ShoppingDealSchema.parse(validDeal)).not.toThrow();
  });

  it('accepts optional coupon code', () => {
    expect(() => ShoppingDealSchema.parse({ ...validDeal, couponCode: 'SAVE20' })).not.toThrow();
  });

  it('accepts deal without coupon code', () => {
    const result = ShoppingDealSchema.parse(validDeal);
    expect(result.couponCode).toBeUndefined();
  });
});

describe('InvestmentRecommendationSchema', () => {
  const validRec = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    ticker: 'NVDA',
    action: 'buy' as const,
    riskLevel: 'high' as const,
    priceAtRecommendation: 120.0,
    ratingReason: 'Strong AI demand',
    timestamp: '2024-01-15T10:30:00.000Z',
  };

  it('validates a correct recommendation', () => {
    expect(() => InvestmentRecommendationSchema.parse(validRec)).not.toThrow();
  });

  it('accepts all action types', () => {
    for (const action of ['buy', 'sell', 'hold'] as const) {
      expect(() => InvestmentRecommendationSchema.parse({ ...validRec, action })).not.toThrow();
    }
  });

  it('accepts all risk levels', () => {
    for (const riskLevel of ['low', 'medium', 'high'] as const) {
      expect(() => InvestmentRecommendationSchema.parse({ ...validRec, riskLevel })).not.toThrow();
    }
  });
});

describe('PaymentTransactionSchema', () => {
  const validTx = {
    paymentId: '550e8400-e29b-41d4-a716-446655440000',
    creatorId: 'creator-1',
    amount: 5.99,
    currency: 'USD',
    timestamp: '2024-01-15T10:30:00.000Z',
  };

  it('validates a correct transaction', () => {
    expect(() => PaymentTransactionSchema.parse(validTx)).not.toThrow();
  });

  it('rejects non-positive amount', () => {
    expect(() => PaymentTransactionSchema.parse({ ...validTx, amount: 0 })).toThrow();
    expect(() => PaymentTransactionSchema.parse({ ...validTx, amount: -5 })).toThrow();
  });

  it('accepts optional sender note', () => {
    expect(() => PaymentTransactionSchema.parse({ ...validTx, senderNote: 'Thanks!' })).not.toThrow();
  });
});

describe('LearningModuleSchema', () => {
  const validModule = {
    lessonId: '550e8400-e29b-41d4-a716-446655440000',
    title: 'TypeScript Basics',
    subject: 'Programming',
    completed: false,
    pointsEarned: 100,
    quizQuestions: [
      { question: 'What is TS?', options: ['A', 'B', 'C'], answerIndex: 0 },
    ],
  };

  it('validates a correct module', () => {
    expect(() => LearningModuleSchema.parse(validModule)).not.toThrow();
  });

  it('accepts empty quiz questions', () => {
    expect(() => LearningModuleSchema.parse({ ...validModule, quizQuestions: [] })).not.toThrow();
  });
});

describe('ActivityFootprintSchema', () => {
  const validFootprint = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    activityType: 'transport' as const,
    carbonOutputKg: 10.5,
    carbonOffsetKg: 3.2,
    pointsEarned: 10,
    timestamp: '2024-01-15T10:30:00.000Z',
  };

  it('validates a correct footprint', () => {
    expect(() => ActivityFootprintSchema.parse(validFootprint)).not.toThrow();
  });

  it('accepts all activity types', () => {
    for (const activityType of ['transport', 'energy', 'waste', 'food'] as const) {
      expect(() => ActivityFootprintSchema.parse({ ...validFootprint, activityType })).not.toThrow();
    }
  });

  it('rejects invalid activity type', () => {
    expect(() => ActivityFootprintSchema.parse({ ...validFootprint, activityType: 'shopping' })).toThrow();
  });
});

describe('ProductConfigSchema', () => {
  it('validates a correct product config', () => {
    const config = {
      productId: 'memory',
      name: 'Memory Layer',
      description: 'AI Memory',
      accentColor: '#6366f1',
      icon: 'brain',
      features: ['Feature 1', 'Feature 2'],
    };
    expect(() => ProductConfigSchema.parse(config)).not.toThrow();
  });
});
