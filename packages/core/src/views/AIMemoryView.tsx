import React, { useState } from 'react';
import { Card, Button, ChartWidget, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select } from '@monorepo/ui';
import { useAIMemories } from '@monorepo/api-sdk';
import { Download, Upload, Star, StarOff, Trash2, Filter, Brain, Clock, Tag } from 'lucide-react';

export const AIMemoryView: React.FC<{
  onNotify: (title: string, body: string, type: 'info' | 'warning' | 'success') => void;
}> = ({ onNotify }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const { data: memories, isLoading, addMemory, updateMemory, deleteMemory } = useAIMemories({ q: searchQuery, tag: tagFilter, category: categoryFilter });

  const [text, setText] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [category, setCategory] = useState('general');
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    const parsedTags = tagInput.split(',').map(t => t.trim().toLowerCase()).filter(t => t.length > 0);
    const finalTags = parsedTags.length > 0 ? parsedTags : ['general', 'trace'];
    await addMemory({ text, tags: finalTags, category });
    setText('');
    setTagInput('');
    setSubmitting(false);
    onNotify('Memory Registered', 'Added a new secure trace to your AI Memory Layer.', 'success');
  };

  const handleExportJSON = () => {
    if (!memories || memories.length === 0) {
      onNotify('No Data', 'There are no memory traces to export.', 'warning');
      return;
    }
    const dataStr = JSON.stringify(memories, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', `ai_memories_backup_${new Date().toISOString().slice(0, 10)}.json`);
    linkElement.click();
    onNotify('Export Complete', 'Downloaded secure JSON memory trace backup file.', 'success');
  };

  const handleImportJSON = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const imported = JSON.parse(ev.target?.result as string);
          const items = Array.isArray(imported) ? imported : imported.data || [];
          let count = 0;
          for (const item of items) {
            if (item.text) {
              await addMemory({ text: item.text, tags: item.tags || [], category: item.category || 'general' });
              count++;
            }
          }
          onNotify('Import Complete', `Successfully imported ${count} memory traces.`, 'success');
        } catch {
          onNotify('Import Failed', 'Invalid JSON file format.', 'warning');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleToggleFavorite = async (id: string, isFavorite: boolean) => {
    await updateMemory({ id, data: { isFavorite: !isFavorite } });
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await deleteMemory(deleteTarget);
      setDeleteTarget(null);
      onNotify('Deleted', 'Memory trace permanently removed.', 'success');
    }
  };

  const filteredMemories = memories?.filter(mem => {
    if (activeTab === 'favorites') return mem.isFavorite;
    if (activeTab === 'today') {
      const memDate = new Date(mem.timestamp);
      const today = new Date();
      return Math.abs(today.getTime() - memDate.getTime()) <= 86400000;
    }
    if (activeTab === 'week') {
      const memDate = new Date(mem.timestamp);
      const today = new Date();
      return Math.abs(today.getTime() - memDate.getTime()) <= 604800000;
    }
    return true;
  });

  const totalMemories = memories?.length || 0;
  const favoriteCount = memories?.filter(m => m.isFavorite).length || 0;
  const uniqueTags = [...new Set(memories?.flatMap(m => m.tags) || [])];

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Memories" value={totalMemories} icon={<Brain className="w-5 h-5" />} />
        <StatCard label="Favorites" value={favoriteCount} icon={<Star className="w-5 h-5" />} />
        <StatCard label="Unique Tags" value={uniqueTags.length} icon={<Tag className="w-5 h-5" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Create Memory Form */}
          <Card>
            <h3 className="font-bold text-lg mb-4">Record New AI Memory</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <textarea
                placeholder="What would you like the AI layer to remember?"
                value={text}
                onChange={e => setText(e.target.value)}
                rows={3}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-900 dark:text-slate-100 resize-none"
              />
              <div className="flex gap-3 items-center flex-wrap">
                <input
                  type="text"
                  placeholder="Tags (comma-separated)"
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  className="flex-1 min-w-[150px] px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-xs focus:outline-none text-slate-900 dark:text-slate-100"
                />
                <Select
                  value={category}
                  onChange={setCategory}
                  options={[
                    { value: 'general', label: 'General' },
                    { value: 'work', label: 'Work' },
                    { value: 'personal', label: 'Personal' },
                    { value: 'research', label: 'Research' },
                    { value: 'journal', label: 'Journal' },
                  ]}
                  className="text-xs"
                />
                <Button type="submit" disabled={submitting} className="px-5 py-2 text-xs">
                  {submitting ? 'Storing...' : 'Store Trace'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Filters & Search */}
          <div className="flex gap-3 items-center flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search memories..." />
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="px-3 py-2 text-xs" onClick={handleExportJSON}>
                <Download className="w-3.5 h-3.5" /> Export
              </Button>
              <Button variant="secondary" className="px-3 py-2 text-xs" onClick={handleImportJSON}>
                <Upload className="w-3.5 h-3.5" /> Import
              </Button>
            </div>
          </div>

          {/* Timeline Tabs */}
          <Tabs
            tabs={[
              { id: 'all', label: 'All Time', count: totalMemories },
              { id: 'today', label: 'Today' },
              { id: 'week', label: 'This Week' },
              { id: 'favorites', label: 'Favorites', count: favoriteCount },
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />

          {/* Memory List */}
          {isLoading ? (
            <LoadingState />
          ) : filteredMemories && filteredMemories.length > 0 ? (
            <div className="space-y-4">
              {filteredMemories.map(mem => (
                <Card key={mem.id} className="flex items-start justify-between group">
                  <div className="flex-1 mr-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant={mem.category === 'work' ? 'info' : mem.category === 'journal' ? 'warning' : 'default'}>
                        {mem.category}
                      </Badge>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(mem.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{mem.text}</p>
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {mem.tags.map(t => (
                        <span key={t} className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="text-xs font-bold text-emerald-500">{(mem.score * 100).toFixed(0)}%</span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleToggleFavorite(mem.id, mem.isFavorite)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        aria-label={mem.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        {mem.isFavorite ? <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> : <StarOff className="w-3.5 h-3.5 text-slate-400" />}
                      </button>
                      <button
                        onClick={() => setDeleteTarget(mem.id)}
                        className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors"
                        aria-label="Delete memory"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState title="No Memories Found" description="Start recording AI memory traces to build your second brain." actionLabel="Create First Memory" onAction={() => document.querySelector('textarea')?.focus()} />
          )}
        </div>

        <div className="space-y-6">
          <ChartWidget title="Memory Activity" data={[3, 5, 8, 12, 7, 9, 15]} labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} />
          {uniqueTags.length > 0 && (
            <Card>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Quick Tag Filters</h4>
              <div className="flex flex-wrap gap-2">
                {uniqueTags.slice(0, 15).map(tag => (
                  <button
                    key={tag}
                    onClick={() => setTagFilter(tagFilter === tag ? '' : tag)}
                    className={`text-[10px] font-bold px-2 py-1 rounded-full transition-colors ${
                      tagFilter === tag
                        ? 'bg-indigo-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-indigo-100 dark:hover:bg-indigo-900/30'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Memory Trace"
        description="This action cannot be undone. The memory trace will be permanently removed from your AI layer."
        confirmLabel="Delete Permanently"
      />
    </div>
  );
};
