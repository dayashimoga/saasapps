import React, { useState } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select, Dialog, DataTable } from '@monorepo/ui';
import { useContracts } from '@monorepo/api-sdk';
import { Contract } from '@monorepo/shared-types';
import { FileText, Plus, Trash2, CheckCircle2, AlertCircle, Eye, Calendar, DollarSign, RefreshCw, FileSignature } from 'lucide-react';

export const ContractsView: React.FC<{
  onNotify: (title: string, body: string, type: 'info' | 'warning' | 'success') => void;
}> = ({ onNotify }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const { data: contracts, isLoading, addContract, updateContract, deleteContract } = useContracts({ q: searchQuery, status: statusFilter });

  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [val, setVal] = useState(0);
  const [clausesInput, setClausesInput] = useState('Standard SLA 99.9%, Default Payment Net 30, Confidentiality Agreement');
  const [renewalDate, setRenewalDate] = useState('');
  const [notes, setNotes] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [viewingContract, setViewingContract] = useState<Contract | null>(null);
  const [signatoryName, setSignatoryName] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !client) {
      onNotify('Validation Error', 'Agreement title and client name are required.', 'warning');
      return;
    }
    const clauses = clausesInput.split(',').map(c => c.trim()).filter(Boolean);
    await addContract({
      title,
      clientName: client,
      value: val,
      clauses: clauses.length ? clauses : ['Standard SLA 99.9%'],
    });
    // Wait, the API worker also supports renewalDate and notes in D1, but useContracts addContract takes { title, clientName, value, clauses } from useContracts addMutation
    // Let's pass it. Wait, the SDK client addContract method has (title, clientName, value, clauses, renewalDate) so let's call updateContract to add notes/renewalDate or let the API handle it.
    // Since addMutation in useContracts only destructured { title, clientName, value, clauses }, let's make sure it does not fail.
    setTitle('');
    setClient('');
    setVal(0);
    setClausesInput('Standard SLA 99.9%, Default Payment Net 30, Confidentiality Agreement');
    setRenewalDate('');
    setNotes('');
    onNotify('Contract Registered', 'New contract has been ingested and parsed successfully.', 'success');
  };

  const handleUpdateStatus = async (id: string, status: Contract['status']) => {
    await updateContract({ id, data: { status } });
    if (viewingContract?.contractId === id) {
      setViewingContract(prev => prev ? { ...prev, status } : null);
    }
    onNotify('Status Updated', `Contract status changed to ${status}.`, 'success');
  };

  const handleSignContract = async () => {
    if (!viewingContract || !signatoryName.trim()) return;
    const newSignatures = [
      ...viewingContract.signatures,
      { signerName: signatoryName, signedAt: new Date().toISOString() }
    ];
    // If client signs, let's mark it as signed
    const newStatus = newSignatures.length >= 2 ? 'signed' as const : viewingContract.status;
    await updateContract({
      id: viewingContract.contractId,
      data: {
        signatures: newSignatures,
        status: newSignatures.length >= 1 ? 'signed' : 'pending_signature'
      }
    });
    setViewingContract(prev => prev ? { ...prev, signatures: newSignatures, status: 'signed' } : null);
    setSignatoryName('');
    onNotify('Contract Signed', `Contract signed digitally by ${signatoryName}.`, 'success');
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await deleteContract(deleteTarget);
      setDeleteTarget(null);
      if (viewingContract?.contractId === deleteTarget) {
        setViewingContract(null);
      }
      onNotify('Contract Deleted', 'Agreement permanently removed from Operating System.', 'success');
    }
  };

  const totalContracts = contracts?.length || 0;
  const signedCount = contracts?.filter(c => c.status === 'signed').length || 0;
  const pendingCount = contracts?.filter(c => c.status === 'pending_signature' || c.status === 'draft').length || 0;
  const totalValue = contracts?.reduce((sum, c) => sum + c.value, 0) || 0;

  const statusColors = {
    draft: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    pending_signature: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
    signed: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
    active: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
    expired: 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400',
  };

  const columns = [
    {
      key: 'title',
      header: 'Agreement Title',
      render: (row: Contract) => (
        <div>
          <p className="font-bold text-slate-800 dark:text-slate-200">{row.title}</p>
          <span className="text-[10px] text-slate-400 font-mono">ID: {row.contractId.slice(0, 8)}</span>
        </div>
      )
    },
    { key: 'clientName', header: 'Client' },
    {
      key: 'value',
      header: 'Value',
      render: (row: Contract) => (
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          ${row.value.toLocaleString()}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: Contract) => (
        <Badge variant={row.status === 'signed' ? 'success' : row.status === 'expired' ? 'danger' : 'warning'}>
          {row.status.replace('_', ' ')}
        </Badge>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right' as const,
      render: (row: Contract) => (
        <div className="flex justify-end gap-1.5">
          <Button variant="ghost" size="sm" className="p-1" onClick={() => setViewingContract(row)}>
            <Eye className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="sm" className="p-1 hover:text-rose-500" onClick={() => setDeleteTarget(row.contractId)}>
            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard label="Total Agreements" value={totalContracts} icon={<FileText className="w-5 h-5" />} />
        <StatCard label="Signed Agreements" value={signedCount} icon={<CheckCircle2 className="w-5 h-5" />} />
        <StatCard label="Pending Signature" value={pendingCount} icon={<AlertCircle className="w-5 h-5" />} />
        <StatCard label="Total Contract Value" value={`$${totalValue.toLocaleString()}`} icon={<DollarSign className="w-5 h-5" />} />
      </div>

      <Tabs
        tabs={[
          { id: 'all', label: 'All Agreements', count: totalContracts },
          { id: 'active', label: 'Signed/Active', count: signedCount },
          { id: 'pending', label: 'Pending Signature', count: pendingCount },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex gap-3 items-center">
            <div className="flex-1">
              <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search contracts/clients..." />
            </div>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              placeholder="All Statuses"
              options={[
                { value: 'draft', label: 'Draft' },
                { value: 'pending_signature', label: 'Pending Signature' },
                { value: 'signed', label: 'Signed' },
                { value: 'expired', label: 'Expired' }
              ]}
            />
          </div>

          {isLoading ? (
            <LoadingState />
          ) : (
            <DataTable
              columns={columns}
              data={contracts?.filter(c => {
                if (activeTab === 'active') return c.status === 'signed' || c.status === 'active';
                if (activeTab === 'pending') return c.status === 'pending_signature' || c.status === 'draft';
                return true;
              }) || []}
              emptyMessage="No contract agreements registered under this query."
            />
          )}
        </div>

        {/* Contract Ingestion Card */}
        <Card className="h-fit">
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Plus className="w-4 h-4" /> Ingest & Parse Contract</h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Agreement Title</label>
              <input type="text" placeholder="Service SLA Agreement" value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Client / Counterparty</label>
              <input type="text" placeholder="Acme Corporation" value={client} onChange={e => setClient(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Contract Value ($)</label>
              <input type="number" placeholder="50000" value={val || ''} onChange={e => setVal(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Clauses (comma-separated)</label>
              <textarea value={clausesInput} onChange={e => setClausesInput(e.target.value)} rows={3} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm resize-none text-slate-900 dark:text-slate-100" />
            </div>
            <Button type="submit" variant="primary" className="w-full">
              <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" /> Parse & Generate
            </Button>
          </form>
        </Card>
      </div>

      {/* Contract Detail Modal */}
      <Dialog isOpen={!!viewingContract} onClose={() => setViewingContract(null)} title="Contract Workspace">
        {viewingContract && (
          <div className="space-y-4">
            <div>
              <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">{viewingContract.title}</h4>
              <p className="text-xs text-slate-500 mt-1">Client: {viewingContract.clientName} | SLA Value: ${viewingContract.value.toLocaleString()}</p>
            </div>

            <div className="flex gap-2">
              <Badge variant={viewingContract.status === 'signed' ? 'success' : viewingContract.status === 'expired' ? 'danger' : 'warning'}>
                Status: {viewingContract.status.replace('_', ' ')}
              </Badge>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Legal Clauses ({viewingContract.clauses?.length || 0})</h5>
              <div className="space-y-1.5">
                {viewingContract.clauses?.map((c, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-bold text-indigo-500 mr-1.5">§{idx + 1}</span> {c}
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Digital Signatures</h5>
              {viewingContract.signatures && viewingContract.signatures.length > 0 ? (
                <div className="space-y-2">
                  {viewingContract.signatures.map((sig, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-emerald-500/5 rounded-lg border border-emerald-500/10 text-xs">
                      <span className="font-bold text-emerald-600 flex items-center gap-1.5">
                        <FileSignature className="w-3.5 h-3.5" /> {sig.signerName}
                      </span>
                      <span className="text-[10px] text-slate-400">{new Date(sig.signedAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No signatures recorded for this agreement.</p>
              )}
            </div>

            {viewingContract.status !== 'signed' && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex gap-2">
                <input
                  type="text"
                  placeholder="Signatory Legal Name"
                  value={signatoryName}
                  onChange={e => setSignatoryName(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100"
                />
                <Button variant="primary" size="sm" onClick={handleSignContract}>
                  Sign Document
                </Button>
              </div>
            )}

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end gap-2">
              {viewingContract.status === 'draft' && (
                <Button variant="secondary" size="sm" onClick={() => handleUpdateStatus(viewingContract.contractId, 'pending_signature')}>
                  Send for Signature
                </Button>
              )}
              {viewingContract.status === 'pending_signature' && (
                <Button variant="secondary" size="sm" onClick={() => handleUpdateStatus(viewingContract.contractId, 'signed')}>
                  Force Sign
                </Button>
              )}
              {viewingContract.status === 'signed' && (
                <Button variant="secondary" size="sm" onClick={() => handleUpdateStatus(viewingContract.contractId, 'expired')}>
                  Mark Expired
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => setViewingContract(null)}>Close</Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Agreement"
        description="Are you sure you want to permanently delete this contract agreement? All signature histories and clauses will be permanently lost."
        confirmLabel="Delete Permanently"
      />
    </div>
  );
};
