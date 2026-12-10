
import React, { useState, useMemo } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User, Account, TransactionStatus } from '../types';
import { UI, MAIN_BOX_ID, GENERAL_EXPENSE_ID } from '../constants';
import { 
  ArrowDownCircle, 
  ArrowUpCircle, 
  CheckCircle, 
  ArrowLeftRight,
  ArrowRightLeft, 
  Wallet, 
  Calendar,
  Info,
  CreditCard
} from 'lucide-react';
import AmountInput from './AmountInput';
import { useToast } from './Toast';

interface Props {
  user: User;
  onUpdate: () => void;
}

const TransactionManager: React.FC<Props> = ({ user, onUpdate }) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'RECEIPT' | 'PAYMENT' | 'TRANSFER' | 'EXPENSE'>('RECEIPT');
  const type = activeTab === 'EXPENSE' ? TransactionType.PAYMENT : activeTab as any as TransactionType;
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  
  const [form, setForm] = useState({
    accountId: '',
    destAccountId: '',
    amount: '', 
    currency: Currency.IQD,
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  React.useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const accs = await db.getAccounts();
      setAccounts(accs);
      
      const myBox = accs.find(a => a.type === 'EMPLOYEE_BOX' && a.linkedUserId === user.id);
      const defaultId = user.role === 'ADMIN' ? MAIN_BOX_ID : (myBox?.id || MAIN_BOX_ID);
      
      setForm(prev => ({ ...prev, accountId: defaultId }));
      setLoading(false);
    };
    fetchData();
  }, [user.id]);

  const baseAccounts = useMemo(() => {
    let list: Account[] = [];
    if (activeTab === 'RECEIPT') {
      list = accounts.filter(a => a.type === 'CASH_BOX' || a.type === 'PROFIT');
    } else if (activeTab === 'PAYMENT' || activeTab === 'EXPENSE') {
      list = accounts.filter(a => a.type === 'CASH_BOX' || a.type === 'CUSTOMER');
    } else if (activeTab === 'TRANSFER') {
      list = accounts.filter(a => a.type === 'CUSTOMER' || a.type === 'EMPLOYEE_BOX');
    } else {
      list = accounts.filter(a => a.type === 'CASH_BOX');
    }

    if (user.role === 'USER') {
      return list.filter(a => a.type === 'EMPLOYEE_BOX' && a.linkedUserId === user.id);
    }
    return list;
  }, [accounts, activeTab, user.role, user.id]);

  React.useEffect(() => {
    if (baseAccounts.length > 0) {
      const isStillValid = baseAccounts.some(a => a.id === form.accountId);
      if (!isStillValid) {
        setForm(prev => ({ ...prev, accountId: baseAccounts[0].id }));
      }
    }
    
    setForm(prev => ({ 
      ...prev, 
      destAccountId: activeTab === 'EXPENSE' ? GENERAL_EXPENSE_ID : '' 
    }));
  }, [activeTab, baseAccounts]); 

  const targetAccounts = useMemo(() => {
    if (activeTab === 'EXPENSE') return [];

    const baseAcc = accounts.find(a => a.id === form.accountId);
    if (!baseAcc) return [];

    if (activeTab === 'TRANSFER') {
      if (baseAcc.type === 'EMPLOYEE_BOX') {
        return accounts.filter(a => a.id === MAIN_BOX_ID);
      }
      return accounts.filter(a => a.type === 'CUSTOMER' && a.id !== form.accountId);
    }

    if (activeTab === 'RECEIPT') {
      if (baseAcc.type === 'CASH_BOX') {
        return accounts.filter(a => a.type === 'CUSTOMER' || a.type === 'PROFIT');
      }
      if (baseAcc.type === 'PROFIT') {
        return accounts.filter(a => a.type === 'CUSTOMER');
      }
    }

    if (activeTab === 'PAYMENT') {
      if (baseAcc.type === 'CASH_BOX') {
        return accounts.filter(a => a.type === 'CUSTOMER' || a.type === 'EXPENSE');
      }
      if (baseAcc.type === 'CUSTOMER') {
        return accounts.filter(a => a.type === 'EXPENSE');
      }
    }

    return [];
  }, [activeTab, accounts, form.accountId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount.replace(/,/g, '')) || 0;
    if (amount <= 0) return showToast("يرجى إدخال مبلغ صحيح", 'error');
    if (!form.destAccountId) return showToast("يرجى اختيار الطرف المقابل", 'error');

    const sourceAcc = accounts.find(a => a.id === form.accountId);
    if (user.role === 'USER' && sourceAcc?.type === 'EMPLOYEE_BOX') {
      const isOutgoing = type === TransactionType.PAYMENT || type === TransactionType.TRANSFER;
      if (isOutgoing) {
        const balance = await db.getAccountBalance(form.accountId, form.currency);
        if (balance < amount) {
          return showToast(`عذراً، رصيدك الحالي (${new Intl.NumberFormat().format(balance)} ${form.currency}) لا يكفي لإتمام هذه العملية.`, 'error');
        }
      }
    }

    await db.addTransaction({
      date: form.date,
      type: type,
      accountId: form.accountId,
      relatedAccountId: form.destAccountId,
      amount: amount,
      currency: form.currency,
      description: form.description || UI.TX_TYPES[type],
      createdBy: user.username
    });

    onUpdate();
    setForm(prev => ({ ...prev, amount: '', description: '' }));
    showToast("تم تثبيت العملية المالية في السجلات");
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center animate-pulse">
         <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4" />
         <p className="text-slate-400 font-black text-xs uppercase tracking-widest">جاري تحميل البيانات...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-fadeIn pb-4">
      {/* Tab Selector */}
      <div className="flex p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 backdrop-blur-md no-print transition-colors">
        {[TransactionType.RECEIPT, TransactionType.PAYMENT, 'EXPENSE', TransactionType.TRANSFER].map(t => (
          <button 
            key={t} 
            type="button"
            onClick={() => setActiveTab(t as any)} 
            className={`flex-1 py-2.5 rounded-lg font-black text-[10px] flex flex-row items-center justify-center gap-2 transition-all ${
              activeTab === t 
                ? 'bg-white dark:bg-slate-900 text-emerald-950 dark:text-emerald-400 shadow-md' 
                : 'text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300'
            }`}
          >
            {t === TransactionType.RECEIPT && <ArrowDownCircle size={14} className="text-emerald-600"/>}
            {t === TransactionType.PAYMENT && <ArrowUpCircle size={14} className="text-rose-600"/>}
            {t === 'EXPENSE' && <CreditCard size={14} className="text-violet-600"/>}
            {t === TransactionType.TRANSFER && <ArrowLeftRight size={14} className="text-blue-600"/>}
            {t === 'EXPENSE' ? 'مصاريف عامة' : UI.TX_TYPES[t as TransactionType]}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-[1.5rem] p-6 border border-slate-100 dark:border-slate-800 shadow-xl space-y-4 transition-colors">
        <div className="space-y-4 animate-scaleIn">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 p-3 bg-slate-50/50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 transition-colors">
              <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1 flex items-center gap-1.5">
                <Wallet size={12} className="text-emerald-500" /> الحساب الأساسي
              </label>
              <select className="w-full p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-black text-sm outline-none dark:text-white transition-colors" value={form.accountId} onChange={e => setForm({...form, accountId: e.target.value, destAccountId: ''})}>
                {baseAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5 p-3 bg-slate-50/50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 transition-colors">
              <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1 flex items-center gap-1.5">
                <ArrowLeftRight size={12} className="text-blue-500" /> 
                {activeTab === 'EXPENSE' ? 'نوع المصروف' : 'الطرف المقابل'}
              </label>
              <select 
                className={`w-full p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-black text-sm outline-none dark:text-white transition-colors ${activeTab === 'EXPENSE' ? 'opacity-50 pointer-events-none' : ''}`} 
                value={form.destAccountId} 
                onChange={e => setForm({...form, destAccountId: e.target.value})}
              >
                {activeTab === 'EXPENSE' ? (
                  <option value={GENERAL_EXPENSE_ID}>مصاريف عامة (المكتب)</option>
                ) : (
                  <>
                    <option value="">-- اختر الحساب من القائمة --</option>
                    {targetAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="bg-slate-900 dark:bg-slate-950 rounded-[1.5rem] p-4 flex flex-col md:flex-row items-center gap-6 transition-colors">
             <div className="flex-1 w-full space-y-1.5">
                <div className="flex justify-between items-center px-4">
                  <label className="text-[9px] font-black text-slate-500 uppercase">المبلغ النقدي</label>
                  {activeTab === 'TRANSFER' && user.role === 'USER' && (
                    <button 
                      type="button"
                      onClick={async () => {
                        const bal = await db.getAccountBalance(form.accountId, form.currency);
                        setForm(prev => ({ ...prev, amount: bal.toString() }));
                        showToast(`تم إدراج كامل الرصيد: ${new Intl.NumberFormat().format(bal)}`);
                      }}
                      className="text-[9px] font-black text-blue-400 hover:text-white transition-colors flex items-center gap-1"
                    >
                      <ArrowRightLeft size={10} /> تصفير الصندوق
                    </button>
                  )}
                </div>
                <AmountInput 
                  className={`w-full p-4 rounded-xl font-black text-3xl text-center shadow-lg border-none ${
                    type === TransactionType.RECEIPT ? 'bg-emerald-500 text-emerald-950' :
                    type === TransactionType.PAYMENT ? 'bg-rose-500 text-rose-950' :
                    'bg-blue-500 text-blue-950'
                  }`}
                  value={form.amount} 
                  onChange={v => setForm({...form, amount: v})} 
                  placeholder="0.00" 
                />
             </div>
             <div className="w-full md:w-36 space-y-1.5">
                <label className="text-[9px] font-black text-slate-500 uppercase block text-center">العملة</label>
                <div className="flex gap-1 p-1 bg-white/5 rounded-lg border border-white/10">
                  {Object.values(Currency).map(c => (
                    <button key={c} type="button" onClick={() => setForm({...form, currency: c})} className={`flex-1 py-2 rounded text-[9px] font-black transition-all ${form.currency === c ? 'bg-white text-slate-900' : 'text-slate-500'}`}>{c}</button>
                  ))}
                </div>
             </div>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-[1.5rem] p-4 border border-slate-100 dark:border-slate-800 space-y-3 transition-colors">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase px-1">الملاحظات والبيان</label>
              <input className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-bold text-sm outline-none dark:text-white transition-colors" placeholder="البيان..." value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase px-1 flex items-center gap-1.5"><Calendar size={12} className="text-emerald-500" /> التاريخ المالي</label>
              <input type="date" className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-black text-sm outline-none dark:text-white transition-colors" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
            </div>
          </div>
        </div>

        <button type="submit" className="w-full bg-emerald-950 dark:bg-emerald-900 text-white py-4 rounded-[1.2rem] font-black text-lg flex items-center justify-center gap-3 hover:bg-black transition-all active:scale-95 shadow-xl shadow-emerald-900/10 dark:shadow-none">
          <CheckCircle size={24} /> 
          تثبيت القيد المالي
        </button>
      </form>
    </div>
  );
};

export default TransactionManager;
