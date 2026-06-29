import React from 'react';
import { 
  Brain, Users, Globe, Search, Lock, FileText, BarChart, 
  Share2, ShoppingBag, TrendingUp, DollarSign, Award, Leaf, Sparkles 
} from 'lucide-react';

export const getProductIcon = (productId: string) => {
  switch (productId) {
    case 'memory': return <Brain className="w-5 h-5" />;
    case 'employees': return <Users className="w-5 h-5" />;
    case 'reality': return <Globe className="w-5 h-5" />;
    case 'enterprise-search': return <Search className="w-5 h-5" />;
    case 'vault': return <Lock className="w-5 h-5" />;
    case 'contract': return <FileText className="w-5 h-5" />;
    case 'feedback': return <BarChart className="w-5 h-5" />;
    case 'knowledge-graph': return <Share2 className="w-5 h-5" />;
    case 'shopping': return <ShoppingBag className="w-5 h-5" />;
    case 'investment': return <TrendingUp className="w-5 h-5" />;
    case 'creators': return <DollarSign className="w-5 h-5" />;
    case 'learning': return <Award className="w-5 h-5" />;
    case 'sustainability': return <Leaf className="w-5 h-5" />;
    default: return <Sparkles className="w-5 h-5" />;
  }
};
