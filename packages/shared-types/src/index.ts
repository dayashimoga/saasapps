import { z } from 'zod';

// ============================================================
// PAGINATION
// ============================================================
export const PaginationSchema = z.object({
  page: z.number(),
  limit: z.number(),
  count: z.number(),
  total: z.number().optional(),
  totalPages: z.number().optional(),
});
export type Pagination = z.infer<typeof PaginationSchema>;

export const PaginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    data: z.array(itemSchema),
    pagination: PaginationSchema,
  });

// ============================================================
// 1. AI Memory Layer
// ============================================================
export const AIMemorySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().optional(),
  text: z.string().min(1),
  tags: z.array(z.string()),
  category: z.string().default('general'),
  collectionId: z.string().nullable().optional(),
  isFavorite: z.boolean().default(false),
  timestamp: z.string().datetime(),
  score: z.number().min(0).max(1),
  createdAt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
});
export type AIMemory = z.infer<typeof AIMemorySchema>;

// ============================================================
// 2. Autonomous Digital Employees
// ============================================================
export const DigitalEmployeeSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().optional(),
  name: z.string(),
  role: z.string(),
  department: z.string().default(''),
  systemPrompt: z.string(),
  status: z.enum(['idle', 'working', 'paused', 'offline']),
  skills: z.array(z.string()),
  goals: z.array(z.string()).default([]),
  activityLog: z.array(z.any()).default([]),
  createdAt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
});
export type DigitalEmployee = z.infer<typeof DigitalEmployeeSchema>;

// ============================================================
// 3. Reality Search Engine
// ============================================================
export const RealitySearchResultSchema = z.object({
  id: z.string().optional(),
  title: z.string(),
  url: z.string(),
  snippet: z.string(),
  reliability: z.number().min(0).max(100),
  isSaved: z.union([z.boolean(), z.number()]).optional(),
});
export type RealitySearchResult = z.infer<typeof RealitySearchResultSchema>;

export const RealitySearchSchema = z.object({
  query: z.string(),
  timestamp: z.string().datetime(),
  results: z.array(RealitySearchResultSchema),
  pagination: PaginationSchema.optional(),
});
export type RealitySearch = z.infer<typeof RealitySearchSchema>;

// ============================================================
// 4. Enterprise Search Across Everything
// ============================================================
export const EnterpriseSearchDocSchema = z.object({
  docId: z.string().uuid(),
  userId: z.string().optional(),
  title: z.string(),
  content: z.string(),
  type: z.enum(['pdf', 'slack', 'email', 'notion', 'jira', 'wiki', 'crm']),
  source: z.string().default('upload'),
  permissions: z.union([z.string(), z.array(z.string())]).optional(),
  lastModified: z.string().datetime(),
});
export type EnterpriseSearchDoc = z.infer<typeof EnterpriseSearchDocSchema>;

// ============================================================
// 5. Personal Data Vault
// ============================================================
export const VaultRecordSchema = z.object({
  recordId: z.string().uuid(),
  secretName: z.string(),
  encryptedValue: z.string(),
  category: z.string().default('password'),
  updatedBy: z.string(),
  lastUpdated: z.string().datetime(),
});
export type VaultRecord = z.infer<typeof VaultRecordSchema>;

// ============================================================
// 6. AI Contract Operating System
// ============================================================
export const ContractSignatureSchema = z.object({
  signerName: z.string(),
  signedAt: z.string().datetime(),
});

export const ContractSchema = z.object({
  contractId: z.string().uuid(),
  userId: z.string().optional(),
  title: z.string(),
  clientName: z.string(),
  value: z.number().min(0),
  status: z.enum(['draft', 'pending_signature', 'signed', 'expired', 'active']),
  clauses: z.array(z.string()),
  signatures: z.array(ContractSignatureSchema),
  renewalDate: z.string().nullable().optional(),
  notes: z.string().default(''),
  createdAt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
});
export type Contract = z.infer<typeof ContractSchema>;

// ============================================================
// 7. Customer Feedback Intelligence Platform
// ============================================================
export const FeedbackSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().optional(),
  customerEmail: z.string().email(),
  feedbackText: z.string(),
  rating: z.number().min(1).max(5),
  sentiment: z.enum(['positive', 'neutral', 'negative']),
  category: z.string(),
  source: z.string().default('web'),
  assignedTo: z.string().nullable().optional(),
  status: z.string().default('open'),
  timestamp: z.string().datetime(),
  createdAt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
});
export type Feedback = z.infer<typeof FeedbackSchema>;

export const FeedbackAnalyticsSchema = z.object({
  averageRating: z.number(),
  totalFeedback: z.number(),
  nps: z.number(),
  sentimentDistribution: z.array(z.object({ sentiment: z.string(), cnt: z.number() })),
  categoryDistribution: z.array(z.object({ category: z.string(), cnt: z.number() })),
});
export type FeedbackAnalytics = z.infer<typeof FeedbackAnalyticsSchema>;

// ============================================================
// 8. Company Knowledge Graph
// ============================================================
export const GraphNodeSchema = z.object({
  id: z.string(),
  userId: z.string().optional(),
  label: z.string(),
  type: z.string(),
  properties: z.record(z.any()).optional(),
});
export const GraphEdgeSchema = z.object({
  id: z.string(),
  userId: z.string().optional(),
  source: z.string(),
  target: z.string(),
  relationship: z.string(),
});
export const KnowledgeGraphSchema = z.object({
  nodes: z.array(GraphNodeSchema),
  edges: z.array(GraphEdgeSchema),
});
export type GraphNode = z.infer<typeof GraphNodeSchema>;
export type GraphEdge = z.infer<typeof GraphEdgeSchema>;
export type KnowledgeGraph = z.infer<typeof KnowledgeGraphSchema>;

