
import React, { useState, useEffect } from 'react';
import { db } from './services/db';
import { User } from './types';
import { APP_NAME } from './constants';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import AccountManager from './components/AccountManager';
import TransactionManager from './components/TransactionManager';
import ExchangeManager from './components/ExchangeManager';
import AccountStatement from './components/AccountStatement';
import ExchangeReport from './components/ExchangeReport';
import AICounselor from './components/AICounselor';
import Settings from './components/Settings';
import Login from './components/Login';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    db.init();
    const saved = localStorage.getItem('farooq_session');
    if (saved) setUser(JSON.parse(saved));
  }, []);

  const triggerRefresh = () => setRefresh(prev => prev + 1);

  if (!user) return <Login onLogin={(u) => { setUser(u); localStorage.setItem('farooq_session', JSON.stringify(u)); }} />;

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard key={refresh} />;
      case 'transactions': return <TransactionManager key={refresh} user={user} onUpdate={triggerRefresh} />;
      case 'exchange_op': return <ExchangeManager key={refresh} user={user} onUpdate={triggerRefresh} />;
      case 'ledger': return <AccountStatement key={refresh} currentUser={user} onUpdate={triggerRefresh} />;
      case 'accounts': return <AccountManager key={refresh} currentUser={user} onUpdate={triggerRefresh} />;
      case 'exchange_log': return <ExchangeReport key={refresh} />;
      case 'ai': return <AICounselor key={refresh} />;
      case 'settings': return <Settings key={refresh} onUpdate={triggerRefresh} currentUser={user} />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f8f9fb] font-tajawal text-slate-900" dir="rtl">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onLogout={() => { setUser(null); localStorage.removeItem('farooq_session'); }} />
      <main className="flex-1 overflow-y-auto h-screen relative scroll-smooth">
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-100 px-10 py-5 flex justify-between items-center no-print">
          <div className="flex items-center gap-6">
            <div className="w-12 h-12 bg-emerald-700 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-emerald-900/20">ف</div>
            <div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight">{APP_NAME}</h1>
              <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-0.5">Financial Operations Control</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="h-10 w-px bg-slate-100" />
            <div className="flex items-center gap-4">
              <div className="text-left">
                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest leading-none">{user.role}</p>
                <p className="text-sm font-black text-slate-800 mt-1">{user.username}</p>
              </div>
              <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 border-2 border-white shadow-sm">
                 <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </div>
            </div>
          </div>
        </header>

        <div className="p-10 max-w-[1700px] mx-auto pb-32">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;
