import React from 'react';
import { EmptyState } from '@monorepo/ui';
import { AIMemoryView } from '../views/AIMemoryView';
import { DigitalEmployeesView } from '../views/DigitalEmployeesView';
import { RealitySearchView } from '../views/RealitySearchView';
import { EnterpriseSearchView } from '../views/EnterpriseSearchView';
import { DataVaultView } from '../views/DataVaultView';
import { ContractsView } from '../views/ContractsView';
import { FeedbackIntelligenceView } from '../views/FeedbackIntelligenceView';
import { KnowledgeGraphView } from '../views/KnowledgeGraphView';
import { ShoppingAssistantView } from '../views/ShoppingAssistantView';
import { InvestmentCopilotView } from '../views/InvestmentCopilotView';
import { CreatorPaymentsView } from '../views/CreatorPaymentsView';
import { GamifiedLearningView } from '../views/GamifiedLearningView';
import { SustainabilityTrackerView } from '../views/SustainabilityTrackerView';

export const ProductContentManager: React.FC<{
  productId: string;
  activeTab: string;
  onNotify: (title: string, body: string, type: 'info' | 'warning' | 'success') => void;
}> = ({ productId, activeTab, onNotify }) => {
  switch (productId) {
    case 'memory': return <AIMemoryView onNotify={onNotify} />;
    case 'employees': return <DigitalEmployeesView onNotify={onNotify} />;
    case 'reality': return <RealitySearchView />;
    case 'enterprise-search': return <EnterpriseSearchView />;
    case 'vault': return <DataVaultView onNotify={onNotify} />;
    case 'contract': return <ContractsView onNotify={onNotify} />;
    case 'feedback': return <FeedbackIntelligenceView onNotify={onNotify} />;
    case 'knowledge-graph': return <KnowledgeGraphView />;
    case 'shopping': return <ShoppingAssistantView />;
    case 'investment': return <InvestmentCopilotView />;
    case 'creators': return <CreatorPaymentsView onNotify={onNotify} />;
    case 'learning': return <GamifiedLearningView onNotify={onNotify} />;
    case 'sustainability': return <SustainabilityTrackerView onNotify={onNotify} />;
    default: return <EmptyState title="Not Configured" description="Product configuration details are missing." />;
  }
};
