
import React from 'react';
import { UI, APP_LOGO } from '../constants';
import { User } from '../types';
import { 
  LayoutDashboard, Users, ArrowLeftRight, FileText, Settings as SettingsIcon, Bot, LogOut, Sparkles, History, RefreshCw, Scale, Send, ShieldAlert, BarChart3
} from 'lucide-react';

interface Props {
  activeTab: string;
  setActiveTab: (t: string) => void;
  onLogout: () => void;
  user: User;
}

const Sidebar: React.FC<Props> = ({ activeTab, setActiveTab, onLogout, user }) => {
  const isAdmin = user.role === 'ADMIN';
  
  const menu = [
    { id: 'dashboard', label: UI.DASHBOARD, icon: LayoutDashboard },
    { id: 'transactions', label: UI.TRANSACTIONS, icon: ArrowLeftRight },
    { id: 'exchange_op', label: 'عمليات الصيرفة', icon: RefreshCw },
    { id: 'remittances', label: UI.REMITTANCES, icon: Send },
    { id: 'reports', label: UI.REPORTS, icon: BarChart3, adminOnly: true },
    { id: 'sub_funds', label: 'صناديق الموظفين', icon: Scale },
    { id: 'ledger', label: UI.LEDGER, icon: FileText },
    { id: 'exchange_log', label: UI.EXCHANGE_LOG, icon: History, adminOnly: true },
    { id: 'accounts', label: UI.ACCOUNTS_USERS, icon: Users, adminOnly: true },
    { id: 'ai', label: UI.AI_ADVISOR, icon: Bot, highlight: true },
    { id: 'settings', label: UI.SETTINGS, icon: SettingsIcon, adminOnly: true },
    { id: 'security', label: 'أمن النظام والجلسات', icon: ShieldAlert, adminOnly: true, highlight: true },
  ].filter(item => !item.adminOnly || isAdmin);

  return (
    <nav className="w-64 bg-white dark:bg-slate-900 border-l border-slate-100 dark:border-slate-800 flex flex-col h-screen shrink-0 shadow-sm z-20 no-print transition-colors">
      <div className="p-4 pb-2">
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-2.5 border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3">
           <div className="w-12 h-12 bg-white rounded-xl p-1 shrink-0 shadow-sm border border-slate-100 flex items-center justify-center">
             <img 
               src={APP_LOGO} 
               alt="الفاروق للخدمات المالية" 
               className="w-full h-full object-contain"
             />
           </div>
           <div className="min-w-0 flex-1">
             <div className="flex items-center gap-1.5">
               <span className="text-[8px] font-black bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 rounded uppercase tracking-wider">PRO</span>
               <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest truncate">Financial Services</p>
             </div>
             <p className="text-xs font-black text-slate-900 dark:text-white truncate mt-0.5">الفاروق للمحاسبة</p>
           </div>
        </div>
      </div>
      <div className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {menu.map(item => (
          <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${activeTab === item.id ? 'bg-emerald-900 dark:bg-emerald-800 text-white shadow-xl shadow-emerald-900/20 translate-x-[-4px]' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'}`}>
            <item.icon size={18} className={activeTab === item.id ? 'text-emerald-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'} />
            <span className={`text-xs font-bold ${item.highlight ? 'flex items-center gap-2' : ''}`}>{item.label}{item.highlight && <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />}</span>
          </button>
        ))}
      </div>
      <div className="p-4 border-t border-slate-50 dark:border-slate-800">
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all font-black text-xs"><LogOut size={18} /><span>{UI.LOGOUT}</span></button>
      </div>
    </nav>
  );
};

export default Sidebar;
