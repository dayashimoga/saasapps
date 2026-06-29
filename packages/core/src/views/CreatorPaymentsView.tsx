import React, { useState, useEffect } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, EmptyState, StatCard, Select, Dialog, DataTable } from '@monorepo/ui';
import { useMicroPayments, sdk } from '@monorepo/api-sdk';
import { PaymentTransaction, CreatorProfile } from '@monorepo/shared-types';
import { Coins, Send, QrCode, User, Edit, FileText, ChevronRight, CheckCircle2, ShieldAlert } from 'lucide-react';

export const CreatorPaymentsView: React.FC<{
  onNotify: (title: string, body: string, type: 'info' | 'warning' | 'success') => void;
}> = ({ onNotify }) => {
  const { data: txs, isLoading, sendPayment } = useMicroPayments();
  const [target, setTarget] = useState('');
  const [amount, setAmount] = useState(0.05);
  const [note, setNote] = useState('');
  const [activeTab, setActiveTab] = useState('stream');

  // Creator profile state
  const [profileLoading, setProfileLoading] = useState(false);
  const [myProfile, setMyProfile] = useState<CreatorProfile | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [category, setCategory] = useState('creators');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);

  // Search creator state
  const [searchCreatorId, setSearchCreatorId] = useState('');
  const [searchedProfile, setSearchedProfile] = useState<CreatorProfile | null>(null);
  const [searchingCreator, setSearchingCreator] = useState(false);

  // Fetch current user's creator profile on mount
  const fetchMyProfile = async () => {
    setProfileLoading(true);
    try {
      const me = await sdk.getMe();
      if (me?.user?.id) {
        const prof = await sdk.getCreatorProfile(me.user.id);
        setMyProfile(prof);
        setDisplayName(prof.displayName);
        setBio(prof.bio);
        setCategory(prof.category);
        setAvatarUrl(prof.avatarUrl);
      }
    } catch {
      // Profile might not exist yet, that's fine
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    fetchMyProfile();
  }, []);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target.trim() || amount <= 0) {
      onNotify('Validation Error', 'Please enter a valid Creator ID and positive amount.', 'warning');
      return;
    }
    try {
      await sendPayment({ creatorId: target.trim(), amount, senderNote: note });
      setTarget('');
      setNote('');
      onNotify('Payment Streamed', `Dispatched micro-dollar tip of $${amount.toFixed(2)} to @${target}.`, 'success');
      fetchMyProfile(); // Refresh earnings if tipping self or update stats
    } catch (err: any) {
      onNotify('Stream Failed', err.message || 'Transaction could not be completed.', 'warning');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      onNotify('Validation Error', 'Display Name is required.', 'warning');
      return;
    }
    try {
      await sdk.upsertCreatorProfile({
        displayName: displayName.trim(),
        bio: bio.trim(),
        category,
        avatarUrl: avatarUrl.trim()
      });
      setEditingProfile(false);
      onNotify('Profile Synced', 'Your creator card is now active and live.', 'success');
      fetchMyProfile();
    } catch (err: any) {
      onNotify('Sync Failed', err.message || 'Could not save profile card.', 'warning');
    }
  };

  const handleSearchCreator = async () => {
    if (!searchCreatorId.trim()) return;
    setSearchingCreator(true);
    setSearchedProfile(null);
    try {
      const prof = await sdk.getCreatorProfile(searchCreatorId.trim());
      setSearchedProfile(prof);
      setTarget(prof.userId); // Auto-fill form target
    } catch {
      onNotify('Not Found', 'No creator profile matches this ID.', 'warning');
    } finally {
      setSearchingCreator(false);
    }
  };

  const totalTipped = txs?.reduce((sum, tx) => sum + tx.amount, 0) || 0;
  const tipCount = txs?.length || 0;

  const columns = [
    {
      key: 'creatorId',
      header: 'To Creator',
      render: (row: PaymentTransaction) => (
        <span className="font-bold text-slate-700 dark:text-slate-300">@{row.creatorId}</span>
      )
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (row: PaymentTransaction) => (
        <span className="font-bold text-emerald-500">${row.amount.toFixed(2)}</span>
      )
    },
    {
      key: 'senderNote',
      header: 'Note',
      render: (row: PaymentTransaction) => (
        <span className="text-xs text-slate-400 max-w-xs block truncate">
          {row.senderNote || <span className="italic text-slate-300">No message</span>}
        </span>
      )
    },
    {
      key: 'timestamp',
      header: 'Time',
      render: (row: PaymentTransaction) => (
        <span className="text-[10px] text-slate-400 font-mono">
          {new Date(row.timestamp).toLocaleString()}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="My Tips Dispatched" value={`$${totalTipped.toFixed(2)}`} icon={<Coins className="w-5 h-5 text-indigo-500" />} />
        <StatCard label="Total Tip Stream Count" value={tipCount} icon={<Send className="w-5 h-5" />} />
        <StatCard label="My Creator Earnings" value={`$${(myProfile?.totalEarnings || 0).toFixed(2)}`} icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />} />
      </div>

      <Tabs
        tabs={[
          { id: 'stream', label: 'Tipping Stream', icon: <Send className="w-3 h-3" /> },
          { id: 'ledger', label: 'Payment Ledger', count: tipCount },
          { id: 'profile', label: 'My Creator Card', icon: <User className="w-3 h-3" /> }
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {activeTab === 'stream' && (
            <div className="space-y-6">
              {/* Tip Streaming Form */}
              <Card>
                <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Coins className="w-4 h-4 text-amber-500 animate-bounce" /> Stream Micro-Dollar Tips</h3>
                <form onSubmit={handlePay} className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter Creator ID (e.g. uuid or username)"
                      value={target}
                      onChange={e => setTarget(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
                    />
                    <Button type="button" variant="secondary" size="sm" onClick={handleSearchCreator}>
                      Lookup
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Payment Amount ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="0.05"
                        value={amount || ''}
                        onChange={e => setAmount(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Presets</label>
                      <div className="flex gap-1">
                        {[0.01, 0.05, 0.25, 1.00].map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setAmount(val)}
                            className={`flex-1 text-xs font-bold py-2 rounded border ${
                              amount === val
                                ? 'bg-indigo-500 border-indigo-500 text-white'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            ${val.toFixed(2)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Optional Sender Note</label>
                    <input
                      type="text"
                      placeholder="Loved your latest article!"
                      value={note}
                      onChange={e => setNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <Button type="submit" variant="primary" className="w-full">
                    <Send className="w-3.5 h-3.5" /> Broadcast Stream
                  </Button>
                </form>
              </Card>

              {/* Creator Card Preview if looked up */}
              {searchedProfile && (
                <Card className="border-indigo-500/30">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center font-bold text-indigo-500">
                      {searchedProfile.displayName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">{searchedProfile.displayName}</h4>
                      <Badge variant="default" size="sm">{searchedProfile.category}</Badge>
                      <p className="text-xs text-slate-400 mt-1">{searchedProfile.bio}</p>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'ledger' && (
            <div className="space-y-4">
              {isLoading ? (
                <LoadingState />
              ) : (
                <DataTable
                  columns={columns}
                  data={txs || []}
                  emptyMessage="No tip streams broadcasted yet."
                />
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-6">
              {profileLoading ? (
                <LoadingState />
              ) : myProfile && !editingProfile ? (
                <Card className="max-w-md mx-auto text-center space-y-4">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 mx-auto flex items-center justify-center text-white text-2xl font-black shadow-lg">
                    {myProfile.displayName.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{myProfile.displayName}</h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">@{myProfile.userId.slice(0, 8)}</p>
                    <Badge variant="info" className="mt-2">{myProfile.category}</Badge>
                  </div>
                  <p className="text-sm text-slate-500 max-w-xs mx-auto">{myProfile.bio || 'No bio set'}</p>

                  <div className="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 text-center">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Followers</p>
                      <p className="text-lg font-black">{myProfile.followerCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Received Earnings</p>
                      <p className="text-lg font-black text-emerald-500">${myProfile.totalEarnings.toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="secondary" className="w-full text-xs" onClick={() => setEditingProfile(true)}>
                      <Edit className="w-3.5 h-3.5" /> Edit Profile Card
                    </Button>
                  </div>
                </Card>
              ) : (
                <Card className="max-w-lg mx-auto">
                  <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
                    <User className="w-4 h-4" /> Setup Creator Profile Card
                  </h3>
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Display Name</label>
                      <input
                        type="text"
                        placeholder="John Doe"
                        value={displayName}
                        onChange={e => setDisplayName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Short Bio</label>
                      <input
                        type="text"
                        placeholder="Creating digital interfaces and system architecture."
                        value={bio}
                        onChange={e => setBio(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Content Category</label>
                      <Select
                        value={category}
                        onChange={setCategory}
                        options={[
                          { value: 'creators', label: 'Digital Art & Content' },
                          { value: 'developers', label: 'Open Source Software' },
                          { value: 'writers', label: 'Technical Writing' },
                          { value: 'designers', label: 'UI/UX Design' }
                        ]}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Avatar Image URL</label>
                      <input
                        type="text"
                        placeholder="https://example.com/avatar.png"
                        value={avatarUrl}
                        onChange={e => setAvatarUrl(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex gap-2">
                      {myProfile && (
                        <Button type="button" variant="secondary" className="w-1/2" onClick={() => setEditingProfile(false)}>
                          Cancel
                        </Button>
                      )}
                      <Button type="submit" variant="primary" className={myProfile ? 'w-1/2' : 'w-full'}>
                        Save Creator Card
                      </Button>
                    </div>
                  </form>
                </Card>
              )}
            </div>
          )}
        </div>

        {/* QR Code generator card */}
        <Card className="h-fit">
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><QrCode className="w-4 h-4" /> Tip Receive Code</h3>
          <div className="text-center space-y-4">
            <div className="p-4 bg-white rounded-xl inline-block border border-slate-100 shadow-sm">
              {/* Real SVG representing QR Code representation */}
              <svg className="w-36 h-36 mx-auto" viewBox="0 0 29 29" shapeRendering="crispEdges">
                <path fill="#ffffff" d="M0,0 h29 v29 h-29 z" />
                <path fill="#111827" d="M0,0 h7 v1 h-7 z M22,0 h7 v1 h-7 z M0,1 h1 v5 h-1 z M6,1 h1 v5 h-1 z M22,1 h1 v5 h-1 z M28,1 h1 v5 h-1 z M0,2 h1 v1 h1 v1 h-1 v2 h-1 z M2,2 h3 v3 h-3 z M22,2 h1 v3 h1 v-1 h1 v-1 h-2 v-1 h2 v1 h1 v3 h-1 v-3 h-1 v1 h-1 z M0,6 h7 v1 h-7 z M22,6 h7 v1 h-7 z M0,8 h1 v2 h1 v-1 h1 v1 h2 v-1 h2 v1 h-7 z M2,10 h1 v1 h1 v-1 h1 v1 h1 v-1 h2 v1 h-6 z M8,12 h1 v1 h1 v-1 h2 v1 h-4 z M0,14 h1 v1 h2 v-1 h2 v1 h2 v-1 h-7 z M0,16 h1 v1 h1 v-1 h1 v1 h1 v-1 h2 v1 h-6 z M0,18 h7 v1 h-7 z M0,19 h1 v5 h-1 z M6,19 h1 v5 h-1 z M0,20 h1 v1 h1 v1 h-1 v2 h-1 z M2,20 h3 v3 h-3 z M0,24 h7 v1 h-7 z" />
              </svg>
            </div>
            <p className="text-xs text-slate-500">
              Share your digital receiving code with others. Anyone can stream microtips to you instantly.
            </p>
            {myProfile && (
              <div className="p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg text-xs font-mono text-slate-600 dark:text-slate-400 break-all select-all">
                {myProfile.userId}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
