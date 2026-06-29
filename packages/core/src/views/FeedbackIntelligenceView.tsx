import React, { useState } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select, ChartWidget } from '@monorepo/ui';
import { useFeedbacks, useFeedbackAnalytics } from '@monorepo/api-sdk';
import { MessageCircle, TrendingUp, Star, Download, Trash2, BarChart3, Users, ThumbsUp, ThumbsDown, Minus, Filter } from 'lucide-react';

export const FeedbackIntelligenceView: React.FC<{
  onNotify: (title: string, body: string, type: 'info' | 'warning' | 'success') => void;
}> = ({ onNotify }) => {
  const [sentimentFilter, setSentimentFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [minRating, setMinRating] = useState<number | undefined>();
  const { data: feedback, isLoading, addFeedback, deleteFeedback } = useFeedbacks({ sentiment: sentimentFilter, category: categoryFilter, minRating });
  const { data: analytics, isLoading: analyticsLoading } = useFeedbackAnalytics();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [email, setEmail] = useState('');
  const [text, setText] = useState('');
  const [rating, setRating] = useState(5);
  const [sentiment, setSentiment] = useState<'positive' | 'neutral' | 'negative'>('positive');
  const [category, setCategory] = useState('general');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email || !text || !rating) {
      onNotify('Validation', 'Email, feedback text, and rating are required.', 'warning');
      return;
    }
    await addFeedback({ email, text, rating, sentiment, category });
    setEmail(''); setText(''); setRating(5);
    onNotify('Feedback Captured', 'Customer feedback has been analyzed and stored.', 'success');
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await deleteFeedback(deleteTarget);
      setDeleteTarget(null);
      onNotify('Deleted', 'Feedback entry removed.', 'success');
    }
  };

  const handleExportCSV = () => {
    if (!feedback || feedback.length === 0) {
      onNotify('No Data', 'No feedback entries to export.', 'warning');
      return;
    }
    const headers = ['Email', 'Feedback', 'Rating', 'Sentiment', 'Category', 'Timestamp'];
    const rows = feedback.map(f => [f.customerEmail, f.feedbackText.replace(/,/g, ';'), f.rating, f.sentiment, f.category, f.timestamp]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `feedback_export_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Export Complete', 'Feedback data exported as CSV.', 'success');
  };

  const totalFeedback = feedback?.length || 0;
  const positiveCount = feedback?.filter(f => f.sentiment === 'positive').length || 0;
  const negativeCount = feedback?.filter(f => f.sentiment === 'negative').length || 0;
  const avgRating = feedback && feedback.length > 0 ? (feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(1) : '0.0';

  const sentimentIcon = (s: string) => {
    if (s === 'positive') return <ThumbsUp className="w-3.5 h-3.5 text-emerald-500" />;
    if (s === 'negative') return <ThumbsDown className="w-3.5 h-3.5 text-rose-500" />;
    return <Minus className="w-3.5 h-3.5 text-slate-400" />;
  };

  const sentimentBadge = (s: string) => {
    if (s === 'positive') return 'success' as const;
    if (s === 'negative') return 'danger' as const;
    return 'default' as const;
  };

  return (
    <div className="space-y-6">
      <Tabs
        tabs={[
          { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-3 h-3" /> },
          { id: 'feedback', label: 'All Feedback', count: totalFeedback },
          { id: 'submit', label: 'Capture Feedback', icon: <MessageCircle className="w-3 h-3" /> },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <StatCard label="Total Feedback" value={analytics?.totalFeedback || totalFeedback} icon={<MessageCircle className="w-5 h-5" />} />
            <StatCard label="Avg Rating" value={analytics?.averageRating?.toFixed(1) || avgRating} icon={<Star className="w-5 h-5" />} />
            <StatCard label="NPS Score" value={analytics?.nps || 0} icon={<TrendingUp className="w-5 h-5" />} trend={{ value: (analytics?.nps || 0) >= 0 ? 5 : -5, label: 'vs last period' }} />
            <StatCard label="Response Rate" value={`${positiveCount}/${totalFeedback}`} icon={<Users className="w-5 h-5" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <h4 className="text-xs font-bold text-slate-400 uppercase mb-4">Sentiment Distribution</h4>
              <div className="space-y-3">
                {(['positive', 'neutral', 'negative'] as const).map(s => {
                  const count = feedback?.filter(f => f.sentiment === s).length || 0;
                  const pct = totalFeedback > 0 ? Math.round((count / totalFeedback) * 100) : 0;
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <span className="text-xs font-bold capitalize w-20">{s}</span>
                      <div className="flex-1 h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${s === 'positive' ? 'bg-emerald-500' : s === 'negative' ? 'bg-rose-500' : 'bg-slate-400'}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-bold text-slate-400 w-12 text-right">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card>
              <h4 className="text-xs font-bold text-slate-400 uppercase mb-4">Rating Breakdown</h4>
              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map(r => {
                  const count = feedback?.filter(f => f.rating === r).length || 0;
                  const pct = totalFeedback > 0 ? Math.round((count / totalFeedback) * 100) : 0;
                  return (
                    <div key={r} className="flex items-center gap-3">
                      <span className="text-xs font-bold w-8">{r} ★</span>
                      <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-slate-400 w-12 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'feedback' && (
        <div className="space-y-4">
          <div className="flex gap-3 items-center flex-wrap">
            <Select value={sentimentFilter} onChange={setSentimentFilter} placeholder="All Sentiments" options={[
              { value: 'positive', label: 'Positive' },
              { value: 'neutral', label: 'Neutral' },
              { value: 'negative', label: 'Negative' },
            ]} />
            <Select value={categoryFilter} onChange={setCategoryFilter} placeholder="All Categories" options={[
              { value: 'general', label: 'General' },
              { value: 'product', label: 'Product' },
              { value: 'support', label: 'Support' },
              { value: 'pricing', label: 'Pricing' },
              { value: 'ux', label: 'UX/Design' },
            ]} />
            <Button variant="secondary" className="text-xs px-3 py-2" onClick={handleExportCSV}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
          </div>

          {isLoading ? (
            <LoadingState />
          ) : feedback && feedback.length > 0 ? (
            <div className="space-y-3">
              {feedback.map(fb => (
                <Card key={fb.id} className="flex items-start justify-between group">
                  <div className="flex-1 mr-4">
                    <div className="flex items-center gap-2 mb-2">
                      {sentimentIcon(fb.sentiment)}
                      <Badge variant={sentimentBadge(fb.sentiment)}>{fb.sentiment}</Badge>
                      <Badge variant="default">{fb.category}</Badge>
                      <span className="text-[10px] text-slate-400 ml-auto">{new Date(fb.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-200">{fb.feedbackText}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-slate-400">{fb.customerEmail}</span>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map(s => (
                          <Star key={s} className={`w-3 h-3 ${s <= fb.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setDeleteTarget(fb.id)} className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/30 opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Delete feedback">
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  </button>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState title="No Feedback" description="Capture customer feedback to unlock sentiment analytics and NPS scoring." />
          )}
        </div>
      )}

      {activeTab === 'submit' && (
        <div className="max-w-lg mx-auto">
          <Card>
            <h3 className="font-bold text-base mb-4 flex items-center gap-2"><MessageCircle className="w-4 h-4" /> Capture Feedback</h3>
            <div className="space-y-4">
              <input type="email" placeholder="Customer Email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" />
              <textarea placeholder="Feedback content..." value={text} onChange={e => setText(e.target.value)} rows={4} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm resize-none text-slate-900 dark:text-slate-100" />
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-xs font-bold text-slate-400 mb-1 block">Rating</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(s => (
                      <button key={s} onClick={() => setRating(s)} className="p-1" aria-label={`Rate ${s} stars`}>
                        <Star className={`w-5 h-5 transition-colors ${s <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <Select value={sentiment} onChange={v => setSentiment(v as any)} options={[
                  { value: 'positive', label: 'Positive' },
                  { value: 'neutral', label: 'Neutral' },
                  { value: 'negative', label: 'Negative' },
                ]} />
                <Select value={category} onChange={setCategory} options={[
                  { value: 'general', label: 'General' },
                  { value: 'product', label: 'Product' },
                  { value: 'support', label: 'Support' },
                  { value: 'pricing', label: 'Pricing' },
                  { value: 'ux', label: 'UX/Design' },
                ]} />
              </div>
              <Button variant="primary" className="w-full" onClick={handleSubmit}>Submit Feedback</Button>
            </div>
          </Card>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Feedback"
        description="This will permanently remove this feedback entry from the intelligence platform."
        confirmLabel="Delete"
      />
    </div>
  );
};
