import React, { useState } from 'react';
import { 
  useTheme, Button, Card, Dock, DockItem, 
  CommandPalette, CommandItem, NotificationCenter, 
  Dialog, LoadingState, Notification
} from '@monorepo/ui';
import { useAuth, SignInScreen } from '@monorepo/authentication';
import { 
  Brain, Settings, Bell, Search, GraduationCap 
} from 'lucide-react';
import { getProductIcon } from '../utils/product-icons';
import { ProductContentManager } from './ProductContentManager';

interface ShellProps {
  productId: string;
  title: string;
  description: string;
}

export const ProductDashboardShell: React.FC<ShellProps> = ({ productId, title, description }) => {
  const { user, loading, logout } = useAuth();
  const { palette } = useTheme();
  
  // States
  const [activeTab, setActiveTab] = useState<'dashboard' | 'explore' | 'settings'>('dashboard');
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([
    { id: '1', title: 'System Synchronized', body: `${title} database engine is operating at full scale.`, type: 'success', timestamp: 'Just Now' }
  ]);

  const handleAddNotification = (title: string, body: string, type: 'info' | 'warning' | 'success') => {
    setNotifications(prev => [
      { id: Date.now().toString(), title, body, type, timestamp: '1m ago' },
      ...prev
    ]);
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-950"><LoadingState /></div>;
  if (!user) return <SignInScreen onLoginSuccess={() => handleAddNotification('Welcome Back', 'Successfully authenticated into the platform.', 'success')} />;

  // Core Command Actions
  const commandItems: CommandItem[] = [
    { id: '1', title: 'Open Settings Panel', subtitle: 'Modify UI preferences and API configuration', icon: <Settings className="w-4 h-4" />, action: () => setIsSettingsOpen(true) },
    { id: '2', title: 'Open Notification Panel', subtitle: 'View historical alerts', icon: <Bell className="w-4 h-4" />, action: () => setIsNotifOpen(true) },
    { id: '3', title: 'Logout Account', subtitle: 'Terminate user session securely', icon: <GraduationCap className="w-4 h-4" />, action: logout }
  ];

  // Dock items
  const dockItems: DockItem[] = [
    { icon: <Brain className="w-5 h-5" />, label: 'Dashboard', onClick: () => setActiveTab('dashboard'), active: activeTab === 'dashboard' },
    { icon: <Search className="w-5 h-5" />, label: 'Command Menu (Ctrl+K)', onClick: () => setIsCommandOpen(true) },
    { icon: <Settings className="w-5 h-5" />, label: 'Settings', onClick: () => setIsSettingsOpen(true), active: isSettingsOpen },
  ];

  return (
    <div className="relative min-h-screen pb-24 overflow-x-hidden">
      {/* Background Glows */}
      <div className={`absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-tr ${palette.gradientFrom} ${palette.gradientTo} blur-3xl opacity-30 pointer-events-none`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-tr ${palette.gradientFrom} ${palette.gradientTo} blur-3xl opacity-30 pointer-events-none`} />

      {/* Top Navigation bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl px-6 py-4 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl bg-${palette.primary}/10 text-${palette.primary} shadow-md`}>
            {getProductIcon(productId)}
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight flex items-center gap-1.5">
              {title}
              <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-${palette.primary}/10 text-${palette.primary}`}>SaaS</span>
            </h1>
            <p className="text-xs text-slate-400 font-semibold">{description}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => setIsCommandOpen(true)} className="hidden md:flex">
            <Search className="w-4 h-4 text-slate-400" />
            <span>Search Command...</span>
            <kbd className="text-[10px] bg-slate-300 dark:bg-slate-700 px-1.5 py-0.5 rounded ml-2 text-slate-500">⌘K</kbd>
          </Button>

          <button onClick={() => setIsNotifOpen(true)} className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 relative">
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && <span className={`absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-950`} />}
          </button>

          <button onClick={() => setIsSettingsOpen(true)} className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main SaaS Dashboard Container */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <ProductContentManager 
          productId={productId} 
          activeTab={activeTab} 
          onNotify={handleAddNotification} 
        />
      </main>

      {/* Apple-style floating dock */}
      <Dock items={dockItems} />

      {/* Overlay command tools */}
      <CommandPalette 
        isOpen={isCommandOpen} 
        onClose={() => setIsCommandOpen(false)} 
        items={commandItems} 
      />

      <NotificationCenter 
        isOpen={isNotifOpen} 
        onClose={() => setIsNotifOpen(false)} 
        notifications={notifications} 
        onClear={() => setNotifications([])} 
      />

      <Dialog isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} title="Platform Settings">
        <div className="space-y-4">
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Connected Identity</h4>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
              <img src={user.avatarUrl} alt="Avatar" className="w-10 h-10 rounded-full bg-slate-200" />
              <div>
                <div className="text-sm font-bold">{user.name}</div>
                <div className="text-xs text-slate-400">{user.email}</div>
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Global System Info</h4>
            <div className="text-xs space-y-1.5 text-slate-500">
              <p>Product ID: <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">{productId}</code></p>
              <p>Edge Deployment: Cloudflare Pages & Workers</p>
              <p>Database Status: Cloudflare D1 (Active)</p>
            </div>
          </div>
          <Button variant="danger" className="w-full mt-4" onClick={logout}>Sign Out Session</Button>
        </div>
      </Dialog>
    </div>
  );
};
