
import React from 'react';
import { UI } from '../constants';
import { 
  LayoutDashboard, Users, ArrowLeftRight, FileText, Settings as SettingsIcon, Bot, LogOut, Sparkles, History, RefreshCw 
} from 'lucide-react';

interface Props {
  activeTab: string;
  setActiveTab: (t: string) => void;
  onLogout: () => void;
}

const Sidebar: React.FC<Props> = ({ activeTab, setActiveTab, onLogout }) => {
  const menu = [
    { id: 'dashboard', label: UI.DASHBOARD, icon: LayoutDashboard },
    { id: 'transactions', label: UI.TRANSACTIONS, icon: ArrowLeftRight },
    { id: 'exchange_op', label: 'عمليات الصيرفة', icon: RefreshCw },
    { id: 'ledger', label: UI.LEDGER, icon: FileText },
    { id: 'exchange_log', label: UI.EXCHANGE_LOG, icon: History },
    { id: 'accounts', label: UI.ACCOUNTS_USERS, icon: Users },
    { id: 'ai', label: UI.AI_ADVISOR, icon: Bot, highlight: true },
    { id: 'settings', label: UI.SETTINGS, icon: SettingsIcon },
  ];

  return (
    <nav className="w-72 bg-white border-l border-slate-100 flex flex-col h-screen shrink-0 shadow-sm z-20">
      <div className="p-8 pb-4">
        <div className="bg-emerald-900 rounded-2xl p-4 flex items-center gap-3 border border-emerald-800 shadow-xl shadow-emerald-900/20">
           <div className="p-2 bg-emerald-700 text-emerald-100 rounded-lg"><Sparkles size={20} /></div>
           <div><p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Enterprise Pro</p><p className="text-sm font-bold text-white">الفاروق للمحاسبة</p></div>
        </div>
      </div>
      <div className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {menu.map(item => (
          <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-6 py-4 rounded-2xl transition-all duration-300 group ${activeTab === item.id ? 'bg-emerald-900 text-white shadow-xl shadow-emerald-900/20 translate-x-[-4px]' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>
            <item.icon size={20} className={activeTab === item.id ? 'text-emerald-400' : 'text-slate-400 group-hover:text-emerald-600'} />
            <span className={`text-sm font-bold ${item.highlight ? 'flex items-center gap-2' : ''}`}>{item.label}{item.highlight && <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />}</span>
          </button>
        ))}
      </div>
      <div className="p-6 border-t border-slate-50">
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-6 py-4 rounded-2xl text-rose-500 hover:bg-rose-50 transition-all font-black text-sm"><LogOut size={20} /><span>{UI.LOGOUT}</span></button>
      </div>
    </nav>
  );
};

export default Sidebar;
