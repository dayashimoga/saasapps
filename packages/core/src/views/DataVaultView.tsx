import React, { useState, useCallback } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select } from '@monorepo/ui';
import { useVaultSecrets } from '@monorepo/api-sdk';
import { encryptText, decryptText } from '../utils/crypto';
import { Shield, Key, Copy, Eye, EyeOff, Trash2, RefreshCw, Lock, Unlock, FileText, CreditCard, Fingerprint } from 'lucide-react';

function generatePassword(length = 20, options = { uppercase: true, lowercase: true, numbers: true, symbols: true }): string {
  let chars = '';
  if (options.lowercase) chars += 'abcdefghijklmnopqrstuvwxyz';
  if (options.uppercase) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (options.numbers) chars += '0123456789';
  if (options.symbols) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';
  if (!chars) chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, x => chars[x % chars.length]).join('');
}

function calculatePasswordStrength(password: string): { score: number; label: string; variant: 'danger' | 'warning' | 'success' } {
  let score = 0;
  if (password.length >= 8) score += 20;
  if (password.length >= 12) score += 10;
  if (password.length >= 16) score += 10;
  if (/[a-z]/.test(password)) score += 10;
  if (/[A-Z]/.test(password)) score += 10;
  if (/[0-9]/.test(password)) score += 15;
  if (/[^a-zA-Z0-9]/.test(password)) score += 15;
  if (new Set(password).size > password.length * 0.6) score += 10;
  score = Math.min(100, score);
  if (score >= 70) return { score, label: 'Strong', variant: 'success' };
  if (score >= 40) return { score, label: 'Medium', variant: 'warning' };
  return { score, label: 'Weak', variant: 'danger' };
}

