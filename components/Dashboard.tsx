
import React, { useMemo, useState, useEffect } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User, Transaction, Remittance, Account } from '../types';
import { MAIN_BOX_ID, GENERAL_INCOME_ID, GENERAL_EXPENSE_ID } from '../constants';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Landmark, 
  ShieldCheck, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Plus, 
  X,
  CheckCircle2
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { where, limit } from 'firebase/firestore';
import AmountInput from './AmountInput';
import { useToast } from './Toast';

interface DashboardProps {
  user: User;
}

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const { showToast } = useToast();
  const [netCur, setNetCur] = useState<Currency>(Currency.USD);
  const [showQuickModal, setShowQuickModal] = useState<'RECEIPT' | 'PAYMENT' | null>(null);
  const [quickForm, setQuickForm] = useState({ amount: '', currency: Currency.IQD, description: '' });
  const [loading, setLoading] = useState(true);

  const isAdmin = user.role === 'ADMIN';

  const [balances, setBalances] = useState({ IQD: 0, USD: 0, EUR: 0 });
  const [netWorth, setNetWorth] = useState(0);
  const [txs, setTxs] = useState<Transaction[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const accounts = await db.getAccounts();
        
        // Find user's specific box if it exists
        const myBox = accounts.find(a => a.linkedUserId === user.id);
        
        const accs = accounts.filter(a => {
          if (isAdmin) {
            return a.type === 'CASH_BOX' || a.type === 'EMPLOYEE_BOX';
          }
          // Non-admin sees their own box and the main box (but balance might be partial based on rules)
          return a.id === myBox?.id || a.id === MAIN_BOX_ID;
        });

        const bTotals = { IQD: 0, USD: 0, EUR: 0 };
        for (const box of accs) {
          try {
            // NOTE: For non-admins, getAccountBalances for MAIN_BOX_ID will return partial results
            // because of Firestore rules on Transaction list operations.
            const b = await db.getAccountBalances(box.id);
            bTotals.IQD += b.IQD;
            bTotals.USD += b.USD;
            bTotals.EUR += b.EUR;
          } catch (e) {
            console.warn(`Could not get balance for ${box.name}`, e);
          }
        }
        setBalances(bTotals);

        if (isAdmin) {
          const nw = await db.getNetWorth(netCur);
          setNetWorth(nw);
        }

        // Fetch transactions with proper filtering for non-admins to satisfy firestore rules
        let txConstraints: any[] = [limit(20)];
        if (!isAdmin) {
          txConstraints.push(where('createdBy', '==', user.username));
        }
        
        const filteredTxs = await db.getTransactions(txConstraints);
        setTxs(filteredTxs.slice(0, 6));
      } catch (error) {
        console.error("Dashboard data load error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, isAdmin, netCur]);

  const chartData = [
    { name: 'دينار', value: balances.IQD / 1000, color: '#10b981' },
    { name: 'دولار', value: balances.USD, color: '#0ea5e9' },
    { name: 'يورو', value: balances.EUR, color: '#8b5cf6' }
  ];

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(quickForm.amount.replace(/,/g, '')) || 0;
    if (amt <= 0) return showToast("يرجى إدخال مبلغ صحيح", 'error');

    if (showQuickModal === 'RECEIPT') {
      await db.addTransaction({
        date: new Date().toISOString().split('T')[0],
        type: TransactionType.RECEIPT,
        accountId: MAIN_BOX_ID,
        relatedAccountId: GENERAL_INCOME_ID,
        amount: amt,
        currency: quickForm.currency,
        description: quickForm.description || "قبض مباشر (إيراد)",
        createdBy: user.username || 'ADMIN'
      });
    } else {
      await db.addTransaction({
        date: new Date().toISOString().split('T')[0],
        type: TransactionType.PAYMENT,
        accountId: MAIN_BOX_ID,
        relatedAccountId: GENERAL_EXPENSE_ID,
        amount: amt,
        currency: quickForm.currency,
        description: quickForm.description || "صرف مباشر (مصروف)",
        createdBy: user.username || 'ADMIN'
      });
    }

    setShowQuickModal(null);
    setQuickForm({ amount: '', currency: Currency.IQD, description: '' });
    window.location.reload(); 
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="bg-slate-100 dark:bg-slate-800 h-40 rounded-[2rem]" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-100 dark:bg-slate-800 h-24 rounded-[1.5rem]" />
          <div className="bg-slate-100 dark:bg-slate-800 h-24 rounded-[1.5rem]" />
          <div className="bg-slate-100 dark:bg-slate-800 h-24 rounded-[1.5rem]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Top Header Stats - Only for Admin */}
      {isAdmin && (
        <div className="bg-emerald-950 dark:bg-emerald-900/40 rounded-[2rem] p-6 text-white relative overflow-hidden shadow-xl border border-white/5">
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
            <div>
              <p className="text-emerald-400 dark:text-emerald-300 font-black text-[10px] uppercase tracking-widest mb-1">إجمالي السيولة المقومة</p>
              <div className="flex items-baseline gap-3">
                <h2 className="text-4xl font-black">{new Intl.NumberFormat('en-US').format(Math.round(netWorth))}</h2>
                <select 
                  className="bg-emerald-800 dark:bg-emerald-700/50 text-white border-none rounded-lg px-3 py-1 font-black text-xs outline-none"
                  value={netCur}
                  onChange={e => setNetCur(e.target.value as Currency)}
                >
                  {Object.values(Currency).map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <p className="text-emerald-500/60 dark:text-emerald-400/40 text-[9px] mt-2 font-bold">بناءً على أسعار الشراء الحالية في الإعدادات</p>
            </div>
            
            {/* Quick Actions Card */}
            <div className="bg-white/5 backdrop-blur-xl p-5 rounded-[1.5rem] border border-white/10 flex flex-col gap-3 min-w-[250px]">
              <p className="text-[9px] font-black text-emerald-300 uppercase tracking-widest text-center border-b border-white/10 pb-2 mb-1">العمليات المباشرة للصندوق</p>
              <div className="grid grid-cols-2 gap-3">
                 <button 
                   onClick={() => setShowQuickModal('RECEIPT')}
                   className="flex flex-col items-center gap-1.5 p-3 bg-emerald-500 text-emerald-950 rounded-2xl font-black text-[10px] hover:bg-white transition-all shadow-lg active:scale-95"
                 >
                   <ArrowDownCircle size={20} /> قبض مباشر
                 </button>
                 <button 
                   onClick={() => setShowQuickModal('PAYMENT')}
                   className="flex flex-col items-center gap-1.5 p-3 bg-rose-500 text-rose-950 rounded-2xl font-black text-[10px] hover:bg-white transition-all shadow-lg active:scale-95"
                 >
                   <ArrowUpCircle size={20} /> صرف مباشر
                 </button>
              </div>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl -mr-20 -mt-20" />
        </div>
      )}

      {/* Quick Action Modal */}
      {showQuickModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl animate-scaleIn border border-white/20 dark:border-slate-800 flex flex-col max-h-[90vh] transition-colors">
            <div className="p-5 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  {showQuickModal === 'RECEIPT' ? 'قبض مباشر' : 'صرف مباشر'}
                </h3>
                <p className="text-[7px] font-bold text-slate-400 dark:text-slate-500 mt-0.5 uppercase tracking-widest leading-none">Instant Transaction</p>
              </div>
              <button onClick={() => setShowQuickModal(null)} className="p-2 bg-slate-50 dark:bg-slate-800 rounded-full text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 hover:text-rose-600 dark:hover:text-rose-400 transition-all"><X size={18}/></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 pt-4">
              <form onSubmit={handleQuickSubmit} className="space-y-4">
                <div className="space-y-1.5">
                   <label className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-4 block text-center">المبلغ</label>
                   <AmountInput 
                     autoFocus
                     className={`w-full p-4 rounded-xl font-black text-3xl text-center shadow-inner border-none transition-colors ${
                       showQuickModal === 'RECEIPT' 
                         ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' 
                         : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400'
                     }`}
                     value={quickForm.amount}
                     onChange={v => setQuickForm({...quickForm, amount: v})}
                     placeholder="0.00"
                   />
                </div>

                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 transition-colors">
                  {Object.values(Currency).map(c => (
                    <button 
                      key={c} 
                      type="button" 
                      onClick={() => setQuickForm({...quickForm, currency: c})} 
                      className={`py-2 rounded-lg text-[9px] font-black transition-all ${quickForm.currency === c ? 'bg-white dark:bg-slate-700 text-emerald-900 dark:text-white shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[8px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">البيان</label>
                  <input 
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 dark:text-white border border-slate-100 dark:border-slate-800 rounded-xl font-bold text-sm outline-none focus:border-emerald-500/50 transition-colors"
                    placeholder="ملاحظات..."
                    value={quickForm.description}
                    onChange={e => setQuickForm({...quickForm, description: e.target.value})}
                  />
                </div>

                <button 
                  type="submit"
                  className={`w-full py-4 rounded-xl font-black text-lg flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-all ${
                    showQuickModal === 'RECEIPT' ? 'bg-emerald-900 dark:bg-emerald-700 text-white shadow-emerald-900/20' : 'bg-rose-900 dark:bg-rose-700 text-white shadow-rose-900/20'
                  }`}
                >
                  <CheckCircle2 size={24} /> تأكيد العملية
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Main Stats Cards - Now for everyone */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 shadow-sm relative group overflow-hidden transition-colors">
          <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1">الدينار العراقي</p>
          <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{new Intl.NumberFormat('ar-IQ').format(balances.IQD)}</h3>
          <div className="mt-2 flex items-center gap-1.5 text-[9px] font-black text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 w-fit px-2 py-0.5 rounded-full">
            <TrendingUp size={10} /> {isAdmin ? 'إجمالي السيولة' : 'رصيد صندوقك'}
          </div>
          <Landmark className="absolute -right-2 -bottom-2 text-emerald-50 dark:text-emerald-500/10 opacity-40 dark:opacity-20 group-hover:scale-110 transition-transform" size={70} />
        </div>
        
        <div className="bg-white dark:bg-slate-900 p-5 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 shadow-sm relative group overflow-hidden transition-colors">
          <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1">الدولار الأمريكي</p>
          <h3 className="text-2xl font-black text-sky-600 dark:text-sky-400">${new Intl.NumberFormat('en-US').format(balances.USD)}</h3>
          <div className="mt-2 flex items-center gap-1.5 text-[9px] font-black text-sky-500 bg-sky-50 dark:bg-sky-500/10 w-fit px-2 py-0.5 rounded-full">
            <TrendingUp size={10} /> {isAdmin ? 'إجمالي السيولة' : 'رصيد صندوقك'}
          </div>
          <ShieldCheck className="absolute -right-2 -bottom-2 text-sky-50 dark:text-sky-500/10 opacity-40 dark:opacity-20 group-hover:scale-110 transition-transform" size={70} />
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 shadow-sm relative group overflow-hidden transition-colors">
          <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1">اليورو الأوروبي</p>
          <h3 className="text-2xl font-black text-violet-600 dark:text-violet-400">€{new Intl.NumberFormat('en-US').format(balances.EUR)}</h3>
          <div className="mt-2 flex items-center gap-1.5 text-[9px] font-black text-violet-500 bg-violet-50 dark:bg-violet-500/10 w-fit px-2 py-0.5 rounded-full">
            <TrendingUp size={10} /> {isAdmin ? 'إجمالي السيولة' : 'رصيد صندوقك'}
          </div>
          <Activity className="absolute -right-2 -bottom-2 text-violet-50 dark:text-violet-500/10 opacity-40 dark:opacity-20 group-hover:scale-110 transition-transform" size={70} />
        </div>
      </div>
 
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {isAdmin && (
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
            <div className="flex justify-between items-center mb-6">
              <h4 className="text-lg font-black flex items-center gap-2 dark:text-white"><Activity className="text-emerald-500" size={20} /> تحليل الأرصدة</h4>
              <span className="text-[9px] font-black text-slate-300 dark:text-slate-500 uppercase">مقارنة السيولة المتوفرة</span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: '#64748b' }} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(248, 250, 252, 0.05)' }} 
                    contentStyle={{ 
                      borderRadius: '15px', 
                      border: 'none', 
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      color: 'white'
                    }} 
                  />
                  <Bar dataKey="value" radius={[10, 10, 10, 10]} barSize={40}>
                    {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
 
        <div className={`${isAdmin ? 'lg:col-span-1' : 'lg:col-span-3'} bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col transition-colors`}>
          <h4 className="text-lg font-black mb-4 shrink-0 dark:text-white">أحدث القيود والمناقلات</h4>
          <div className="space-y-2 overflow-y-auto pr-1">
            {txs.map(tx => (
              <div key={tx.id} className="flex items-center gap-3 p-3 bg-slate-50/50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center font-black text-[10px] ${tx.amount > 0 ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400'}`}>
                  {tx.amount > 0 ? '+' : '-'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-black text-slate-800 dark:text-slate-200 truncate">{tx.description}</p>
                  <p className="text-[8px] font-bold text-slate-400 dark:text-slate-500 mt-0.5">{tx.date}</p>
                </div>
                <div className="text-left font-black text-[11px] shrink-0 dark:text-white">
                  {new Intl.NumberFormat('en-US').format(Math.abs(tx.amount))}
                  <span className="text-[9px] text-slate-400 dark:text-slate-500 mr-1">{tx.currency}</span>
                </div>
              </div>
            ))}
            {txs.length === 0 && <div className="text-center py-10 text-slate-300 dark:text-slate-600 italic text-xs">لا توجد حركات مؤخراً</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
