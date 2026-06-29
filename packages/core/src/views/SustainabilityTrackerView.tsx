import React, { useState } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select, ProgressBar } from '@monorepo/ui';
import { useSustainabilityTracker, useFootprintAnalytics } from '@monorepo/api-sdk';
import { Leaf, Flame, Heart, Award, Trash2, Calendar, Zap, AlertTriangle, Compass } from 'lucide-react';

export const SustainabilityTrackerView: React.FC<{
  onNotify: (title: string, body: string, type: 'info' | 'warning' | 'success') => void;
}> = ({ onNotify }) => {
  const [typeFilter, setTypeFilter] = useState('');
  const { data: footprint, isLoading, logActivity, deleteFootprint } = useSustainabilityTracker({ type: typeFilter });
  const { data: analytics, refetch: refetchAnalytics } = useFootprintAnalytics();

  const [type, setType] = useState<'transport' | 'energy' | 'waste' | 'food' | 'water'>('transport');
  const [output, setOutput] = useState(10);
  const [offset, setOffset] = useState(5);
  const [activeTab, setActiveTab] = useState('ledger');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const handleLog = async () => {
    await logActivity({ type, carbon: output, offset });
    refetchAnalytics();
    onNotify('Footprint Updated', 'Eco action recorded into carbon ledger successfully.', 'success');
    setOutput(10);
    setOffset(5);
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await deleteFootprint(deleteTarget);
      setDeleteTarget(null);
      refetchAnalytics();
      onNotify('Action Removed', 'Footprint record deleted.', 'success');
    }
  };

  // Cumulative calculations fallback
  const list = footprint || [];
  const totalOutput = analytics?.totalCarbonKg ?? list.reduce((acc, curr) => acc + curr.carbonOutputKg, 0);
  const totalOffset = analytics?.totalOffsetKg ?? list.reduce((acc, curr) => acc + curr.carbonOffsetKg, 0);
  const totalPoints = analytics?.totalPoints ?? list.reduce((acc, curr) => acc + curr.pointsEarned, 0);
  const netCarbon = totalOutput - totalOffset;

  const carbonLimit = 150; // Daily threshold limit in kg CO2
  const percentage = Math.min(Math.round((totalOutput / carbonLimit) * 100), 100);

  const getBadgeTier = (points: number) => {
    if (points >= 500) return { label: 'Climate Champion', color: 'bg-indigo-500/10 text-indigo-500' };
    if (points >= 200) return { label: 'Eco Guardian', color: 'bg-emerald-500/10 text-emerald-500' };
    return { label: 'Earth Advocate', color: 'bg-slate-200 dark:bg-slate-800 text-slate-500' };
  };

  const badgeTier = getBadgeTier(totalPoints);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        {/* Carbon Budget progress bar card */}
        <Card className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">Daily Carbon Footprint Budget</h3>
              <p className="text-xs text-slate-500 mt-0.5">Maintain output below {carbonLimit} kg CO2 today.</p>
            </div>
            <span className="text-xs font-black text-slate-900 dark:text-slate-100">{totalOutput.toFixed(1)} / {carbonLimit} kg</span>
          </div>

          <ProgressBar value={totalOutput} max={carbonLimit} showPercent={true} />

          <div className="grid grid-cols-3 gap-4 text-center border-t border-slate-200 dark:border-slate-800 pt-4 mt-4">
            <div>
              <span className="block text-[10px] uppercase font-bold text-slate-400">Total Output</span>
              <span className="text-sm font-black text-rose-500 mt-1 block flex items-center justify-center gap-1"><Flame className="w-3.5 h-3.5" />{totalOutput.toFixed(1)} kg</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase font-bold text-slate-400">Total Offset</span>
              <span className="text-sm font-black text-emerald-500 mt-1 block flex items-center justify-center gap-1"><Leaf className="w-3.5 h-3.5" />{totalOffset.toFixed(1)} kg</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase font-bold text-slate-400">Net Carbon</span>
              <span className={`text-sm font-black mt-1 block ${netCarbon <= 0 ? 'text-emerald-500' : 'text-slate-600 dark:text-slate-300'}`}>
                {netCarbon.toFixed(1)} kg
              </span>
            </div>
          </div>
        </Card>

        {/* Action Ledger Workspace */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Action Ledger</h3>
            <Select
              value={typeFilter}
              onChange={setTypeFilter}
              placeholder="All Categories"
              options={[
                { value: 'transport', label: 'Transport' },
                { value: 'energy', label: 'Energy' },
                { value: 'waste', label: 'Waste' },
                { value: 'food', label: 'Food' },
                { value: 'water', label: 'Water' }
              ]}
              className="text-xs"
            />
          </div>

          {isLoading ? (
            <LoadingState />
          ) : list.length > 0 ? (
            <div className="space-y-3">
              {list.map(fp => (
                <Card key={fp.id} className="flex justify-between items-center group">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge variant={fp.activityType === 'energy' ? 'info' : fp.activityType === 'waste' ? 'warning' : 'success'}>
                        {fp.activityType}
                      </Badge>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(fp.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">Offset: {fp.carbonOffsetKg} kg CO2 vs Output: {fp.carbonOutputKg} kg</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-black text-emerald-500">+{fp.pointsEarned} EcoPoints</span>
                    <button
                      onClick={() => setDeleteTarget(fp.id)}
                      className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Delete action log"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState title="Clean Ledger" description="No carbon footprint transactions logged today." />
          )}
        </div>
      </div>

      <div className="space-y-6">
        {/* Log Action Side Panel */}
        <Card className="h-fit">
          <h3 className="font-bold text-sm mb-4">Log Green Action</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Category</label>
              <Select
                value={type}
                onChange={v => setType(v as any)}
                options={[
                  { value: 'transport', label: 'Transport' },
                  { value: 'energy', label: 'Energy' },
                  { value: 'waste', label: 'Waste / Recycling' },
                  { value: 'food', label: 'Food Choices' },
                  { value: 'water', label: 'Water Conservation' }
                ]}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Carbon Output (kg CO2)</label>
              <input
                type="number"
                placeholder="Output (kg CO2)"
                value={output || ''}
                onChange={e => setOutput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Carbon Offset (kg CO2 equivalent)</label>
              <input
                type="number"
                placeholder="Offset (kg CO2)"
                value={offset || ''}
                onChange={e => setOffset(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <Button variant="primary" className="w-full" onClick={handleLog}>Log EcoAction</Button>
          </div>
        </Card>

        {/* Eco points achievements */}
        <Card className="text-center space-y-3">
          <h3 className="font-bold text-sm mb-2 flex items-center justify-center gap-1.5"><Award className="w-4 h-4 text-amber-500 animate-bounce" /> Eco Achievements</h3>
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center font-black text-xl shadow-lg border border-emerald-500/10">
            {totalPoints}
          </div>
          <div>
            <span className="block text-xs font-bold text-slate-600 dark:text-slate-300">Level XP: {totalPoints} XP</span>
            <span className={`inline-block mt-2 text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${badgeTier.color}`}>
              {badgeTier.label}
            </span>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Ledger Record"
        description="Are you sure you want to delete this green action entry? This will subtract earned EcoPoints from your balance."
        confirmLabel="Confirm Delete"
      />
    </div>
  );
};