// ============================================================
// 9. Universal Smart Shopping Assistant
// ============================================================
export const ShoppingDealSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().optional(),
  query: z.string(),
  productName: z.string(),
  originalPrice: z.number(),
  dealPrice: z.number(),
  storeName: z.string(),
  couponCode: z.string().optional().nullable(),
  savingPercent: z.number(),
  isWishlisted: z.boolean().default(false),
  timestamp: z.string().optional(),
});
export type ShoppingDeal = z.infer<typeof ShoppingDealSchema>;

// ============================================================
// 10. AI Investment Co-Pilot
// ============================================================
export const InvestmentRecommendationSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().optional(),
  ticker: z.string(),
  action: z.enum(['buy', 'sell', 'hold']),
  riskLevel: z.enum(['low', 'medium', 'high']),
  priceAtRecommendation: z.number(),
  ratingReason: z.string(),
  portfolioId: z.string().nullable().optional(),
  isWatchlisted: z.boolean().default(false),
  timestamp: z.string().datetime(),
});
export type InvestmentRecommendation = z.infer<typeof InvestmentRecommendationSchema>;

// ============================================================
// 11. Creator Micro-Payment Platform
// ============================================================
export const PaymentTransactionSchema = z.object({
  paymentId: z.string().uuid(),
  userId: z.string().optional(),
  creatorId: z.string(),
  amount: z.number().positive(),
  currency: z.string().default('USD'),
  timestamp: z.string().datetime(),
  senderNote: z.string().optional().nullable(),
  status: z.string().default('completed'),
});
export type PaymentTransaction = z.infer<typeof PaymentTransactionSchema>;

export const CreatorProfileSchema = z.object({
  id: z.string().uuid(),
  userId: z.string(),
  displayName: z.string(),
  bio: z.string().default(''),
  category: z.string().default('general'),
  avatarUrl: z.string().default(''),
  totalEarnings: z.number().default(0),
  followerCount: z.number().default(0),
  createdAt: z.string(),
  updatedAt: z.string().nullable().optional(),
});
export type CreatorProfile = z.infer<typeof CreatorProfileSchema>;

// ============================================================
// 12. Gamified Learning Companion
// ============================================================
export const QuizQuestionSchema = z.object({
  question: z.string(),
  options: z.array(z.string()),
  answerIndex: z.number(),
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const LearningModuleSchema = z.object({
  lessonId: z.string().uuid(),
  userId: z.string().optional(),
  title: z.string(),
  subject: z.string(),
  completed: z.boolean(),
  pointsEarned: z.number(),
  quizQuestions: z.array(QuizQuestionSchema),
  isBookmarked: z.boolean().default(false),
  streakDays: z.number().default(0),
  lastCompletedAt: z.string().nullable().optional(),
});
export type LearningModule = z.infer<typeof LearningModuleSchema>;

// ============================================================
// 13. Sustainability Tracker
// ============================================================
export const ActivityFootprintSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().optional(),
  activityType: z.enum(['transport', 'energy', 'waste', 'food', 'water']),
  carbonOutputKg: z.number(),
  carbonOffsetKg: z.number(),
  pointsEarned: z.number(),
  timestamp: z.string().datetime(),
  createdAt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
});
export type ActivityFootprint = z.infer<typeof ActivityFootprintSchema>;

export const FootprintAnalyticsSchema = z.object({
  totalCarbonKg: z.number(),
  totalOffsetKg: z.number(),
  totalPoints: z.number(),
  netCarbonKg: z.number(),
  byActivityType: z.array(z.object({
    activityType: z.string(),
    cnt: z.number(),
    totalCarbon: z.number(),
  })),
});
export type FootprintAnalytics = z.infer<typeof FootprintAnalyticsSchema>;

// ============================================================
// Cross-cutting Types
// ============================================================
export const CollectionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string(),
  name: z.string(),
  description: z.string().default(''),
  productId: z.string(),
  color: z.string().default('#6366f1'),
  itemCount: z.number().default(0),
  createdAt: z.string(),
  updatedAt: z.string().nullable().optional(),
});
export type Collection = z.infer<typeof CollectionSchema>;

export const AuditLogSchema = z.object({
  id: z.string().uuid(),
  userId: z.string(),
  action: z.string(),
  resource: z.string(),
  resourceId: z.string().nullable().optional(),
  details: z.string().default('{}'),
  ipAddress: z.string().nullable().optional(),
  timestamp: z.string().datetime(),
});
export type AuditLog = z.infer<typeof AuditLogSchema>;

export const BookmarkSchema = z.object({
  id: z.string().uuid(),
  userId: z.string(),
  resourceType: z.string(),
  resourceId: z.string(),
  label: z.string().default(''),
  createdAt: z.string(),
});
export type Bookmark = z.infer<typeof BookmarkSchema>;

export const ActivityHistorySchema = z.object({
  id: z.string().uuid(),
  userId: z.string(),
  productId: z.string(),
  actionType: z.string(),
  description: z.string(),
  metadata: z.string().default('{}'),
  timestamp: z.string(),
});
export type ActivityHistory = z.infer<typeof ActivityHistorySchema>;

// Generic Product Meta definitions
export const ProductConfigSchema = z.object({
  productId: z.string(),
  name: z.string(),
  description: z.string(),
  accentColor: z.string(),
  icon: z.string(),
  features: z.array(z.string()),
});
export type ProductConfig = z.infer<typeof ProductConfigSchema>;
