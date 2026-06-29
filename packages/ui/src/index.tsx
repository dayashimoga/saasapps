import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, HTMLMotionProps } from 'framer-motion';
import { 
  Search, Bell, Settings, Moon, Sun, Monitor, X, 
  ChevronRight, Sparkles, User, LogOut, Check, Info, AlertTriangle
} from 'lucide-react';
import { getTheme, ThemePalette } from '@monorepo/design-system';

// ----------------------------------------------------
// 1. Theme Engine & Context
// ----------------------------------------------------
export interface ThemeContextProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  palette: ThemePalette;
  productId: string;
}

export const ThemeContext = React.createContext<ThemeContextProps>({
  theme: 'dark',
  toggleTheme: () => {},
  palette: getTheme('memory'),
  productId: 'memory',
});

export const ThemeProvider: React.FC<{
  productId: string;
  children: React.ReactNode;
}> = ({ productId, children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');
  const palette = getTheme(productId);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, palette, productId }}>
      <div className={`min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50 transition-colors duration-300 font-sans`}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
};

export const useTheme = () => React.useContext(ThemeContext);

// ----------------------------------------------------
// 2. Button Component (Premium Micro-interactions)
// ----------------------------------------------------
export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'ref'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({ 
  variant = 'primary', 
  size = 'md', 
  children, 
  className = '', 
  ...props 
}) => {
  const { palette } = useTheme();

  const variantStyles = {
    primary: `bg-${palette.primary} hover:bg-opacity-90 text-white shadow-lg shadow-${palette.primary}/20`,
    secondary: 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-50',
    ghost: 'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-200',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/20',
  };

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs rounded-md',
    md: 'px-5 py-2.5 text-sm rounded-lg',
    lg: 'px-7 py-3 text-base rounded-xl',
  };

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      whileHover={{ scale: 1.02 }}
      className={`font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-${palette.primary} inline-flex items-center justify-center gap-2 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
};

// ----------------------------------------------------
// 3. Apple-Style Dock Component
// ----------------------------------------------------
export interface DockItem {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}

export const Dock: React.FC<{ items: DockItem[] }> = ({ items }) => {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/50 dark:border-slate-800/50 backdrop-blur-xl shadow-2xl flex items-center gap-3">
      {items.map((item, idx) => (
        <motion.button
          key={idx}
          whileHover={{ y: -8, scale: 1.15 }}
          whileTap={{ scale: 0.95 }}
          onClick={item.onClick}
          className={`relative p-3 rounded-xl transition-all duration-200 group flex items-center justify-center ${
            item.active 
              ? 'bg-slate-200/80 dark:bg-slate-800/80 text-slate-900 dark:text-white' 
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
          aria-label={item.label}
        >
          {item.icon}
          <span className="absolute bottom-14 left-1/2 -translate-x-1/2 px-2.5 py-1 text-xs rounded-md bg-slate-900 text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-md">
            {item.label}
          </span>
          {item.active && (
            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-current" />
          )}
        </motion.button>
      ))}
    </div>
  );
};

// ----------------------------------------------------
// 4. Command Palette (Global Keyboard Launcher)
// ----------------------------------------------------
export interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action: () => void;
}

