import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  AIMemory, AIMemorySchema,
  DigitalEmployee, DigitalEmployeeSchema,
  RealitySearch, RealitySearchSchema,
  EnterpriseSearchDoc, EnterpriseSearchDocSchema,
  VaultRecord, VaultRecordSchema,
  Contract, ContractSchema,
  Feedback, FeedbackSchema,
  FeedbackAnalytics, FeedbackAnalyticsSchema,
  KnowledgeGraph, KnowledgeGraphSchema,
  ShoppingDeal, ShoppingDealSchema,
  InvestmentRecommendation, InvestmentRecommendationSchema,
  PaymentTransaction, PaymentTransactionSchema,
  CreatorProfile, CreatorProfileSchema,
  LearningModule, LearningModuleSchema,
  ActivityFootprint, ActivityFootprintSchema,
  FootprintAnalytics, FootprintAnalyticsSchema,
  Collection, CollectionSchema,
  AuditLog, AuditLogSchema,
  Bookmark, BookmarkSchema,
  Pagination, PaginationSchema
} from '@monorepo/shared-types';
import { z } from 'zod';

// ============================================================
// API Client
// ============================================================

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(`API request failed with status ${status}: ${message}`);
    this.name = 'ApiError';
  }
}

export class ApiClient {
  private apiHost: string;

