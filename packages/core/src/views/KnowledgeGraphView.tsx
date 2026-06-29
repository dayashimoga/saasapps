import React, { useState } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select, Dialog } from '@monorepo/ui';
import { useKnowledgeGraph } from '@monorepo/api-sdk';
import { Network, Database, UserCheck, ShieldAlert, Plus, Trash2, Link2, Download, Star } from 'lucide-react';

export const KnowledgeGraphView: React.FC = () => {
  const { data: graph, isLoading, addNode, addEdge, deleteNode } = useKnowledgeGraph();
  
  // Forms state
  const [nodeLabel, setNodeLabel] = useState('');
  const [nodeType, setNodeType] = useState('Project');
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [relType, setRelType] = useState('DEP_ON');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Interactive selection state
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const handleAddNode = async () => {
    if (!nodeLabel.trim()) return;
    await addNode({ label: nodeLabel.trim(), type: nodeType, properties: { created: new Date().toISOString() } });
    setNodeLabel('');
  };

  const handleAddEdge = async () => {
    if (!sourceId || !targetId || !relType) return;
    await addEdge({ source: sourceId, target: targetId, relationship: relType });
    setSourceId('');
    setTargetId('');
  };

  const handleDeleteNode = async () => {
    if (deleteTarget) {
      await deleteNode(deleteTarget);
      setDeleteTarget(null);
      setSelectedNodeId(null);
    }
  };

  const handleExportJSON = () => {
    if (!graph) return;
    const dataStr = JSON.stringify(graph, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', `knowledge_graph_${new Date().toISOString().slice(0, 10)}.json`);
    linkElement.click();
  };

  // Compute layout coordinates for SVG visualization
  const allNodes = graph?.nodes || [];
  const edges = graph?.edges || [];
  
  // Filter nodes by search query
  const filteredNodes = searchQuery.trim() 
    ? allNodes.filter(n => n.label.toLowerCase().includes(searchQuery.toLowerCase()) || n.type.toLowerCase().includes(searchQuery.toLowerCase()))
    : allNodes;

  const width = 500;
  const height = 300;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.35;

  const nodePositions = new Map<string, { x: number; y: number }>();
  filteredNodes.forEach((n, idx) => {
    const angle = filteredNodes.length > 1 ? (idx / filteredNodes.length) * 2 * Math.PI : 0;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    nodePositions.set(n.label, { x, y });
  });

  const selectedNode = allNodes.find(n => n.id === selectedNodeId || n.label === selectedNodeId);
  const connectedEdges = selectedNode 
    ? edges.filter(e => e.source === selectedNode.label || e.target === selectedNode.label)
    : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <Card className="relative overflow-hidden">
          <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
            <div>
              <h3 className="font-bold text-base">Enterprise Relationship Graph</h3>
              <p className="text-xs text-slate-400">Click nodes to inspect attributes and connections.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="px-2 py-1 text-xs" onClick={handleExportJSON}>
                <Download className="w-3.5 h-3.5" /> Export
              </Button>
              {selectedNodeId && (
                <Button variant="secondary" className="px-2 py-1 text-xs" onClick={() => setSelectedNodeId(null)}>
                  Clear Highlight
                </Button>
              )}
            </div>
          </div>

          <div className="mb-4">
            <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Filter nodes in graph view..." />
          </div>

          {isLoading ? (
            <LoadingState />
          ) : filteredNodes.length > 0 ? (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/40 p-2 flex justify-center">
              <svg width={width} height={height} className="overflow-visible select-none">
                {/* Arrow definition */}
                <defs>
                  <marker id="arrow" viewBox="0 0 10 10" refX="20" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#818cf8" />
                  </marker>
                </defs>

                {/* Draw Edges */}
                {edges.map((edge) => {
                  const p1 = nodePositions.get(edge.source);
                  const p2 = nodePositions.get(edge.target);
                  if (!p1 || !p2) return null;

                  const isHighlighted = selectedNode && (edge.source === selectedNode.label || edge.target === selectedNode.label);
                  const strokeColor = isHighlighted ? '#6366f1' : '#cbd5e1';
                  const strokeWidth = isHighlighted ? 3 : 1.5;

                  return (
                    <g key={edge.id}>
                      <line 
                        x1={p1.x} 
                        y1={p1.y} 
                        x2={p2.x} 
                        y2={p2.y} 
                        stroke={strokeColor} 
                        strokeWidth={strokeWidth} 
                        markerEnd="url(#arrow)"
                      />
                      <text 
                        x={(p1.x + p2.x) / 2} 
                        y={(p1.y + p2.y) / 2 - 4} 
                        fontSize="9" 
                        fill="#6366f1" 
                        className="font-bold text-center" 
                        textAnchor="middle"
                      >
                        {edge.relationship}
                      </text>
                    </g>
                  );
                })}

                {/* Draw Nodes */}
                {filteredNodes.map((node) => {
                  const pos = nodePositions.get(node.label);
                  if (!pos) return null;

                  const isSelected = selectedNode && (node.id === selectedNode.id || node.label === selectedNode.label);
                  const circleColor = isSelected ? '#4f46e5' : '#818cf8';
                  const strokeColor = isSelected ? '#a5b4fc' : '#ffffff';

                  return (
                    <g 
                      key={node.id} 
                      transform={`translate(${pos.x}, ${pos.y})`} 
                      className="cursor-pointer"
                      onClick={() => setSelectedNodeId(node.id)}
                    >
                      <circle 
                        r="14" 
                        fill={circleColor} 
                        stroke={strokeColor} 
                        strokeWidth="2.5" 
                        className="transition-all duration-150 hover:r-16"
                      />
                      <text 
                        y="26" 
                        fontSize="10" 
                        fontWeight="bold" 
                        fill="currentColor" 
                        textAnchor="middle" 
                        className="text-slate-700 dark:text-slate-300"
                      >
                        {node.label}
                      </text>
                      <text 
                        y="-20" 
                        fontSize="8" 
                        fontWeight="black" 
                        fill="#ec4899" 
                        textAnchor="middle" 
                        className="uppercase"
                      >
                        {node.type}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <EmptyState title="No nodes mapped" description="Ingest entities in search filters or setup mock node allocations." />
          )}
        </Card>

        {/* Selected Entity Details */}
        {selectedNode && (
          <Card className="border-l-4 border-indigo-500 bg-indigo-50/10">
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-bold text-sm text-indigo-600 dark:text-indigo-400">Selected Entity Details</h4>
              <button 
                onClick={() => setDeleteTarget(selectedNode.id)}
                className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/30 text-rose-500"
                aria-label="Decommission node"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-xs space-y-2 text-slate-600 dark:text-slate-400">
              <div><span className="font-bold text-slate-800 dark:text-slate-200">Label:</span> {selectedNode.label}</div>
              <div><span className="font-bold text-slate-800 dark:text-slate-200">Type:</span> <span className="uppercase text-fuchsia-500 font-bold">{selectedNode.type}</span></div>
              {selectedNode.properties && (
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Metadata:</span>
                  <pre className="mt-1 p-2 rounded bg-slate-100 dark:bg-slate-900 font-mono text-[10px] break-all whitespace-pre-wrap">
                    {JSON.stringify(selectedNode.properties, null, 2)}
                  </pre>
                </div>
              )}
              {connectedEdges.length > 0 && (
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Direct Connections:</span>
                  <div className="mt-1 space-y-1">
                    {connectedEdges.map(e => (
                      <div key={e.id} className="p-1.5 rounded bg-slate-100/50 dark:bg-slate-900/40 text-[10px]">
                        <span className="font-semibold">{e.source}</span>
                        <span className="mx-1.5 text-indigo-500 font-bold">({e.relationship})</span>
                        <span className="font-semibold">{e.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-6">
        {/* Create Entity Node */}
        <Card>
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Network className="w-4 h-4 text-indigo-500 animate-pulse" /> Add Entity Node</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Entity Name / Label</label>
              <input 
                type="text" 
                placeholder="e.g. Project Apollo" 
                value={nodeLabel} 
                onChange={e => setNodeLabel(e.target.value)} 
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" 
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Entity Type</label>
              <select 
                value={nodeType} 
                onChange={e => setNodeType(e.target.value)} 
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="Project">Project</option>
                <option value="Document">Document</option>
                <option value="User">User</option>
                <option value="Database">Database</option>
              </select>
            </div>
            <Button variant="primary" className="w-full" onClick={handleAddNode}>Create Node</Button>
          </div>
        </Card>

        {/* Link Entities Edge */}
        <Card>
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Link2 className="w-4 h-4 text-indigo-500" /> Link Entities (Edge)</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Source Entity</label>
              <select 
                value={sourceId} 
                onChange={e => setSourceId(e.target.value)} 
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">Select source...</option>
                {allNodes.map(n => (
                  <option key={n.id} value={n.label}>{n.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Target Entity</label>
              <select 
                value={targetId} 
                onChange={e => setTargetId(e.target.value)} 
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">Select target...</option>
                {allNodes.map(n => (
                  <option key={n.id} value={n.label}>{n.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Relationship Type</label>
              <select 
                value={relType} 
                onChange={e => setRelType(e.target.value)} 
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="DEP_ON">Depends On (DEP_ON)</option>
                <option value="OWNER_OF">Owner Of (OWNER_OF)</option>
                <option value="MEMBERS_OF">Member Of (MEMBERS_OF)</option>
                <option value="REPORTS_TO">Reports To (REPORTS_TO)</option>
              </select>
            </div>
            <Button variant="primary" className="w-full" onClick={handleAddEdge} disabled={!sourceId || !targetId}>
              Link Entities
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteNode}
        title="Decommission Node"
        description="Are you sure you want to delete this entity node? All incoming and outgoing connection links related to this entity will be deleted automatically."
        confirmLabel="Confirm Delete"
      />
    </div>
  );
};