export const CommandPalette: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  items: CommandItem[];
}> = ({ isOpen, onClose, items }) => {
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filtered = items.filter(item => 
    item.title.toLowerCase().includes(search.toLowerCase()) || 
    item.subtitle?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-slate-950/40 dark:bg-slate-950/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            ref={containerRef}
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Type a command or search..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full py-4 text-sm bg-transparent border-0 outline-none text-slate-800 dark:text-slate-100 placeholder-slate-400"
                autoFocus
              />
              <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-500">No results found.</div>
              ) : (
                filtered.map((item, idx) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      item.action();
                      onClose();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    {item.icon && <div className="text-slate-400">{item.icon}</div>}
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{item.title}</div>
                      {item.subtitle && <div className="text-xs text-slate-400">{item.subtitle}</div>}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// ----------------------------------------------------
// 5. Responsive Context Menu
// ----------------------------------------------------
export interface ContextMenuItem {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}

export const ContextMenu: React.FC<{
  triggerRef: React.RefObject<HTMLElement | null>;
  items: ContextMenuItem[];
}> = ({ triggerRef, items }) => {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      setVisible(true);
      setPosition({ x: e.clientX, y: e.clientY });
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setVisible(false);
      }
    };

    trigger.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('click', handleClickOutside);

    return () => {
      trigger.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('click', handleClickOutside);
    };
  }, [triggerRef]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          style={{ top: position.y, left: position.x }}
          className="fixed z-50 w-48 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl"
        >
          {items.map((item, idx) => (
            <button
              key={idx}
              onClick={() => {
                item.onClick();
                setVisible(false);
              }}
              className={`w-full flex items-center gap-2 px-3 py-2 text-left text-xs font-semibold ${
                item.danger 
                  ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30' 
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {item.icon && <span className="w-4 h-4">{item.icon}</span>}
              {item.label}
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// ----------------------------------------------------
// 6. Cards & Containers (Premium Glassmorphism)
// ----------------------------------------------------
export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => {
  const { palette } = useTheme();

  return (
    <motion.div
      whileHover={onClick ? { scale: 1.01, y: -2 } : undefined}
      onClick={onClick}
      className={`relative p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 bg-white/70 dark:bg-slate-900/50 backdrop-blur-md shadow-lg shadow-slate-100/10 dark:shadow-none hover:shadow-xl hover:border-slate-300 dark:hover:border-slate-800 transition-all ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${palette.gradientFrom} ${palette.gradientTo} rounded-t-2xl`} />
      {children}
    </motion.div>
  );
};

// ----------------------------------------------------
// 7. Notification Center Slide-over
// ----------------------------------------------------
export interface Notification {
  id: string;
  title: string;
  body: string;
  type: 'info' | 'warning' | 'success';
  timestamp: string;
}

export const NotificationCenter: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  notifications: Notification[];
  onClear: () => void;
}> = ({ isOpen, onClose, notifications, onClear }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-50 bg-slate-950/20 dark:bg-slate-950/40 backdrop-blur-xs" onClick={onClose} />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-sm bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl p-6 flex flex-col"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                <h3 className="font-bold text-lg">Notifications</h3>
              </div>
              <div className="flex gap-2">
                {notifications.length > 0 && (
                  <button onClick={onClear} className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                    Clear All
                  </button>
                )}
                <button onClick={onClose} className="p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto pt-4 space-y-3">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-slate-400 text-sm">
                  <Bell className="w-12 h-12 mb-3 stroke-1 opacity-50" />
                  No new notifications.
                </div>
              ) : (
                notifications.map(notif => (
                  <div key={notif.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex items-start gap-3">
                    <span className="mt-0.5 text-blue-500">
                      {notif.type === 'success' ? <Check className="w-4 h-4 text-emerald-500" /> : notif.type === 'warning' ? <AlertTriangle className="w-4 h-4 text-amber-500" /> : <Info className="w-4 h-4 text-blue-500" />}
                    </span>
                    <div className="flex-1">
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">{notif.title}</h4>
                      <p className="text-xs text-slate-500 mt-1">{notif.body}</p>
                      <span className="text-[10px] text-slate-400 block mt-2">{notif.timestamp}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// ----------------------------------------------------
// 8. Interactive SVG Charts Widget
// ----------------------------------------------------
export const ChartWidget: React.FC<{
  title: string;
  data: number[];
  labels: string[];
}> = ({ title, data, labels }) => {
  const { palette } = useTheme();
  const max = Math.max(...data, 1);
  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * 100;
    const y = 80 - (val / max) * 60;
    return `${x},${y}`;
  }).join(' ');

  return (
    <Card>
      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">{title}</h3>
      <div className="h-32 w-full relative">
        <svg className="w-full h-full" viewBox="0 0 100 80" preserveAspectRatio="none">
          <defs>
            <linearGradient id={`grad-${title}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={`var(--color-primary, #6366f1)`} stopOpacity="0.4" />
              <stop offset="100%" stopColor={`var(--color-primary, #6366f1)`} stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            points={points}
            className={`text-${palette.primary}`}
          />
          <polygon
            fill={`url(#grad-${title})`}
            points={`0,80 ${points} 100,80`}
          />
        </svg>
      </div>
      <div className="flex justify-between mt-3">
        {labels.map((lbl, idx) => (
          <span key={idx} className="text-[10px] font-semibold text-slate-400">{lbl}</span>
        ))}
      </div>
    </Card>
  );
};

// ----------------------------------------------------
// 9. Standard Widget Elements: Dialog, Empty, Error, Loader
// ----------------------------------------------------
export const Dialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, children }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 dark:bg-slate-950/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl relative"
          >
            <button onClick={onClose} className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold mb-4">{title}</h3>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`animate-pulse bg-slate-200 dark:bg-slate-800 rounded-md ${className}`} />
);

export const LoadingState: React.FC = () => (
  <div className="flex items-center justify-center p-12">
    <div className="relative w-10 h-10">
      <div className="absolute inset-0 border-4 border-slate-200 dark:border-slate-800 rounded-full" />
      <div className="absolute inset-0 border-4 border-t-current border-r-transparent border-b-transparent border-l-transparent animate-spin rounded-full text-indigo-600" />
    </div>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center text-center p-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-950/20">
    <Sparkles className="w-12 h-12 text-slate-400 stroke-1 mb-4 animate-bounce" />
    <h3 className="font-bold text-base mb-1">{title}</h3>
    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mb-6">{description}</p>
    {actionLabel && onAction && (
      <Button variant="primary" size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </div>
);

export const ErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 text-center flex flex-col items-center" role="alert">
    <AlertTriangle className="w-10 h-10 text-rose-500 mb-3" />
    <h4 className="font-bold text-sm text-rose-800 dark:text-rose-200 mb-1">Something went wrong</h4>
    <p className="text-xs text-rose-600 dark:text-rose-400 mb-4">{message}</p>
    {onRetry && (
      <Button variant="danger" size="sm" onClick={onRetry}>
        Retry Action
      </Button>
    )}
  </div>
);

// ----------------------------------------------------
// 10. Tabs Component (Sub-Navigation)
// ----------------------------------------------------
export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

export const Tabs: React.FC<{
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
}> = ({ tabs, activeTab, onTabChange }) => (
  <div className="flex gap-1 bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl" role="tablist">
    {tabs.map(tab => (
      <button
        key={tab.id}
        role="tab"
        aria-selected={activeTab === tab.id}
        onClick={() => onTabChange(tab.id)}
        className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
          activeTab === tab.id
            ? 'bg-white dark:bg-slate-800 shadow text-slate-900 dark:text-white'
            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
        }`}
      >
        {tab.icon}
        {tab.label}
        {tab.count !== undefined && (
          <span className={`ml-1 px-1.5 py-0.5 text-[10px] rounded-full font-bold ${
            activeTab === tab.id
              ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
          }`}>
            {tab.count}
          </span>
        )}
      </button>
    ))}
  </div>
);

// ----------------------------------------------------
// 11. Badge Component
// ----------------------------------------------------
export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
}> = ({ children, variant = 'default', size = 'sm' }) => {
  const styles = {
    default: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400',
    success: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
    warning: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
    danger: 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400',
    info: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
  };
  const sizes = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
  };
  return (
    <span className={`inline-flex items-center gap-1 font-bold uppercase tracking-wider rounded-full ${styles[variant]} ${sizes[size]}`}>
      {children}
    </span>
  );
};

// ----------------------------------------------------
// 12. Progress Bar
// ----------------------------------------------------
export const ProgressBar: React.FC<{
  value: number;
  max?: number;
  label?: string;
  showPercent?: boolean;
  size?: 'sm' | 'md';
}> = ({ value, max = 100, label, showPercent = true, size = 'md' }) => {
  const { palette } = useTheme();
  const percent = Math.min(100, Math.round((value / max) * 100));
  const heights = { sm: 'h-1.5', md: 'h-3' };

  return (
    <div className="w-full" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      {(label || showPercent) && (
        <div className="flex justify-between items-center mb-1.5">
          {label && <span className="text-xs font-semibold text-slate-500">{label}</span>}
          {showPercent && <span className="text-xs font-bold text-slate-400">{percent}%</span>}
        </div>
      )}
      <div className={`w-full ${heights[size]} bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden`}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className={`h-full rounded-full bg-gradient-to-r ${palette.gradientFrom} ${palette.gradientTo}`}
        />
      </div>
    </div>
  );
};

// ----------------------------------------------------
// 13. Pagination
// ----------------------------------------------------
export const PaginationControls: React.FC<{
  page: number;
  totalPages?: number;
  onPageChange: (page: number) => void;
  hasMore?: boolean;
}> = ({ page, totalPages, onPageChange, hasMore }) => (
  <div className="flex items-center justify-center gap-2 py-4" role="navigation" aria-label="Pagination">
    <button
      onClick={() => onPageChange(page - 1)}
      disabled={page <= 1}
      className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      aria-label="Previous page"
    >
      ← Previous
    </button>
    <span className="px-3 py-1.5 text-xs font-bold text-slate-500">
      Page {page}{totalPages ? ` of ${totalPages}` : ''}
    </span>
    <button
      onClick={() => onPageChange(page + 1)}
      disabled={totalPages ? page >= totalPages : !hasMore}
      className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      aria-label="Next page"
    >
      Next →
    </button>
  </div>
);

// ----------------------------------------------------
// 14. SearchBar
// ----------------------------------------------------
export const SearchBar: React.FC<{
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
}> = ({ value, onChange, placeholder = 'Search...', onSubmit }) => (
  <div className="relative">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
    <input
      type="search"
      value={value}
      onChange={e => onChange(e.target.value)}
      onKeyDown={e => e.key === 'Enter' && onSubmit?.()}
      placeholder={placeholder}
      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-900 dark:text-slate-100 placeholder-slate-400"
      aria-label={placeholder}
    />
  </div>
);

// ----------------------------------------------------
// 15. Confirm Dialog (Destructive Actions)
// ----------------------------------------------------
export const ConfirmDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'danger' | 'primary';
}> = ({ isOpen, onClose, onConfirm, title, description, confirmLabel = 'Confirm', variant = 'danger' }) => (
  <Dialog isOpen={isOpen} onClose={onClose} title={title}>
    <p className="text-sm text-slate-500 mb-6">{description}</p>
    <div className="flex gap-3 justify-end">
      <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
      <Button variant={variant === 'danger' ? 'danger' : 'primary'} size="sm" onClick={() => { onConfirm(); onClose(); }}>
        {confirmLabel}
      </Button>
    </div>
  </Dialog>
);

// ----------------------------------------------------
// 16. DataTable
// ----------------------------------------------------
export interface DataTableColumn<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  onRowClick,
  emptyMessage = 'No data available',
}: {
  columns: DataTableColumn<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}) {
  if (data.length === 0) {
    return <EmptyState title="No Data" description={emptyMessage} />;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table className="w-full text-sm" role="table">
        <thead>
          <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
            {columns.map(col => (
              <th
                key={col.key}
                className={`px-4 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-${col.align || 'left'}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={idx}
              onClick={() => onRowClick?.(row)}
              className={`border-b border-slate-100 dark:border-slate-800/50 transition-colors ${
                onRowClick ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/30' : ''
              }`}
            >
              {columns.map(col => (
                <td key={col.key} className={`px-4 py-3 text-${col.align || 'left'}`}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ----------------------------------------------------
// 17. Tooltip
// ----------------------------------------------------
export const Tooltip: React.FC<{
  content: string;
  children: React.ReactNode;
}> = ({ content, children }) => (
  <span className="relative group inline-flex">
    {children}
    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 text-[10px] font-semibold rounded-md bg-slate-900 dark:bg-slate-700 text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-lg z-50"
      role="tooltip"
    >
      {content}
    </span>
  </span>
);

// ----------------------------------------------------
// 18. Stat Card (Analytics Dashboard)
// ----------------------------------------------------
export const StatCard: React.FC<{
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: { value: number; label: string };
  className?: string;
}> = ({ label, value, icon, trend, className = '' }) => (
  <Card className={`flex items-center gap-4 ${className}`}>
    {icon && (
      <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-500">
        {icon}
      </div>
    )}
    <div className="flex-1">
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
      <p className="text-2xl font-black mt-0.5">{value}</p>
      {trend && (
        <p className={`text-xs font-bold mt-1 ${trend.value >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
          {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% {trend.label}
        </p>
      )}
    </div>
  </Card>
);

// ----------------------------------------------------
// 19. Select Dropdown
// ----------------------------------------------------
export const Select: React.FC<{
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
}> = ({ value, onChange, options, placeholder, className = '' }) => (
  <select
    value={value}
    onChange={e => onChange(e.target.value)}
    className={`px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${className}`}
    aria-label={placeholder}
  >
    {placeholder && <option value="">{placeholder}</option>}
    {options.map(opt => (
      <option key={opt.value} value={opt.value}>{opt.label}</option>
    ))}
  </select>
);

