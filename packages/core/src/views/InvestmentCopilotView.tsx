import React, { useState } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select, ChartWidget, DataTable } from '@monorepo/ui';
import { useInvestmentRecommendations, sdk } from '@monorepo/api-sdk';
import { InvestmentRecommendation } from '@monorepo/shared-types';
import { Landmark, TrendingUp, TrendingDown, DollarSign, ShieldAlert, Plus, Watch, Trash2, PieChart, Sparkles } from 'lucide-react';

export const InvestmentCopilotView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const { data: recs, isLoading, deleteInvestment } = useInvestmentRecommendations({ ticker: searchQuery, action: actionFilter });

  const [activeTab, setActiveTab] = useState('recs');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  // Ingestion state
  const [ticker, setTicker] = useState('');
  const [action, setAction] = useState<'buy' | 'sell' | 'hold'>('buy');
  const [riskLevel, setRiskLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [price, setPrice] = useState(150);
  const [reason, setReason] = useState('AI calculated high volatility break-out with key supportive volume indexes.');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticker.trim() || !reason.trim() || price <= 0) return;
    try {
      await sdk.addInvestment({
        ticker: ticker.toUpperCase().trim(),
        action,
        riskLevel,
        priceAtRecommendation: price,
        ratingReason: reason.trim()
      });
      setTicker('');
      setReason('AI calculated high volatility break-out with key supportive volume indexes.');
      setPrice(150);
    } catch {
      // Handled silently
    }
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await deleteInvestment(deleteTarget);
      setDeleteTarget(null);
    }
  };

  const getActionBadge = (act: 'buy' | 'sell' | 'hold') => {
    switch (act) {
      case 'buy': return <Badge variant="success">BUY</Badge>;
      case 'sell': return <Badge variant="danger">SELL</Badge>;
      case 'hold': return <Badge variant="warning">HOLD</Badge>;
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high': return 'text-rose-500';
      case 'medium': return 'text-amber-500';
      default: return 'text-emerald-500';
    }
  };

  const totalRecommendations = recs?.length || 0;
  const buyRecommendations = recs?.filter(r => r.action === 'buy').length || 0;
  const highRiskCount = recs?.filter(r => r.riskLevel === 'high').length || 0;

  const mockHoldings = [
    { ticker: 'AAPL', shares: 50, avgPrice: 172.5, currentPrice: 189.2, totalGain: 835.0 },
    { ticker: 'MSFT', shares: 30, avgPrice: 320.0, currentPrice: 415.6, totalGain: 2868.0 },
    { ticker: 'NVDA', shares: 100, avgPrice: 480.0, currentPrice: 875.1, totalGain: 39510.0 },
    { ticker: 'TSLA', shares: 40, avgPrice: 210.0, currentPrice: 178.5, totalGain: -1260.0 }
  ];

  const totalPortfolioValue = mockHoldings.reduce((sum, h) => sum + (h.shares * h.currentPrice), 0);
  const totalPortfolioGain = mockHoldings.reduce((sum, h) => sum + h.totalGain, 0);

  const columns = [
    {
      key: 'ticker',
      header: 'Ticker Symbol',
      render: (row: typeof mockHoldings[0]) => (
        <span className="font-extrabold text-slate-800 dark:text-slate-200">{row.ticker}</span>
      )
    },
    { key: 'shares', header: 'Shares' },
    {
      key: 'avgPrice',
      header: 'Avg Price',
      render: (row: typeof mockHoldings[0]) => `$${row.avgPrice.toFixed(2)}`
    },
    {
      key: 'currentPrice',
      header: 'Current Price',
      render: (row: typeof mockHoldings[0]) => `$${row.currentPrice.toFixed(2)}`
    },
    {
      key: 'totalGain',
      header: 'Total Return',
      align: 'right' as const,
      render: (row: typeof mockHoldings[0]) => (
        <span className={`font-bold flex items-center justify-end gap-1 ${row.totalGain >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
          {row.totalGain >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
          ${row.totalGain.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Portfolio header metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard label="Total Portfolio Value" value={`$${totalPortfolioValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`} icon={<Landmark className="w-5 h-5 text-indigo-500" />} />
        <StatCard label="Total Gain/Loss" value={`+$${totalPortfolioGain.toLocaleString(undefined, { maximumFractionDigits: 2 })}`} icon={<TrendingUp className="w-5 h-5 text-emerald-500" />} />
        <StatCard label="Active Recommendations" value={totalRecommendations} icon={<Sparkles className="w-5 h-5" />} />
        <StatCard label="High Volatility Scans" value={highRiskCount} icon={<ShieldAlert className="w-5 h-5" />} />
      </div>

      <Tabs
        tabs={[
          { id: 'recs', label: 'AI Copilot Signals', count: totalRecommendations },
          { id: 'holdings', label: 'My Portfolio Holdings' }
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {activeTab === 'recs' && (
            <div className="space-y-4">
              <div className="flex gap-3 items-center flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search tickers..." />
                </div>
                <Select
                  value={actionFilter}
                  onChange={setActionFilter}
                  placeholder="All Signals"
                  options={[
                    { value: 'buy', label: 'Buy' },
                    { value: 'sell', label: 'Sell' },
                    { value: 'hold', label: 'Hold' }
                  ]}
                />
              </div>

              {isLoading ? (
                <LoadingState />
              ) : recs && recs.length > 0 ? (
                <div className="space-y-4">
                  {recs.map(rec => (
                    <Card key={rec.id} className="group">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex gap-3 items-center">
                          <h4 className="font-extrabold text-base tracking-wider">{rec.ticker}</h4>
                          {getActionBadge(rec.action as any)}
                          <span className={`text-xs font-semibold ${getRiskColor(rec.riskLevel)}`}>
                            {rec.riskLevel.toUpperCase()} RISK
                          </span>
                        </div>
                        <button
                          onClick={() => setDeleteTarget(rec.id)}
                          className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30 opacity-0 group-hover:opacity-100 transition-opacity"
                          aria-label="Delete signal"
                        >
                          <Trash2 className="w-4 h-4 text-rose-500" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">{rec.ratingReason}</p>
                      <div className="flex justify-between mt-4 text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                        <span>Price at evaluation: ${rec.priceAtRecommendation}</span>
                        <span>Ingested: {new Date(rec.timestamp).toLocaleString()}</span>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No Recommendations Found"
                  description="We couldn't locate any active signals matching that query."
                />
              )}
            </div>
          )}

          {activeTab === 'holdings' && (
            <div className="space-y-4">
              <DataTable
                columns={columns}
                data={mockHoldings}
              />
            </div>
          )}
        </div>

        {/* Sidebar forms / allocation indicators */}
        <div className="space-y-6">
          <Card>
            <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Plus className="w-4 h-4" /> Index Core Signal</h3>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 block mb-1">Ticker Symbol</label>
                <input
                  type="text"
                  placeholder="TSLA"
                  value={ticker}
                  onChange={e => setTicker(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100 uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">Action Direction</label>
                  <Select
                    value={action}
                    onChange={v => setAction(v as any)}
                    options={[
                      { value: 'buy', label: 'Buy' },
                      { value: 'sell', label: 'Sell' },
                      { value: 'hold', label: 'Hold' }
                    ]}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-1">Risk Profile</label>
                  <Select
                    value={riskLevel}
                    onChange={v => setRiskLevel(v as any)}
                    options={[
                      { value: 'low', label: 'Low' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'high', label: 'High' }
                    ]}
                    className="w-full"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 block mb-1">Current Stock Price ($)</label>
                <input
                  type="number"
                  placeholder="175"
                  value={price || ''}
                  onChange={e => setPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 block mb-1">Analyst Reason / Context</label>
                <textarea
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm resize-none text-slate-900 dark:text-slate-100"
                />
              </div>
              <Button type="submit" variant="primary" className="w-full">
                Publish Signal
              </Button>
            </form>
          </Card>

          <ChartWidget title="Portfolio Allocation Index" data={[30, 45, 55, 60, 68]} labels={['Jan', 'Feb', 'Mar', 'Apr', 'May']} />
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Dismiss Signal Recommendation"
        description="This will permanently delete this analysis signal from your advisory timeline."
        confirmLabel="Dismiss Signal"
      />
    </div>
  );
};
