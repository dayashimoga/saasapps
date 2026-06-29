import React, { useState } from 'react';
import { Card, Button, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select, ProgressBar } from '@monorepo/ui';
import { useShoppingDeals } from '@monorepo/api-sdk';
import { ShoppingDeal } from '@monorepo/shared-types';
import { ShoppingCart, Copy, Sparkles, Plus, Trash2, Tag, Percent, DollarSign, Wallet } from 'lucide-react';

export const ShoppingAssistantView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const { data: deals, isLoading, addDeal, deleteDeal } = useShoppingDeals(searched);
  
  // Custom Deal Registration Form State
  const [prodName, setProdName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [origPrice, setOrigPrice] = useState(100);
  const [dealPrice, setDealPrice] = useState(80);
  const [couponCode, setCouponCode] = useState('');

  // Shopping List state
  const [shoppingList, setShoppingList] = useState<ShoppingDeal[]>([]);
  const [shoppingBudget, setShoppingBudget] = useState(500);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const handleAddToList = (deal: ShoppingDeal) => {
    if (shoppingList.some(item => item.id === deal.id)) return;
    setShoppingList(prev => [...prev, deal]);
  };

  const handleRemoveFromList = (id: string) => {
    setShoppingList(prev => prev.filter(item => item.id !== id));
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
  };

  // Calculate cumulative list pricing
  const totalOriginal = shoppingList.reduce((acc, curr) => acc + curr.originalPrice, 0);
  const totalDeal = shoppingList.reduce((acc, curr) => acc + curr.dealPrice, 0);
  const totalSaved = totalOriginal - totalDeal;
  const savingPercent = totalOriginal > 0 ? Math.round((totalSaved / totalOriginal) * 100) : 0;

  // Add custom deal to database helper
  const handleAddDeal = async () => {
    if (!prodName || !storeName) return;
    try {
      await addDeal({
        query: searched || 'general',
        productName: prodName,
        originalPrice: origPrice,
        dealPrice: dealPrice,
        storeName: storeName,
        couponCode: couponCode || undefined
      });
      setProdName('');
      setStoreName('');
      setCouponCode('');
    } catch (err) {
      console.error('Failed to add custom shopping deal', err);
    }
  };

  const handleDeleteDeal = async () => {
    if (deleteTarget) {
      await deleteDeal(deleteTarget);
      setDeleteTarget(null);
    }
  };

  const budgetUsagePercent = Math.min(Math.round((totalDeal / shoppingBudget) * 100), 100);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <h3 className="font-bold text-base mb-3 flex items-center gap-2"><Tag className="w-4 h-4 text-rose-500 animate-pulse" /> Compare Prices & Active Coupons</h3>
          <div className="flex gap-3">
            <div className="flex-1">
              <SearchBar 
                value={query} 
                onChange={setQuery} 
                onSubmit={() => setSearched(query)}
                placeholder="Compare products (e.g. laptop, runner shoes)..." 
              />
            </div>
            <Button variant="primary" onClick={() => setSearched(query)}>Find Deals</Button>
          </div>
        </Card>

        {isLoading && <LoadingState />}

        {deals && deals.length > 0 ? (
          <div className="space-y-3">
            {deals.map(deal => (
              <Card key={deal.id} className="flex justify-between items-center group">
                <div className="flex-1 mr-4">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">{deal.productName}</h4>
                  <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                    <span>Store: {deal.storeName}</span>
                    {deal.couponCode && (
                      <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-500 font-bold">
                        Code: {deal.couponCode}
                        <button onClick={() => handleCopyCode(deal.couponCode!)} className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded" aria-label="Copy coupon code">
                          <Copy className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    )}
                  </p>
                </div>
                <div className="text-right flex items-center gap-4">
                  <div>
                    <span className="text-xs line-through text-slate-500 block">${deal.originalPrice.toFixed(2)}</span>
                    <span className="text-sm font-black text-rose-500 block">${deal.dealPrice.toFixed(2)}</span>
                    <span className="text-[10px] bg-rose-500/10 text-rose-500 px-2 py-0.5 rounded-full font-bold text-center inline-block mt-0.5">-{deal.savingPercent}% OFF</span>
                  </div>
                  <div className="flex flex-col gap-1 items-end">
                    <Button variant="primary" className="px-2.5 py-1 text-[10px]" onClick={() => handleAddToList(deal)}>
                      Add
                    </Button>
                    <button 
                      onClick={() => setDeleteTarget(deal.id)}
                      className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Remove deal from dashboard"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          searched && !isLoading && (
            <EmptyState 
              title="No Deals Found" 
              description="No price indexes matching that term. Fill the side form to index a custom deal!" 
            />
          )
        )}
      </div>

      <div className="space-y-6">
        {/* Interactive Shopping Budget & List */}
        <Card className="border-l-4 border-emerald-500 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm text-emerald-600 flex items-center gap-1.5">
              <ShoppingCart className="w-4 h-4" /> Active Cart List
            </h3>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-bold uppercase">
              {shoppingList.length} items
            </span>
          </div>

          {/* Budget tracker */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-400">Shopping Budget limit:</span>
              <span className="text-slate-600 dark:text-slate-200">${shoppingBudget}</span>
            </div>
            <ProgressBar value={totalDeal} max={shoppingBudget} showPercent={true} />
            {totalDeal > shoppingBudget && (
              <span className="text-[9px] font-bold text-rose-500 flex items-center gap-1">
                <Wallet className="w-3 h-3" /> Budget threshold breached by ${(totalDeal - shoppingBudget).toFixed(2)}!
              </span>
            )}
          </div>

          {shoppingList.length > 0 ? (
            <>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {shoppingList.map((item, index) => (
                  <div key={`${item.id}-${index}`} className="flex justify-between items-center text-xs p-2.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/40">
                    <div>
                      <span className="font-bold block text-slate-800 dark:text-slate-200">{item.productName}</span>
                      <span className="text-[10px] text-slate-400">{item.storeName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-black text-slate-700 dark:text-slate-300">${item.dealPrice.toFixed(2)}</span>
                      <button onClick={() => handleRemoveFromList(item.id)} className="text-rose-500 font-bold hover:underline" aria-label="Remove item">
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5 text-xs font-medium">
                <div className="flex justify-between"><span className="text-slate-500">Original Cost:</span> <span className="font-semibold line-through text-slate-400">${totalOriginal.toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Deal Cost:</span> <span className="font-bold text-slate-900 dark:text-slate-100">${totalDeal.toFixed(2)}</span></div>
                <div className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-1.5 font-bold text-emerald-600">
                  <span>Total Saved:</span>
                  <span>${totalSaved.toFixed(2)} ({savingPercent}% Saved)</span>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400 italic text-center py-4">Add products from search lists to build your cart comparison ledger.</p>
          )}
        </Card>

        {/* Custom Deal Creator Form */}
        <Card>
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Plus className="w-4 h-4" /> Add Custom Shopping Deal</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Product Name</label>
              <input 
                type="text" 
                placeholder="e.g. Runner Shoes" 
                value={prodName} 
                onChange={e => setProdName(e.target.value)} 
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Store Name</label>
              <input 
                type="text" 
                placeholder="e.g. MegaStore" 
                value={storeName} 
                onChange={e => setStoreName(e.target.value)} 
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Original Price ($)</label>
                <input 
                  type="number" 
                  value={origPrice} 
                  onChange={e => setOrigPrice(Number(e.target.value))} 
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Deal Price ($)</label>
                <input 
                  type="number" 
                  value={dealPrice} 
                  onChange={e => setDealPrice(Number(e.target.value))} 
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Coupon Code (Optional)</label>
              <input 
                type="text" 
                placeholder="e.g. SAVE20" 
                value={couponCode} 
                onChange={e => setCouponCode(e.target.value)} 
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Weekly Budget Limit ($)</label>
              <input 
                type="number" 
                value={shoppingBudget} 
                onChange={e => setShoppingBudget(Number(e.target.value))} 
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
              />
            </div>
            <Button variant="primary" className="w-full text-xs" onClick={handleAddDeal} disabled={!prodName || !storeName}>
              Add Custom Deal
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteDeal}
        title="Remove Shopping Deal"
        description="Are you sure you want to permanently remove this shopping deal index from the database?"
        confirmLabel="Remove Permanently"
      />
    </div>
  );
};
