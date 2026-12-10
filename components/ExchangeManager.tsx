
import React, { useState, useEffect } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User, Account } from '../types';
import { MAIN_BOX_ID, POSITION_BOX_ID, GENERAL_INCOME_ID, GENERAL_EXPENSE_ID } from '../constants';
import { 
  ShoppingCart, 
  Tag, 
  Zap, 
  Calendar,
  Scale,
  ArrowRightLeft,
  ArrowDownCircle,
  ArrowUpCircle,
  Users,
  Info,
  TrendingUp,
  TrendingDown,
  Coins,
  ArrowRight,
  ChevronDown,
  // Fix: Added missing Landmark import
  Landmark
} from 'lucide-react';
import AmountInput from './AmountInput';
import { useToast } from './Toast';

interface Props {
  user: User;
  onUpdate: () => void;
}

enum ExchangeMode {
  BUY = 'BUY', 
  SELL = 'SELL'
}

const ExchangeManager: React.FC<Props> = ({ user, onUpdate }) => {
  const isAdmin = user.role === 'ADMIN';
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  
  const [mode, setMode] = useState<ExchangeMode>(ExchangeMode.BUY);
  const [isCash, setIsCash] = useState(true);
  
  const houseAccountId = isCash 
    ? (isAdmin ? MAIN_BOX_ID : (accounts.find(a => a.linkedUserId === user.id && a.type === 'EMPLOYEE_BOX')?.id || ''))
    : POSITION_BOX_ID;

  const [form, setForm] = useState({
    customerId: '',
    foreignAmount: '',
    foreignCurrency: Currency.USD,
    rate: '1500',
    localAmount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [s, a] = await Promise.all([db.getSettings(), db.getAccounts()]);
      setSettings(s);
      setAccounts(a);
      setForm(prev => ({ ...prev, rate: s.rates.USD.buy.toString() }));
      setLoading(false);
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (isCash) {
      setForm(prev => ({ ...prev, customerId: '' }));
    } else {
      if (!form.customerId) {
        const firstCust = accounts.find(a => a.type === 'CUSTOMER')?.id || '';
        setForm(prev => ({ ...prev, customerId: firstCust }));
      }
    }
  }, [isCash, accounts]);

  useEffect(() => {
    if (!settings) return;
    const currentRate = mode === ExchangeMode.BUY 
      ? settings.rates[form.foreignCurrency].buy 
      : settings.rates[form.foreignCurrency].sell;
    
    setForm(prev => ({ ...prev, rate: currentRate.toString() }));
  }, [form.foreignCurrency, mode, settings]);

  useEffect(() => {
    const fAmt = parseFloat(form.foreignAmount.replace(/,/g, '')) || 0;
    const rateNum = parseFloat(form.rate.replace(/,/g, '')) || 0;
    
    if (fAmt > 0 && rateNum > 0) {
      const result = fAmt * rateNum;
      setForm(prev => ({ ...prev, localAmount: result.toFixed(0) }));
    } else {
      setForm(prev => ({ ...prev, localAmount: '' }));
    }
  }, [form.foreignAmount, form.rate]);

  const handleExecute = async () => {
    const fAmt = parseFloat(form.foreignAmount.replace(/,/g, '')) || 0;
    const lAmt = parseFloat(form.localAmount.replace(/,/g, '')) || 0;
    const rateNum = parseFloat(form.rate.replace(/,/g, '')) || 0;

    if (fAmt <= 0 || lAmt <= 0) return showToast("يرجى إدخال مبلغ صحيح", 'error');
    if (!isCash && !form.customerId) return showToast("يرجى اختيار حساب الزبون للعملية الآجلة", 'error');

    const sourceAcc = accounts.find(a => a.id === houseAccountId);
    if (user.role === 'USER' && sourceAcc?.type === 'EMPLOYEE_BOX') {
      if (mode === ExchangeMode.SELL) {
        const fBalance = await db.getAccountBalance(houseAccountId, form.foreignCurrency);
        if (fBalance < fAmt) {
          return showToast(`عذراً، رصيدك من عملة (${form.foreignCurrency}) هو (${new Intl.NumberFormat().format(fBalance)}) ولا يكفي للبيع.`, 'error');
        }
      }
      if (mode === ExchangeMode.BUY) {
        const lBalance = await db.getAccountBalance(houseAccountId, Currency.IQD);
        if (lBalance < lAmt) {
          return showToast(`عذراً، رصيدك من (IQD) هو (${new Intl.NumberFormat().format(lBalance)}) ولا يكفي للشراء.`, 'error');
        }
      }
    }

    const targetAccountName = isCash ? "نقدي" : (accounts.find(a => a.id === form.customerId)?.name || "غير معروف");
    const modeLabel = mode === ExchangeMode.BUY ? 'شراء عملة' : 'بيع عملة';
    const finalDesc = `${modeLabel}: ${form.description || `عملية صيرفة (${isCash ? 'نقدي' : 'حساب'}) ${isCash ? '' : `مع ${targetAccountName}`}`}`;

    await db.addTransaction({
      date: form.date,
      type: TransactionType.EXCHANGE,
      accountId: houseAccountId,
      relatedAccountId: isCash ? undefined : form.customerId,
      amount: fAmt,
      currency: form.foreignCurrency,
      exchangeAmount: lAmt,
      exchangeCurrency: Currency.IQD,
      rate: rateNum,
      description: mode === ExchangeMode.BUY ? `(داخل) ${finalDesc}` : `(خارج) ${finalDesc}`,
      createdBy: user.username,
    });

    onUpdate();
    setForm(prev => ({ ...prev, foreignAmount: '', localAmount: '', description: '' }));
    showToast(`تم تنفيذ عملية الصيرفة بنجاح.`);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 animate-pulse bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 transition-colors">
        <div className="w-16 h-16 border-4 border-amber-500/20 border-t-amber-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-400 font-black text-xs uppercase tracking-widest leading-loose">جاري تحميل أسعار الصرف...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-3 animate-fadeIn pb-4">
      {/* Dynamic Header with Modern Switch */}
      <div className="flex flex-row justify-between items-center gap-4 no-print px-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-lg transition-all duration-500 ${mode === ExchangeMode.BUY ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white'}`}>
            {mode === ExchangeMode.BUY ? <ShoppingCart size={24} /> : <Tag size={24} />}
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
              {mode === ExchangeMode.BUY ? 'شراء عملة أجنبية' : 'بيع عملة أجنبية'}
            </h2>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">الصندوق: {accounts.find(a => a.id === houseAccountId)?.name}</p>
          </div>
        </div>

        <div className="flex p-1 bg-slate-200/40 dark:bg-slate-800/40 backdrop-blur-md rounded-xl border border-slate-200 dark:border-slate-700 shadow-inner transition-colors">
          <button 
            onClick={() => setMode(ExchangeMode.BUY)}
            className={`px-6 py-2 rounded-lg font-black text-[10px] flex items-center justify-center gap-2 transition-all ${mode === ExchangeMode.BUY ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-md' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <ArrowDownCircle size={14} /> شراء
          </button>
          <button 
            onClick={() => setMode(ExchangeMode.SELL)}
            className={`px-6 py-2 rounded-lg font-black text-[10px] flex items-center justify-center gap-2 transition-all ${mode === ExchangeMode.SELL ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-md' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <ArrowUpCircle size={14} /> بيع
          </button>
        </div>
      </div>

      {/* Transaction Type Selection */}
      <div className="flex justify-center gap-4 px-4 no-print font-tajawal">
        <button 
          onClick={() => setIsCash(true)}
          className={`px-8 py-3 rounded-2xl font-black text-[11px] border-2 transition-all flex items-center gap-2 ${isCash ? 'bg-slate-900 dark:bg-slate-800 text-white border-slate-900 dark:border-slate-700 shadow-xl' : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'}`}
        >
          <Coins size={16} /> نقدي (قبض/صرف من الصندوق)
        </button>
        <button 
          onClick={() => setIsCash(false)}
          className={`px-8 py-3 rounded-2xl font-black text-[11px] border-2 transition-all flex items-center gap-2 ${!isCash ? 'bg-amber-600 dark:bg-amber-700 text-white border-amber-600 dark:border-amber-700 shadow-xl' : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'}`}
        >
          <Landmark size={16} /> على الحساب (لا يؤثر على النقد)
        </button>
      </div>

      {/* Main Container */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xl overflow-hidden transition-colors">
        {/* Top: Counterparty Selection */}
        <div className="bg-slate-900 dark:bg-black p-4 border-b border-slate-800 dark:border-slate-950">
          <div className="flex items-center gap-4">
             <div className="w-10 h-10 shrink-0 bg-white/10 rounded-xl flex items-center justify-center text-emerald-400 border border-white/10">
                <Users size={20} />
             </div>
             <div className="flex-1">
               <select 
                 disabled={isCash}
                 className={`w-full p-3 bg-white/5 border border-white/10 rounded-xl text-white font-black text-lg outline-none focus:border-emerald-500 transition-all appearance-none cursor-pointer ${isCash ? 'opacity-50 cursor-not-allowed' : ''}`}
                 value={form.customerId}
                 onChange={e => setForm({...form, customerId: e.target.value})}
               >
                 <option value="" className="bg-slate-900 dark:bg-black text-white">
                   {isCash ? "💸 عملية نقدية مباشرة (من الصندوق)" : "👤 اختر حساب الزبون المالي"}
                 </option>
                 {!isCash && accounts.filter(a => a.type === 'CUSTOMER').map(acc => (
                   <option key={acc.id} value={acc.id} className="bg-slate-900 dark:bg-black text-white">{acc.name}</option>
                 ))}
               </select>
             </div>
          </div>
        </div>

        {/* Content Body: Exchange Logic */}
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-center">
            
            {/* 1. Foreign Currency Input Card */}
            <div className={`lg:col-span-4 p-5 rounded-[1.5rem] border-2 space-y-3 transition-all duration-500 ${mode === ExchangeMode.BUY ? 'bg-emerald-50/30 dark:bg-emerald-500/5 border-emerald-100/50 dark:border-emerald-500/10' : 'bg-rose-50/30 dark:bg-rose-500/5 border-rose-100/50 dark:border-rose-500/10'}`}>
              <div className="flex justify-between items-center px-1">
                <div className="flex items-center gap-2">
                   <h4 className="text-[11px] font-black text-slate-800 dark:text-slate-200">المبلغ بالأجنبي</h4>
                </div>
                <div className="flex gap-1 p-1 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg text-[9px] font-black transition-colors">
                  {[Currency.USD, Currency.EUR].map(c => (
                    <button 
                      key={c}
                      type="button"
                      onClick={() => setForm({...form, foreignCurrency: c})}
                      className={`px-3 py-1.5 rounded-md transition-all ${form.foreignCurrency === c ? (mode === ExchangeMode.BUY ? 'bg-emerald-600 text-white shadow-md' : 'bg-rose-600 text-white shadow-md') : 'text-slate-400 dark:text-slate-500'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <AmountInput 
                className={`w-full p-4 bg-white dark:bg-slate-800 border-b-4 rounded-[1.2rem] font-black text-4xl text-center shadow-md outline-none transition-colors ${mode === ExchangeMode.BUY ? 'text-emerald-900 dark:text-emerald-300 border-emerald-500' : 'text-rose-900 dark:text-rose-300 border-rose-500'}`}
                value={form.foreignAmount}
                onChange={v => setForm({...form, foreignAmount: v})}
                placeholder="0.00"
              />
            </div>

            {/* 2. Rate & Flow Indicator */}
            <div className="lg:col-span-3 flex flex-row lg:flex-col items-center justify-center gap-4 py-2">
              <div className="flex-1 w-full space-y-2 px-4 text-center">
                <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block">سعر الصرف</label>
                <AmountInput 
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-center font-black text-2xl text-slate-800 dark:text-white focus:border-amber-500 dark:focus:border-amber-400 outline-none transition-colors" 
                  value={form.rate} 
                  onChange={v => setForm({...form, rate: v})} 
                />
              </div>
              <ArrowRight size={20} className="text-slate-300 dark:text-slate-700 hidden lg:block" />
            </div>

            {/* 3. Local Currency (Result) Card */}
            <div className="lg:col-span-4 p-5 bg-slate-50/50 dark:bg-slate-800/50 rounded-[1.5rem] border border-slate-100 dark:border-slate-700 space-y-3 shadow-inner transition-colors">
               <div className="px-1">
                  <h4 className="text-[11px] font-black text-slate-800 dark:text-slate-200">بالدينار العراقي</h4>
               </div>

               <div className="w-full p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[1.2rem] font-black text-3xl text-slate-900 dark:text-white shadow shadow-slate-200 dark:shadow-black text-center flex items-center justify-center min-h-[70px] transition-colors tabular-nums">
                 {form.localAmount ? new Intl.NumberFormat('en-US').format(parseFloat(form.localAmount)) : '0'}
               </div>
            </div>

          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-3 gap-6 items-end">
            <div className="lg:col-span-2 grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 px-2 uppercase">ملاحظات / البيان</label>
                <input 
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 rounded-2xl font-bold text-sm outline-none transition-colors" 
                  placeholder="البيان..." 
                  value={form.description} 
                  onChange={e => setForm({...form, description: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 px-2 uppercase">التاريخ المالي</label>
                <input 
                  type="date" 
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 rounded-2xl font-black text-sm outline-none cursor-pointer transition-colors" 
                  value={form.date} 
                  onChange={e => setForm({...form, date: e.target.value})} 
                />
              </div>
            </div>

            <button 
              onClick={handleExecute} 
              className={`w-full py-4 rounded-[1.5rem] font-black text-xl flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all ${mode === ExchangeMode.BUY ? 'bg-emerald-900 dark:bg-emerald-800 text-white hover:bg-black' : 'bg-blue-900 dark:bg-blue-800 text-white hover:bg-black'}`}
            >
              <Scale size={24} /> 
              <span>تأكيد التصريف</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/50 p-3 border-t border-slate-100 dark:border-slate-800 text-center transition-colors">
           <p className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">سجلات الصيرفة ترحل تلقائياً لكشف الحساب</p>
        </div>
      </div>
    </div>
  );
};

export default ExchangeManager;