export const DataVaultView: React.FC<{
  onNotify: (title: string, body: string, type: 'info' | 'warning' | 'success') => void;
}> = ({ onNotify }) => {
  const { data: secrets, isLoading, addSecret, deleteSecret } = useVaultSecrets();
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [category, setCategory] = useState('password');
  const [masterPass, setMasterPass] = useState('');
  const [decryptedValues, setDecryptedValues] = useState<Record<string, string>>({});
  const [visibleIds, setVisibleIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [genLength, setGenLength] = useState(20);
  const [generatedPass, setGeneratedPass] = useState('');

  const handleAdd = async () => {
    if (!name || !value) {
      onNotify('Validation Error', 'Secret name and value are required.', 'warning');
      return;
    }
    if (!masterPass) {
      onNotify('Master Passphrase Required', 'Please set a master passphrase to encrypt your secret before saving.', 'warning');
      return;
    }
    try {
      const encryptedValue = await encryptText(value, masterPass);
      await addSecret({ name, value: encryptedValue, category });
      setName('');
      setValue('');
      onNotify('Secret Saved', 'Credentials encrypted with AES-GCM and saved to your zero-knowledge vault.', 'success');
    } catch (err: any) {
      onNotify('Encryption Failed', err.message || 'Failed to encrypt secret.', 'warning');
    }
  };

  const handleDecrypt = async (recordId: string, encryptedPayload: string) => {
    if (!masterPass) {
      onNotify('Master Passphrase Required', 'Please provide your master passphrase to decrypt this secret.', 'warning');
      return;
    }
    try {
      const plain = await decryptText(encryptedPayload, masterPass);
      setDecryptedValues(prev => ({ ...prev, [recordId]: plain }));
      onNotify('Decryption Successful', 'Secret successfully decrypted in memory.', 'success');
    } catch {
      onNotify('Decryption Failed', 'Invalid master passphrase or corrupted payload.', 'warning');
    }
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await deleteSecret(deleteTarget);
      setDeleteTarget(null);
      setDecryptedValues(prev => { const next = { ...prev }; delete next[deleteTarget]; return next; });
      onNotify('Deleted', 'Secret permanently removed from vault.', 'success');
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    onNotify('Copied', 'Value copied to clipboard. It will be cleared in 30 seconds.', 'info');
    setTimeout(() => navigator.clipboard.writeText(''), 30000);
  };

  const handleGeneratePassword = () => {
    const pwd = generatePassword(genLength);
    setGeneratedPass(pwd);
    setValue(pwd);
  };

  const toggleVisibility = (id: string) => {
    setVisibleIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredSecrets = secrets?.filter(sec => {
    if (searchQuery && !sec.secretName.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (activeTab !== 'all') {
      const cat = (sec as any).category || 'password';
      if (activeTab !== cat) return false;
    }
    return true;
  });

  const totalSecrets = secrets?.length || 0;
  const categoryIcon = (cat: string) => {
    switch (cat) {
      case 'password': return <Key className="w-4 h-4" />;
      case 'note': return <FileText className="w-4 h-4" />;
      case 'card': return <CreditCard className="w-4 h-4" />;
      case 'identity': return <Fingerprint className="w-4 h-4" />;
      default: return <Lock className="w-4 h-4" />;
    }
  };

  const masterPassStrength = masterPass ? calculatePasswordStrength(masterPass) : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Secrets" value={totalSecrets} icon={<Shield className="w-5 h-5" />} />
        <StatCard label="Encryption" value="AES-256-GCM" icon={<Lock className="w-5 h-5" />} />
        <StatCard label="Key Derivation" value="PBKDF2" icon={<Key className="w-5 h-5" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {/* Master Passphrase */}
          <Card className="bg-slate-50 dark:bg-slate-900 border-dashed border-2 border-slate-200 dark:border-slate-800">
            <h3 className="font-bold text-sm mb-2 text-primary flex items-center gap-2"><Shield className="w-4 h-4" /> Master Passphrase (Zero-Knowledge Key)</h3>
            <p className="text-xs text-slate-500 mb-3">
              All credentials are encrypted client-side using AES-GCM before database upload. Your passphrase never leaves your device.
            </p>
            <input
              type="password"
              placeholder="Enter Master Passphrase to Lock/Unlock"
              value={masterPass}
              onChange={e => setMasterPass(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
            />
            {masterPassStrength && (
              <div className="flex items-center gap-2 mt-2">
                <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${masterPassStrength.variant === 'success' ? 'bg-emerald-500' : masterPassStrength.variant === 'warning' ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${masterPassStrength.score}%` }} />
                </div>
                <Badge variant={masterPassStrength.variant} size="sm">{masterPassStrength.label}</Badge>
              </div>
            )}
          </Card>

          {/* Search & Filter */}
          <div className="flex gap-3 items-center flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search secrets..." />
            </div>
          </div>

          <Tabs
            tabs={[
              { id: 'all', label: 'All', count: totalSecrets },
              { id: 'password', label: 'Passwords', icon: <Key className="w-3 h-3" /> },
              { id: 'note', label: 'Notes', icon: <FileText className="w-3 h-3" /> },
              { id: 'card', label: 'Cards', icon: <CreditCard className="w-3 h-3" /> },
              { id: 'identity', label: 'Identity', icon: <Fingerprint className="w-3 h-3" /> },
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />

          {/* Secrets List */}
          {isLoading ? (
            <LoadingState />
          ) : filteredSecrets && filteredSecrets.length > 0 ? (
            <div className="space-y-3">
              {filteredSecrets.map(sec => {
                const isDecrypted = decryptedValues[sec.recordId] !== undefined;
                const isVisible = visibleIds.has(sec.recordId);
                const cat = (sec as any).category || 'password';
                return (
                  <Card key={sec.recordId} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3 flex-1 mr-4">
                      <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500">
                        {categoryIcon(cat)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm flex items-center gap-2">
                          {sec.secretName}
                          <Badge variant="default" size="sm">{cat}</Badge>
                        </h4>
                        <p className="text-xs font-mono text-slate-500 mt-1 break-all bg-slate-100 dark:bg-slate-900 p-2 rounded max-w-md truncate">
                          {isDecrypted && isVisible ? decryptedValues[sec.recordId] : isDecrypted ? '••••••••••••' : sec.encryptedValue.substring(0, 40) + '...'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {isDecrypted && (
                        <>
                          <button onClick={() => toggleVisibility(sec.recordId)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Toggle visibility">
                            {isVisible ? <EyeOff className="w-3.5 h-3.5 text-slate-400" /> : <Eye className="w-3.5 h-3.5 text-slate-400" />}
                          </button>
                          <button onClick={() => handleCopy(decryptedValues[sec.recordId])} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Copy to clipboard">
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                        </>
                      )}
                      {!isDecrypted && (
                        <Button variant="secondary" className="px-2 py-1 text-xs" onClick={() => handleDecrypt(sec.recordId, sec.encryptedValue)}>
                          <Unlock className="w-3 h-3" /> Decrypt
                        </Button>
                      )}
                      <button onClick={() => setDeleteTarget(sec.recordId)} className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/30 opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Delete secret">
                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState title="Vault is Empty" description="Store passwords, notes, cards, and identities securely with zero-knowledge encryption." />
          )}
        </div>

        <div className="space-y-6">
          {/* Add Secret Form */}
          <Card>
            <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Lock className="w-4 h-4" /> Store Secret</h3>
            <div className="space-y-4">
              <Select
                value={category}
                onChange={setCategory}
                options={[
                  { value: 'password', label: 'Password' },
                  { value: 'note', label: 'Secure Note' },
                  { value: 'card', label: 'Payment Card' },
                  { value: 'identity', label: 'Identity Document' },
                  { value: 'api_key', label: 'API Key' },
                  { value: 'ssh_key', label: 'SSH Key' },
                ]}
                className="w-full"
              />
              <input
                type="text"
                placeholder="SECRET_NAME"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
              />
              <div className="relative">
                <input
                  type="password"
                  placeholder="Secret Value (Plaintext)"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <Button variant="primary" className="w-full" onClick={handleAdd}>
                <Lock className="w-3.5 h-3.5" /> Encrypt & Save
              </Button>
            </div>
          </Card>

          {/* Password Generator */}
          <Card>
            <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Password Generator</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Length:</span>
                <input
                  type="range"
                  min={8}
                  max={64}
                  value={genLength}
                  onChange={e => setGenLength(Number(e.target.value))}
                  className="flex-1"
                />
                <span className="text-xs font-bold text-slate-500 w-8 text-right">{genLength}</span>
              </div>
              <Button variant="secondary" className="w-full text-xs" onClick={handleGeneratePassword}>
                <RefreshCw className="w-3 h-3" /> Generate Password
              </Button>
              {generatedPass && (
                <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-mono break-all flex items-center justify-between gap-2">
                  <span className="truncate">{generatedPass}</span>
                  <button onClick={() => handleCopy(generatedPass)} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" aria-label="Copy password">
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              )}
              {generatedPass && (() => {
                const strength = calculatePasswordStrength(generatedPass);
                return <Badge variant={strength.variant} size="md">Strength: {strength.label} ({strength.score}%)</Badge>;
              })()}
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Secret"
        description="This will permanently delete this secret from your vault. This action cannot be undone."
        confirmLabel="Delete Secret"
      />
    </div>
  );
};
