import React, { useState } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select, Dialog, DataTable } from '@monorepo/ui';
import { useEnterpriseSearch, sdk } from '@monorepo/api-sdk';
import { EnterpriseSearchDoc } from '@monorepo/shared-types';
import { Search, Upload, FileText, Mail, MessageSquare, Compass, CheckCircle2, Trash2, Calendar, FileDown } from 'lucide-react';

export const EnterpriseSearchView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const { data, isLoading } = useEnterpriseSearch(searched, activeTab === 'all' ? undefined : activeTab);

  // Ingestion dialog state
  const [isIngestOpen, setIsIngestOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newType, setNewType] = useState<'pdf' | 'slack' | 'email' | 'notion' | 'jira'>('pdf');
  const [isIngesting, setIsIngesting] = useState(false);

  // Deletion state
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    setIsIngesting(true);
    try {
      await sdk.indexDocument(newTitle.trim(), newContent.trim(), newType, 'manual');
      setNewTitle('');
      setNewContent('');
      setIsIngestOpen(false);
      setSearched(''); // Reset search to trigger reload
      setSearched(query);
    } catch {
      // Handled silently
    } finally {
      setIsIngesting(false);
    }
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await sdk.deleteDocument(deleteTarget);
      setDeleteTarget(null);
      setSearched(''); // Refresh search
      setSearched(query);
    }
  };

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'email': return <Mail className="w-4 h-4 text-blue-500" />;
      case 'slack': return <MessageSquare className="w-4 h-4 text-pink-500" />;
      case 'pdf': return <FileText className="w-4 h-4 text-rose-500" />;
      default: return <Compass className="w-4 h-4 text-indigo-500" />;
    }
  };

  // Highlights search query text in snippets
  const renderHighlighted = (text: string, highlight: string) => {
    if (!highlight.trim()) return text;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) =>
          part.toLowerCase() === highlight.toLowerCase()
            ? <mark key={i} className="bg-yellow-100 dark:bg-yellow-900/60 dark:text-yellow-100 px-0.5 rounded">{part}</mark>
            : part
        )}
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Search Header */}
      <Card>
        <h3 className="font-bold text-lg mb-2 flex items-center gap-2"><Search className="w-5 h-5" /> Enterprise Search Across Everything</h3>
        <p className="text-xs text-slate-500 mb-4">
          Query unified documents index spanning Slack channels, mailbox messages, PDF attachments, Notion pages, and Jira tasks.
        </p>
        <div className="flex gap-3">
          <div className="flex-1">
            <SearchBar
              value={query}
              onChange={setQuery}
              onSubmit={() => setSearched(query)}
              placeholder="Search documents, transcripts, agreements..."
            />
          </div>
          <Button variant="primary" onClick={() => setSearched(query)}>
            Search
          </Button>
          <Button variant="secondary" onClick={() => setIsIngestOpen(true)}>
            <Upload className="w-4 h-4" /> Ingest
          </Button>
        </div>
      </Card>

      {/* Tabs by resource type */}
      <Tabs
        tabs={[
          { id: 'all', label: 'All Sources' },
          { id: 'pdf', label: 'PDF Files' },
          { id: 'slack', label: 'Slack Messages' },
          { id: 'email', label: 'Emails' },
          { id: 'notion', label: 'Notion Documents' },
          { id: 'jira', label: 'Jira Tickets' }
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Results Workspace */}
      {isLoading ? (
        <LoadingState />
      ) : data && data.length > 0 ? (
        <div className="space-y-4">
          {data.map(doc => (
            <Card key={doc.docId} className="flex gap-4 items-start group">
              <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl">
                {getSourceIcon(doc.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
                    {renderHighlighted(doc.title, searched)}
                  </h4>
                  <Badge variant="default" size="sm">
                    {doc.type}
                  </Badge>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(doc.lastModified).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans line-clamp-3">
                  {renderHighlighted(doc.content, searched)}
                </p>
              </div>
              <button
                onClick={() => setDeleteTarget(doc.docId)}
                className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/30 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Delete document"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              </button>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title={searched ? "No Documents Matched" : "Execute Search Queries"}
          description={
            searched
              ? "We couldn't find matches across indexed sources. Try refining search keywords."
              : "Type a query above to start searching documents."
          }
          actionLabel="Ingest Sample Document"
          onAction={() => setIsIngestOpen(true)}
        />
      )}

      {/* Ingestion Dialog */}
      <Dialog isOpen={isIngestOpen} onClose={() => setIsIngestOpen(false)} title="Index Custom Document">
        <form onSubmit={handleIngest} className="space-y-4">
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Source Type</label>
            <Select
              value={newType}
              onChange={v => setNewType(v as any)}
              options={[
                { value: 'pdf', label: 'PDF Document Attachment' },
                { value: 'slack', label: 'Slack Conversation Log' },
                { value: 'email', label: 'Email Thread Archive' },
                { value: 'notion', label: 'Notion Wiki Page' },
                { value: 'jira', label: 'Jira Task Ticket' }
              ]}
              className="w-full"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Title / Subject</label>
            <input
              type="text"
              placeholder="Q3 Roadmap Presentation Outline"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Content Text</label>
            <textarea
              placeholder="Detailed text contents of the document..."
              value={newContent}
              onChange={e => setNewContent(e.target.value)}
              rows={5}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm resize-none text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setIsIngestOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isIngesting}>
              {isIngesting ? 'Indexing...' : 'Index Document'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Document from Index"
        description="This will permanently delete this document from your searchable enterprise database."
        confirmLabel="Remove Permanently"
      />
    </div>
  );
};