  constructor() {
    // Dynamic api host resolution: if local browser, route to backend port 8787 automatically
    if (typeof window !== 'undefined') {
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        this.apiHost = `${window.location.protocol}//${window.location.hostname}:8787`;
      } else {
        this.apiHost = window.location.origin;
      }
    } else {
      this.apiHost = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8787';
    }
  }

  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const url = `${this.apiHost}${path}`;
    const headers = new Headers(options?.headers);
    headers.set('Content-Type', 'application/json');

    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('session_token');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      throw new ApiError(res.status, await res.text());
    }

    return res.json() as Promise<T>;
  }

  // --- Auth ---
  async login(email: string, password: string) {
    return this.request<{ token: string; user: { id: string; email: string; name: string; role: string } }>('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    });
  }
  async register(email: string, password: string, name: string) {
    return this.request<{ token: string; user: { id: string; email: string; name: string; role: string } }>('/api/auth/register', {
      method: 'POST', body: JSON.stringify({ email, password, name }),
    });
  }
  async getMe() {
    return this.request<{ user: any }>('/api/auth/me');
  }
  async updateProfile(data: { name?: string; avatarUrl?: string; locale?: string; theme?: string }) {
    return this.request<{ success: boolean }>('/api/auth/me', { method: 'PATCH', body: JSON.stringify(data) });
  }

  // --- 1. AI Memory Layer ---
  async getMemories(params?: { page?: number; q?: string; tag?: string; category?: string }): Promise<{ data: AIMemory[]; pagination: Pagination }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.q) qs.set('q', params.q);
    if (params?.tag) qs.set('tag', params.tag);
    if (params?.category) qs.set('category', params.category);
    const res = await this.request<any>(`/api/memories?${qs}`);
    return { data: z.array(AIMemorySchema).parse(res.data), pagination: res.pagination };
  }
  async addMemory(text: string, tags: string[], category?: string): Promise<AIMemory> {
    const record = await this.request<any>('/api/memories', {
      method: 'POST', body: JSON.stringify({ text, tags, category }),
    });
    return AIMemorySchema.parse(record);
  }
  async updateMemory(id: string, data: { text?: string; tags?: string[]; category?: string; isFavorite?: boolean }) {
    return this.request<{ success: boolean }>(`/api/memories/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }
  async deleteMemory(id: string) {
    return this.request<{ success: boolean }>(`/api/memories/${id}`, { method: 'DELETE' });
  }

  // --- 2. Autonomous Digital Employees ---
  async getEmployees(params?: { page?: number; q?: string; department?: string }): Promise<{ data: DigitalEmployee[]; pagination: Pagination }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.q) qs.set('q', params.q);
    if (params?.department) qs.set('department', params.department);
    const res = await this.request<any>(`/api/employees?${qs}`);
    return { data: z.array(DigitalEmployeeSchema).parse(res.data), pagination: res.pagination };
  }
  async addEmployee(employee: Omit<DigitalEmployee, 'id'>): Promise<DigitalEmployee> {
    const record = await this.request<any>('/api/employees', { method: 'POST', body: JSON.stringify(employee) });
    return DigitalEmployeeSchema.parse(record);
  }
  async updateEmployee(id: string, data: Partial<DigitalEmployee>) {
    return this.request<{ success: boolean }>(`/api/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }
  async deleteEmployee(id: string) {
    return this.request<{ success: boolean }>(`/api/employees/${id}`, { method: 'DELETE' });
  }

  // --- 3. Reality Search Engine ---
  async searchReality(query: string): Promise<RealitySearch> {
    const data = await this.request<any>(`/api/reality-search?q=${encodeURIComponent(query)}`);
    return RealitySearchSchema.parse(data);
  }
  async saveSearch(data: { query: string; title: string; url: string; snippet?: string; reliability?: number }) {
    return this.request<any>('/api/reality-search', { method: 'POST', body: JSON.stringify(data) });
  }

  // --- 4. Enterprise Search ---
  async searchEnterprise(query: string, type?: string): Promise<{ data: EnterpriseSearchDoc[]; pagination: Pagination }> {
    const qs = new URLSearchParams({ q: query });
    if (type) qs.set('type', type);
    const res = await this.request<any>(`/api/enterprise-search?${qs}`);
    return { data: z.array(EnterpriseSearchDocSchema).parse(res.data), pagination: res.pagination };
  }
  async indexDocument(title: string, content: string, type: string, source?: string) {
    return this.request<any>('/api/enterprise-docs', { method: 'POST', body: JSON.stringify({ title, content, type, source }) });
  }
  async deleteDocument(id: string) {
    return this.request<{ success: boolean }>(`/api/enterprise-docs/${id}`, { method: 'DELETE' });
  }

  // --- 5. Personal Data Vault ---
  async getVaultSecrets(): Promise<VaultRecord[]> {
    const res = await this.request<any>('/api/vault');
    return z.array(VaultRecordSchema).parse(res.data || res);
  }
  async addVaultSecret(name: string, value: string, category?: string): Promise<VaultRecord> {
    const record = await this.request<any>('/api/vault', { method: 'POST', body: JSON.stringify({ name, value, category }) });
    return VaultRecordSchema.parse(record);
  }
  async deleteVaultSecret(id: string) {
    return this.request<{ success: boolean }>(`/api/vault/${id}`, { method: 'DELETE' });
  }

  // --- 6. AI Contract Operating System ---
  async getContracts(params?: { page?: number; q?: string; status?: string }): Promise<{ data: Contract[]; pagination: Pagination }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.q) qs.set('q', params.q);
    if (params?.status) qs.set('status', params.status);
    const res = await this.request<any>(`/api/contracts?${qs}`);
    return { data: z.array(ContractSchema).parse(res.data), pagination: res.pagination };
  }
  async addContract(title: string, clientName: string, value: number, clauses: string[], renewalDate?: string): Promise<Contract> {
    const record = await this.request<any>('/api/contracts', { method: 'POST', body: JSON.stringify({ title, clientName, value, clauses, renewalDate }) });
    return ContractSchema.parse(record);
  }
  async updateContract(id: string, data: Partial<Contract>) {
    return this.request<{ success: boolean }>(`/api/contracts/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }
  async deleteContract(id: string) {
    return this.request<{ success: boolean }>(`/api/contracts/${id}`, { method: 'DELETE' });
  }

  // --- 7. Customer Feedback Intelligence ---
  async getFeedback(params?: { page?: number; sentiment?: string; category?: string; minRating?: number }): Promise<{ data: Feedback[]; pagination: Pagination }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.sentiment) qs.set('sentiment', params.sentiment);
    if (params?.category) qs.set('category', params.category);
    if (params?.minRating) qs.set('minRating', String(params.minRating));
    const res = await this.request<any>(`/api/feedback?${qs}`);
    return { data: z.array(FeedbackSchema).parse(res.data), pagination: res.pagination };
  }
  async getFeedbackAnalytics(): Promise<FeedbackAnalytics> {
    const data = await this.request<any>('/api/feedback/analytics');
    return FeedbackAnalyticsSchema.parse(data);
  }
  async addFeedback(email: string, text: string, rating: number, sentiment: 'positive' | 'neutral' | 'negative', category: string): Promise<Feedback> {
    const record = await this.request<any>('/api/feedback', { method: 'POST', body: JSON.stringify({ email, text, rating, sentiment, category }) });
    return FeedbackSchema.parse(record);
  }
  async deleteFeedback(id: string) {
    return this.request<{ success: boolean }>(`/api/feedback/${id}`, { method: 'DELETE' });
  }

  // --- 8. Company Knowledge Graph ---
  async getKnowledgeGraph(): Promise<KnowledgeGraph> {
    const data = await this.request<any>('/api/knowledge-graph');
    return KnowledgeGraphSchema.parse(data);
  }
  async addKnowledgeNode(label: string, type: string, properties: Record<string, any> = {}): Promise<any> {
    return this.request<any>('/api/knowledge-graph/nodes', { method: 'POST', body: JSON.stringify({ label, type, properties }) });
  }
  async addKnowledgeEdge(source: string, target: string, relationship: string): Promise<any> {
    return this.request<any>('/api/knowledge-graph/edges', { method: 'POST', body: JSON.stringify({ source, target, relationship }) });
  }
  async deleteKnowledgeNode(id: string) {
    return this.request<{ success: boolean }>(`/api/knowledge-graph/nodes/${id}`, { method: 'DELETE' });
  }

  // --- 9. Shopping ---
  async getShoppingDeals(query: string): Promise<{ data: ShoppingDeal[]; pagination: Pagination }> {
    const res = await this.request<any>(`/api/shopping-deals?q=${encodeURIComponent(query)}`);
    return { data: z.array(ShoppingDealSchema).parse(res.data), pagination: res.pagination };
  }
  async addShoppingDeal(deal: Omit<ShoppingDeal, 'id' | 'savingPercent' | 'timestamp'>): Promise<ShoppingDeal> {
    const record = await this.request<any>('/api/shopping-deals', { method: 'POST', body: JSON.stringify(deal) });
    return ShoppingDealSchema.parse(record);
  }
  async deleteShoppingDeal(id: string) {
    return this.request<{ success: boolean }>(`/api/shopping-deals/${id}`, { method: 'DELETE' });
  }

  // --- 10. Investments ---
  async getInvestmentRecommendations(params?: { page?: number; ticker?: string; action?: string }): Promise<{ data: InvestmentRecommendation[]; pagination: Pagination }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.ticker) qs.set('ticker', params.ticker);
    if (params?.action) qs.set('action', params.action);
    const res = await this.request<any>(`/api/investments?${qs}`);
    return { data: z.array(InvestmentRecommendationSchema).parse(res.data), pagination: res.pagination };
  }
  async addInvestment(data: { ticker: string; action: string; riskLevel: string; priceAtRecommendation: number; ratingReason: string }) {
    return this.request<any>('/api/investments', { method: 'POST', body: JSON.stringify(data) });
  }
  async deleteInvestment(id: string) {
    return this.request<{ success: boolean }>(`/api/investments/${id}`, { method: 'DELETE' });
  }

  // --- 11. Creator Payments ---
  async getTransactions(page?: number): Promise<{ data: PaymentTransaction[]; pagination: Pagination }> {
    const qs = page ? `?page=${page}` : '';
    const res = await this.request<any>(`/api/transactions${qs}`);
    return { data: z.array(PaymentTransactionSchema).parse(res.data), pagination: res.pagination };
  }
  async sendMicroPayment(creatorId: string, amount: number, senderNote?: string): Promise<PaymentTransaction> {
    const record = await this.request<any>('/api/transactions', { method: 'POST', body: JSON.stringify({ creatorId, amount, senderNote }) });
    return PaymentTransactionSchema.parse(record);
  }
  async getCreatorProfile(id: string): Promise<CreatorProfile> {
    const data = await this.request<any>(`/api/creators/${id}`);
    return CreatorProfileSchema.parse(data);
  }
  async upsertCreatorProfile(data: { displayName: string; bio?: string; category?: string; avatarUrl?: string }) {
    return this.request<any>('/api/creators', { method: 'POST', body: JSON.stringify(data) });
  }

  // --- 12. Learning ---
  async getLearningModules(params?: { page?: number; subject?: string; completed?: boolean }): Promise<{ data: LearningModule[]; pagination: Pagination }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.subject) qs.set('subject', params.subject);
    if (params?.completed !== undefined) qs.set('completed', String(params.completed));
    const res = await this.request<any>(`/api/learning?${qs}`);
    return { data: z.array(LearningModuleSchema).parse(res.data), pagination: res.pagination };
  }
  async completeLesson(lessonId: string): Promise<{ success: boolean; pointsEarned: number; streakDays: number }> {
    return this.request<{ success: boolean; pointsEarned: number; streakDays: number }>(`/api/learning/${lessonId}/complete`, { method: 'POST' });
  }
  async addLearningModule(data: { title: string; subject: string; pointsEarned?: number; quizQuestions?: any[] }) {
    return this.request<any>('/api/learning', { method: 'POST', body: JSON.stringify(data) });
  }
  async deleteLearningModule(id: string) {
    return this.request<{ success: boolean }>(`/api/learning/${id}`, { method: 'DELETE' });
  }

  // --- 13. Sustainability ---
  async getFootprints(params?: { page?: number; type?: string }): Promise<{ data: ActivityFootprint[]; pagination: Pagination }> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.type) qs.set('type', params.type);
    const res = await this.request<any>(`/api/footprints?${qs}`);
    return { data: z.array(ActivityFootprintSchema).parse(res.data), pagination: res.pagination };
  }
  async getFootprintAnalytics(): Promise<FootprintAnalytics> {
    const data = await this.request<any>('/api/footprints/analytics');
    return FootprintAnalyticsSchema.parse(data);
  }
  async addActivityFootprint(type: 'transport' | 'energy' | 'waste' | 'food' | 'water', carbon: number, offset: number): Promise<ActivityFootprint> {
    const record = await this.request<any>('/api/footprints', { method: 'POST', body: JSON.stringify({ type, carbon, offset }) });
    return ActivityFootprintSchema.parse(record);
  }
  async deleteFootprint(id: string) {
    return this.request<{ success: boolean }>(`/api/footprints/${id}`, { method: 'DELETE' });
  }

  // --- Cross-cutting ---
  async getCollections(productId?: string): Promise<Collection[]> {
    const qs = productId ? `?productId=${productId}` : '';
    const list = await this.request<any[]>(`/api/collections${qs}`);
    return z.array(CollectionSchema).parse(list);
  }
  async createCollection(data: { name: string; productId: string; description?: string; color?: string }) {
    return this.request<any>('/api/collections', { method: 'POST', body: JSON.stringify(data) });
  }
  async deleteCollection(id: string) {
    return this.request<{ success: boolean }>(`/api/collections/${id}`, { method: 'DELETE' });
  }

  async getAuditLogs(page?: number): Promise<{ data: AuditLog[]; pagination: Pagination }> {
    const qs = page ? `?page=${page}` : '';
    const res = await this.request<any>(`/api/audit-logs${qs}`);
    return { data: z.array(AuditLogSchema).parse(res.data), pagination: res.pagination };
  }

  async getBookmarks(type?: string): Promise<Bookmark[]> {
    const qs = type ? `?type=${type}` : '';
    const list = await this.request<any[]>(`/api/bookmarks${qs}`);
    return z.array(BookmarkSchema).parse(list);
  }
  async createBookmark(data: { resourceType: string; resourceId: string; label?: string }) {
    return this.request<any>('/api/bookmarks', { method: 'POST', body: JSON.stringify(data) });
  }
  async deleteBookmark(id: string) {
    return this.request<{ success: boolean }>(`/api/bookmarks/${id}`, { method: 'DELETE' });
  }

  async exportData(resource: string) {
    return this.request<{ resource: string; exportedAt: string; count: number; data: any[] }>(`/api/export/${resource}`);
  }
}

// Singleton global SDK client
export const sdk = new ApiClient();

// ============================================================
// TanStack Query Hooks
// ============================================================

export const useAIMemories = (params?: { q?: string; tag?: string; category?: string }) => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['memories', params], 
    queryFn: () => sdk.getMemories(params),
    retry: 2
  });
  const addMutation = useMutation({
    mutationFn: ({ text, tags, category }: { text: string; tags: string[]; category?: string }) => sdk.addMemory(text, tags, category),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memories'] })
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { text?: string; tags?: string[]; category?: string; isFavorite?: boolean } }) => sdk.updateMemory(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memories'] })
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteMemory(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['memories'] })
  });
  return { 
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
    addMemory: addMutation.mutateAsync, 
    updateMemory: updateMutation.mutateAsync,
    deleteMemory: deleteMutation.mutateAsync,
  };
};

export const useEmployees = (params?: { q?: string; department?: string }) => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['employees', params], 
    queryFn: () => sdk.getEmployees(params),
    retry: 2
  });
  const addMutation = useMutation({
    mutationFn: (emp: Omit<DigitalEmployee, 'id'>) => sdk.addEmployee(emp),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] })
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DigitalEmployee> }) => sdk.updateEmployee(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] })
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteEmployee(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] })
  });
  return { 
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
    addEmployee: addMutation.mutateAsync,
    updateEmployee: updateMutation.mutateAsync,
    deleteEmployee: deleteMutation.mutateAsync,
  };
};

export const useRealitySearch = (queryStr: string) => {
  return useQuery({
    queryKey: ['reality-search', queryStr],
    queryFn: () => sdk.searchReality(queryStr),
    enabled: queryStr.length > 0,
    retry: 1
  });
};

export const useEnterpriseSearch = (queryStr: string, type?: string) => {
  const query = useQuery({
    queryKey: ['enterprise-search', queryStr, type],
    queryFn: () => sdk.searchEnterprise(queryStr, type),
    enabled: queryStr.length > 0,
    retry: 1
  });
  return {
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
  };
};

export const useVaultSecrets = () => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['vault'], 
    queryFn: () => sdk.getVaultSecrets(),
    retry: 2
  });
  const addMutation = useMutation({
    mutationFn: ({ name, value, category }: { name: string; value: string; category?: string }) => sdk.addVaultSecret(name, value, category),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vault'] })
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteVaultSecret(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vault'] })
  });
  return { ...query, addSecret: addMutation.mutateAsync, deleteSecret: deleteMutation.mutateAsync };
};

export const useContracts = (params?: { q?: string; status?: string }) => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['contracts', params], 
    queryFn: () => sdk.getContracts(params),
    retry: 2
  });
  const addMutation = useMutation({
    mutationFn: ({ title, clientName, value, clauses }: { title: string; clientName: string; value: number; clauses: string[] }) => 
      sdk.addContract(title, clientName, value, clauses),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['contracts'] })
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Contract> }) => sdk.updateContract(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['contracts'] })
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteContract(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['contracts'] })
  });
  return { 
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
    addContract: addMutation.mutateAsync,
    updateContract: updateMutation.mutateAsync,
    deleteContract: deleteMutation.mutateAsync,
  };
};

export const useFeedbacks = (params?: { sentiment?: string; category?: string; minRating?: number }) => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['feedback', params], 
    queryFn: () => sdk.getFeedback(params),
    retry: 2
  });
  const addMutation = useMutation({
    mutationFn: (args: { email: string; text: string; rating: number; sentiment: 'positive' | 'neutral' | 'negative'; category: string }) => 
      sdk.addFeedback(args.email, args.text, args.rating, args.sentiment, args.category),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feedback'] })
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteFeedback(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feedback'] })
  });
  return { 
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
    addFeedback: addMutation.mutateAsync,
    deleteFeedback: deleteMutation.mutateAsync,
  };
};

export const useFeedbackAnalytics = () => {
  return useQuery({
    queryKey: ['feedback-analytics'],
    queryFn: () => sdk.getFeedbackAnalytics(),
    retry: 2,
  });
};

export const useKnowledgeGraph = () => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['knowledge-graph'], 
    queryFn: () => sdk.getKnowledgeGraph(),
    retry: 2
  });
  const addNodeMutation = useMutation({
    mutationFn: (args: { label: string; type: string; properties?: Record<string, any> }) => 
      sdk.addKnowledgeNode(args.label, args.type, args.properties),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['knowledge-graph'] })
  });
  const addEdgeMutation = useMutation({
    mutationFn: (args: { source: string; target: string; relationship: string }) => 
      sdk.addKnowledgeEdge(args.source, args.target, args.relationship),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['knowledge-graph'] })
  });
  const deleteNodeMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteKnowledgeNode(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['knowledge-graph'] })
  });
  return { 
    ...query, 
    addNode: addNodeMutation.mutateAsync, 
    addEdge: addEdgeMutation.mutateAsync,
    deleteNode: deleteNodeMutation.mutateAsync,
  };
};

export const useShoppingDeals = (queryStr: string) => {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['shopping-deals', queryStr],
    queryFn: () => sdk.getShoppingDeals(queryStr),
    enabled: queryStr.length > 0,
    retry: 1
  });
  const addMutation = useMutation({
    mutationFn: (deal: Omit<ShoppingDeal, 'id' | 'savingPercent' | 'timestamp'>) => sdk.addShoppingDeal(deal),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shopping-deals'] })
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteShoppingDeal(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shopping-deals'] })
  });
  return { 
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
    addDeal: addMutation.mutateAsync,
    deleteDeal: deleteMutation.mutateAsync,
  };
};

export const useInvestmentRecommendations = (params?: { ticker?: string; action?: string }) => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['investments', params], 
    queryFn: () => sdk.getInvestmentRecommendations(params),
    retry: 2
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteInvestment(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['investments'] })
  });
  return {
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
    deleteInvestment: deleteMutation.mutateAsync,
  };
};

export const useMicroPayments = () => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['transactions'], 
    queryFn: () => sdk.getTransactions(),
    retry: 2
  });
  const mutation = useMutation({
    mutationFn: (args: { creatorId: string; amount: number; senderNote?: string }) => 
      sdk.sendMicroPayment(args.creatorId, args.amount, args.senderNote),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] })
  });
  return { 
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
    sendPayment: mutation.mutateAsync,
  };
};

export const useLearningCompanion = (params?: { subject?: string; completed?: boolean }) => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['learning', params], 
    queryFn: () => sdk.getLearningModules(params),
    retry: 2
  });
  const completeMutation = useMutation({
    mutationFn: (lessonId: string) => sdk.completeLesson(lessonId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['learning'] })
  });
  const addMutation = useMutation({
    mutationFn: (data: { title: string; subject: string; pointsEarned?: number; quizQuestions?: any[] }) => sdk.addLearningModule(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['learning'] })
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteLearningModule(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['learning'] })
  });
  return { 
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
    completeLesson: completeMutation.mutateAsync,
    addModule: addMutation.mutateAsync,
    deleteModule: deleteMutation.mutateAsync,
  };
};

export const useSustainabilityTracker = (params?: { type?: string }) => {
  const queryClient = useQueryClient();
  const query = useQuery({ 
    queryKey: ['footprints', params], 
    queryFn: () => sdk.getFootprints(params),
    retry: 2
  });
  const mutation = useMutation({
    mutationFn: (args: { type: 'transport' | 'energy' | 'waste' | 'food' | 'water'; carbon: number; offset: number }) => 
      sdk.addActivityFootprint(args.type, args.carbon, args.offset),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['footprints'] })
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteFootprint(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['footprints'] })
  });
  return { 
    data: query.data?.data,
    pagination: query.data?.pagination,
    isLoading: query.isLoading,
    error: query.error,
    logActivity: mutation.mutateAsync,
    deleteFootprint: deleteMutation.mutateAsync,
  };
};

export const useFootprintAnalytics = () => {
  return useQuery({
    queryKey: ['footprint-analytics'],
    queryFn: () => sdk.getFootprintAnalytics(),
    retry: 2,
  });
};

export const useCollections = (productId?: string) => {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['collections', productId],
    queryFn: () => sdk.getCollections(productId),
    retry: 2,
  });
  const createMutation = useMutation({
    mutationFn: (data: { name: string; productId: string; description?: string; color?: string }) => sdk.createCollection(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['collections'] }),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteCollection(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['collections'] }),
  });
  return { ...query, createCollection: createMutation.mutateAsync, deleteCollection: deleteMutation.mutateAsync };
};

export const useAuditLogs = () => {
  return useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => sdk.getAuditLogs(),
    retry: 2,
  });
};

export const useBookmarks = (type?: string) => {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['bookmarks', type],
    queryFn: () => sdk.getBookmarks(type),
    retry: 2,
  });
  const createMutation = useMutation({
    mutationFn: (data: { resourceType: string; resourceId: string; label?: string }) => sdk.createBookmark(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookmarks'] }),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sdk.deleteBookmark(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookmarks'] }),
  });
  return { ...query, createBookmark: createMutation.mutateAsync, deleteBookmark: deleteMutation.mutateAsync };
};

export const useExport = (resource: string) => {
  return useQuery({
    queryKey: ['export', resource],
    queryFn: () => sdk.exportData(resource),
    enabled: false, // only fetch on demand
    retry: 1,
  });
};
