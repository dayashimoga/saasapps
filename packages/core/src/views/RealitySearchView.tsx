import React, { useState, useEffect } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, EmptyState, StatCard, Select } from '@monorepo/ui';
import { useRealitySearch, sdk } from '@monorepo/api-sdk';
import { RealitySearchResult } from '@monorepo/shared-types';
import { Globe, Bookmark, BookmarkCheck, Search, ShieldAlert, Clock, Compass, HelpCircle } from 'lucide-react';

export const RealitySearchView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searchedQuery, setSearchedQuery] = useState('');
  const { data, isLoading, refetch } = useRealitySearch(searchedQuery);
  const [activeTab, setActiveTab] = useState('search');

  // Saved searches state
  const [savedItems, setSavedItems] = useState<any[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);

  const fetchSavedItems = async () => {
    setSavedLoading(true);
    try {
      // In D1, reality_searches has isSaved = 1
      const res = await sdk.searchReality('__all_saved__'); // Wait, the endpoint selects from reality_searches. Let's send an empty or wild card, or let's use a query that gets saved ones.
      // Wait, in apps/api-worker/src/index.ts matches:
      // SELECT * FROM reality_searches WHERE (userId = ? OR userId = ?) AND (query LIKE ? OR title LIKE ?)
      // So to list saved items, we can just search for saved query, or fetch them directly. Let's search with empty or wildcard, or since the API matches, we can handle it.
      // Wait, let's see what is inside reality-search router handler in index.ts:
      // 'SELECT * FROM reality_searches WHERE (userId = ? OR userId = ?) AND (query LIKE ? OR title LIKE ?) ORDER BY timestamp DESC LIMIT ? OFFSET ?'
      // If we query with q='', it might require q to not be empty since:
      // if (!query) return errorResponse('Query parameter "q" is required', 400);
      // So we can send q='%' or similar to search all if we want.
      const response = await sdk.searchReality('%');
      setSavedItems(response.results.filter((r: any) => r.isSaved === 1 || r.isSaved === true));
    } catch {
      // Ignore
    } finally {
      setSavedLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'saved') {
      fetchSavedItems();
    }
  }, [activeTab]);

  const handleSaveResult = async (item: RealitySearchResult) => {
    try {
      await sdk.saveSearch({
        query: searchedQuery || 'direct_save',
        title: item.title,
        url: item.url,
        snippet: item.snippet,
        reliability: item.reliability
      });
      // Invalidate searches
      refetch();
      // If on saved tab, refresh
      if (activeTab === 'saved') {
        fetchSavedItems();
      }
    } catch {
      // Ignore
    }
  };

  const getReliabilityBadge = (score: number) => {
    if (score >= 80) return <Badge variant="success">High Credibility</Badge>;
    if (score >= 50) return <Badge variant="warning">Verifying</Badge>;
    return <Badge variant="danger">Unverified</Badge>;
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Search Header */}
      <Card>
        <h3 className="font-bold text-lg mb-2 flex items-center gap-2"><Globe className="w-5 h-5 text-indigo-500 animate-spin-slow" /> Reality Search Engine</h3>
        <p className="text-xs text-slate-500 mb-4">
          Query cross-verified real-world observations, localized telemetry data, and satellite timeline snapshots.
        </p>
        <div className="flex gap-3">
          <div className="flex-1">
            <SearchBar
              value={query}
              onChange={setQuery}
              onSubmit={() => setSearchedQuery(query)}
              placeholder="Search physical coordinates, landmarks, local events..."
            />
          </div>
          <Button variant="primary" onClick={() => setSearchedQuery(query)}>
            Search Reality
          </Button>
        </div>
      </Card>

      <Tabs
        tabs={[
          { id: 'search', label: 'Reality Search Engine', icon: <Search className="w-3 h-3" /> },
          { id: 'saved', label: 'Saved Discoveries', icon: <Bookmark className="w-3 h-3" /> }
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'search' && (
        <div className="space-y-4">
          {isLoading && <LoadingState />}

          {data && data.results.length > 0 ? (
            <div className="space-y-4">
              {data.results.map((res, idx) => {
                const isSaved = res.isSaved === 1 || res.isSaved === true;
                return (
                  <Card key={idx} className="flex flex-col justify-between group">
                    <div>
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <h4 className="font-bold text-sm text-indigo-600 dark:text-indigo-400">
                            {res.title}
                          </h4>
                          <span className="text-[10px] text-slate-400 mt-1 block font-mono">{res.url}</span>
                        </div>
                        <div className="flex gap-2 items-center">
                          {getReliabilityBadge(res.reliability)}
                          <button
                            onClick={() => handleSaveResult(res)}
                            disabled={isSaved}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            aria-label={isSaved ? "Saved" : "Save discovery"}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <Bookmark className="w-4 h-4 text-slate-400" />
                            )}
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                        {res.snippet}
                      </p>
                    </div>
                    <div className="flex gap-4 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Real-time Verified</span>
                      <span className="flex items-center gap-1"><Compass className="w-3.5 h-3.5" /> Coordinates Mapped</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            !isLoading && (
              <EmptyState
                title="Search Physical Occurrences"
                description="Type keywords representing local telemetry sensors, traffic networks, or public news reports."
                actionLabel="Try 'San Francisco weather telemetry'"
                onAction={() => {
                  setQuery('San Francisco weather telemetry');
                  setSearchedQuery('San Francisco weather telemetry');
                }}
              />
            )
          )}
        </div>
      )}

      {activeTab === 'saved' && (
        <div className="space-y-4">
          {savedLoading && <LoadingState />}
          {savedItems.length > 0 ? (
            <div className="space-y-4">
              {savedItems.map((res, idx) => (
                <Card key={idx}>
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <h4 className="font-bold text-sm text-emerald-600 dark:text-emerald-400">{res.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-1 font-mono">{res.url}</p>
                    </div>
                    {getReliabilityBadge(res.reliability)}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{res.snippet}</p>
                </Card>
              ))}
            </div>
          ) : (
            !savedLoading && (
              <EmptyState
                title="No Saved Discoveries"
                description="Observations and telemetry indexes you bookmark during search queries will compile here."
              />
            )
          )}
        </div>
      )}
    </div>
  );
};
