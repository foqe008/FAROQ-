
import React, { useState, useEffect } from 'react';
import { db } from './services/db';
import { User } from './types';
import { APP_NAME, APP_LOGO } from './constants';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import AccountManager from './components/AccountManager';
import TransactionManager from './components/TransactionManager';
import ExchangeManager from './components/ExchangeManager';
import AccountStatement from './components/AccountStatement';
import ExchangeReport from './components/ExchangeReport';
import Reports from './components/Reports';
import SubFundManager from './components/SubFundManager';
import RemittanceManager from './components/RemittanceManager';
import AICounselor from './components/AICounselor';
import Settings from './components/Settings';
import SystemManagement from './components/SystemManagement';
import Login from './components/Login';
import { Sun, Moon } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [refresh, setRefresh] = useState(0);
  const [darkMode, setDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true);
      await db.init();
      const settings = await db.getSettings();
      if (settings.darkMode) {
        setDarkMode(true);
        document.body.classList.add('dark');
      }
      const saved = localStorage.getItem('farooq_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        setUser(parsed);
      }
      setIsLoading(false);
    };
    initialize();
  }, []);

  const handleLogout = async () => {
    setUser(null);
    localStorage.removeItem('farooq_session');
  };

  const toggleDarkMode = async () => {
    const newVal = !darkMode;
    setDarkMode(newVal);
    if (newVal) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    const settings = await db.getSettings();
    await db.saveSettings({ ...settings, darkMode: newVal });
  };

  const triggerRefresh = () => setRefresh(prev => prev + 1);

  if (isLoading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 transition-colors duration-500" dir="rtl">
        <div className="bg-white rounded-3xl p-4 shadow-xl border border-slate-100 max-w-[200px] mb-6 animate-pulse">
          <img src={APP_LOGO} alt="الفاروق للخدمات المالية" className="w-full h-auto object-contain max-h-16" />
        </div>
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-600 rounded-full animate-spin mb-4" />
        <p className="font-black text-emerald-800 dark:text-emerald-200 animate-pulse tracking-widest text-xs uppercase">جاري الاتصال بالسحابة الآمنة...</p>
      </div>
    );
  }

  if (!user) return <Login onLogin={(u) => { setUser(u); localStorage.setItem('farooq_session', JSON.stringify(u)); }} />;

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard key={refresh} user={user} />;
      case 'transactions': return <TransactionManager key={refresh} user={user} onUpdate={triggerRefresh} />;
      case 'exchange_op': return <ExchangeManager key={refresh} user={user} onUpdate={triggerRefresh} />;
      case 'remittances': return <RemittanceManager key={refresh} user={user} onUpdate={triggerRefresh} />;
      case 'ledger': return <AccountStatement key={refresh} currentUser={user} onUpdate={triggerRefresh} />;
      case 'accounts': return <AccountManager key={refresh} currentUser={user} onUpdate={triggerRefresh} />;
      case 'sub_funds': return <SubFundManager key={refresh} user={user} onUpdate={triggerRefresh} />;
      case 'reports': return <Reports key={refresh} />;
      case 'exchange_log': return <ExchangeReport key={refresh} user={user} onUpdate={triggerRefresh} />;
      case 'ai': return <AICounselor key={refresh} />;
      case 'settings': return <Settings key={refresh} onUpdate={triggerRefresh} currentUser={user} />;
      case 'security': return <SystemManagement key={refresh} />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-[#f8f9fb] dark:bg-[#020617] font-tajawal text-slate-900 dark:text-slate-100 overflow-hidden transition-colors duration-300 print:bg-white" dir="rtl">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} user={user} onLogout={handleLogout} />
      <main className="flex-1 flex flex-col min-w-0 h-full relative">
        <header className="shrink-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-100 dark:border-slate-800 px-6 py-2.5 flex justify-between items-center no-print transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl p-1 shadow-sm border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-center">
              <img src={APP_LOGO} alt="الفاروق" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-sm md:text-base font-black text-slate-800 dark:text-white tracking-tight leading-none">{APP_NAME}</h1>
              <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Al-Farooq Financial Services</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={toggleDarkMode}
              className="p-2 bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:bg-emerald-50 dark:hover:bg-slate-700 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-xl transition-all shadow-sm flex items-center justify-center border border-slate-100 dark:border-slate-700"
              title={darkMode ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الليلي'}
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="items-center gap-2 flex">
              <div className="text-left">
                <p className="text-[8px] font-black text-emerald-600 dark:text-emerald-400 uppercase leading-none">{user.role}</p>
                <p className="text-xs font-black text-slate-800 dark:text-slate-200 mt-0.5">{user.username}</p>
              </div>
              <div className="w-8 h-8 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 dark:text-slate-500 border border-white dark:border-slate-700 shadow-sm">
                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 max-w-[1700px] mx-auto w-full @container">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;
