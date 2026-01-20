
import React, { useState, useEffect } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User } from '../types';
import { MAIN_BOX_ID } from '../constants';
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
  TrendingDown
} from 'lucide-react';
import AmountInput from './AmountInput';

interface Props {
  user: User;
  onUpdate: () => void;
}

enum ExchangeMode {
  BUY = 'BUY', 
  SELL = 'SELL'
}

const ExchangeManager: React.FC<Props> = ({ user, onUpdate }) => {
  const settings = db.getSettings();
  const accounts = db.getAccounts();
  const [mode, setMode] = useState<ExchangeMode>(ExchangeMode.BUY);
  
  const [form, setForm] = useState({
    customerId: MAIN_BOX_ID,
    foreignAmount: '',
    foreignCurrency: Currency.USD,
    rate: settings.rates.USD.buy.toString(),
    localAmount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    const currentRate = mode === ExchangeMode.BUY 
      ? settings.rates[form.foreignCurrency].buy 
      : settings.rates[form.foreignCurrency].sell;
    
    setForm(prev => ({ ...prev, rate: currentRate.toString() }));
  }, [form.foreignCurrency, mode]);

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

  const handleExecute = () => {
    const fAmt = parseFloat(form.foreignAmount.replace(/,/g, '')) || 0;
    const lAmt = parseFloat(form.localAmount.replace(/,/g, '')) || 0;

    if (fAmt <= 0 || lAmt <= 0) return alert("يرجى إدخال مبلغ صحيح");

    const gId = `EXG_${Date.now()}`;
    const targetAccountName = accounts.find(a => a.id === form.customerId)?.name || "غير معروف";
    
    const modeLabel = mode === ExchangeMode.BUY ? 'شراء عملة' : 'بيع عملة';
    const finalDesc = `${modeLabel}: ${form.description || `عملية صيرفة مع ${targetAccountName}`}`;

    // 1. قيد العملة الأجنبية (تأثير مباشر على الصندوق)
    db.addTransaction({
      date: form.date,
      type: TransactionType.EXCHANGE,
      accountId: MAIN_BOX_ID,
      relatedAccountId: form.customerId === MAIN_BOX_ID ? undefined : form.customerId,
      amount: fAmt,
      currency: form.foreignCurrency,
      description: mode === ExchangeMode.BUY ? `(داخل) ${finalDesc}` : `(خارج) ${finalDesc}`,
      createdBy: user.username,
      exchangeGroupId: gId
    });

    // 2. قيد العملة المحلية (الدينار) - إما في الصندوق أو حساب العميل
    // منطق: الشراء يزيد رصيد العميل بالدينار (داخل)، والبيع يقلل رصيده (خارج)
    db.addTransaction({
      date: form.date,
      type: TransactionType.EXCHANGE,
      accountId: form.customerId, 
      relatedAccountId: MAIN_BOX_ID,
      amount: lAmt,
      currency: Currency.IQD,
      description: mode === ExchangeMode.BUY ? `(داخل) ${finalDesc}` : `(خارج) ${finalDesc}`,
      createdBy: user.username,
      exchangeGroupId: gId
    });

    onUpdate();
    setForm(prev => ({ ...prev, foreignAmount: '', localAmount: '', description: '' }));
    alert(`تم تنفيذ العملية بنجاح وتحديث السجلات المتقابلة.`);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fadeIn pb-24">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 no-print">
        <div className="flex items-center gap-4">
          <div className={`p-4 rounded-3xl shadow-xl transition-all ${mode === ExchangeMode.BUY ? 'bg-emerald-600' : 'bg-blue-600'} text-white`}>
            {mode === ExchangeMode.BUY ? <ShoppingCart size={32} /> : <Tag size={32} />}
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-900">
              {mode === ExchangeMode.BUY ? 'استلام وشراء عملة' : 'بيع وتسليم عملة'}
            </h2>
            <p className="text-slate-400 font-bold">بوابة الصيرفة المتطورة للنظام</p>
          </div>
        </div>

        <div className="flex p-1.5 bg-slate-200/50 rounded-[2.2rem] border border-slate-200 backdrop-blur-md w-full md:w-fit">
          <button 
            onClick={() => setMode(ExchangeMode.BUY)}
            className={`flex-1 md:px-8 py-4 rounded-[1.6rem] font-black text-xs flex items-center justify-center gap-2 transition-all ${mode === ExchangeMode.BUY ? 'bg-white text-emerald-700 shadow-xl scale-[1.05]' : 'text-slate-500 hover:text-emerald-600'}`}
          >
            <ArrowDownCircle size={16} /> شراء (زيادة أجنبي)
          </button>
          <button 
            onClick={() => setMode(ExchangeMode.SELL)}
            className={`flex-1 md:px-8 py-4 rounded-[1.6rem] font-black text-xs flex items-center justify-center gap-2 transition-all ${mode === ExchangeMode.SELL ? 'bg-white text-blue-700 shadow-xl scale-[1.05]' : 'text-slate-500 hover:text-blue-600'}`}
          >
            <ArrowUpCircle size={16} /> بيع (نقص أجنبي)
          </button>
        </div>
      </div>

      <div className="bg-slate-900 rounded-[3rem] p-8 md:p-10 border border-slate-800 shadow-2xl flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl" />
        <div className="flex items-center gap-4 z-10 min-w-fit">
           <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center text-emerald-400 border border-white/10">
              <Users size={32} />
           </div>
           <div>
              <h3 className="text-white font-black text-lg">الطرف المقابل</h3>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Select Counterparty</p>
           </div>
        </div>
        <div className="flex-1 w-full z-10">
          <select 
            className="w-full p-6 bg-white/5 border border-white/10 rounded-[2rem] text-white font-black text-xl outline-none focus:border-emerald-500 transition-all appearance-none cursor-pointer"
            value={form.customerId}
            onChange={e => setForm({...form, customerId: e.target.value})}
          >
            <option value={MAIN_BOX_ID} className="bg-slate-900 text-white">💰 عملية نقدية (الصندوق الرئيسي)</option>
            <optgroup label="حسابات العملاء" className="bg-slate-900 text-emerald-400">
              {accounts.filter(a => a.id !== MAIN_BOX_ID).map(acc => (
                <option key={acc.id} value={acc.id} className="bg-slate-900 text-white">{acc.name}</option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      <div className={`bg-white rounded-[3.5rem] p-8 md:p-14 border border-slate-100 shadow-2xl space-y-12 transition-all border-t-8 ${mode === ExchangeMode.BUY ? 'border-t-emerald-500' : 'border-t-blue-500'}`}>
        <div className="grid grid-cols-1 lg:grid-cols-7 gap-8 items-center">
          <div className={`lg:col-span-3 p-10 rounded-[4rem] border space-y-8 transition-all shadow-inner ${mode === ExchangeMode.BUY ? 'bg-emerald-50/50 border-emerald-100' : 'bg-rose-50/50 border-rose-100'}`}>
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${mode === ExchangeMode.BUY ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                {mode === ExchangeMode.BUY ? <ArrowDownCircle size={28}/> : <ArrowUpCircle size={28}/>}
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-800">1. مبلغ العملة الأجنبية</h4>
                <p className={`text-[10px] font-bold uppercase tracking-widest ${mode === ExchangeMode.BUY ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {mode === ExchangeMode.BUY ? 'زيادة رصيد الصندوق' : 'نقص رصيد الصندوق'}
                </p>
              </div>
            </div>
            <div className="space-y-6">
              <AmountInput 
                className={`w-full p-8 bg-white border-2 rounded-[2.5rem] font-black text-5xl text-center shadow-sm outline-none transition-all ${mode === ExchangeMode.BUY ? 'text-emerald-900 border-emerald-100 focus:border-emerald-400' : 'text-rose-900 border-rose-100 focus:border-rose-400'}`}
                value={form.foreignAmount}
                onChange={v => setForm({...form, foreignAmount: v})}
                placeholder="0.00"
                autoFocus
              />
              <div className="grid grid-cols-2 gap-2 p-1.5 bg-white border border-slate-100 rounded-[2rem]">
                {[Currency.USD, Currency.EUR].map(c => (
                  <button key={c} type="button" onClick={() => setForm({...form, foreignCurrency: c})} className={`py-4 rounded-2xl text-[11px] font-black transition-all ${form.foreignCurrency === c ? (mode === ExchangeMode.BUY ? 'bg-emerald-600 text-white shadow-xl' : 'bg-rose-600 text-white shadow-xl') : 'text-slate-400 hover:bg-slate-50'}`}>{c}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1 flex flex-col items-center justify-center gap-4">
            <div className="bg-amber-100 text-amber-600 p-4 rounded-full shadow-lg border border-amber-200 animate-pulse"><Zap size={24} /></div>
            <div className="space-y-1 text-center">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">السعر</label>
              <AmountInput className="w-32 p-4 bg-white border-2 border-amber-300 rounded-2xl text-center font-black text-2xl text-amber-800 focus:border-amber-500 outline-none" value={form.rate} onChange={v => setForm({...form, rate: v})} />
            </div>
            <ArrowRightLeft className="text-slate-200" size={32} />
          </div>

          <div className="lg:col-span-3 p-10 bg-slate-50 rounded-[4rem] border border-slate-200 space-y-8 shadow-inner">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${mode === ExchangeMode.BUY ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                {/* Fixed missing TrendingUp and TrendingDown imports below */}
                {mode === ExchangeMode.BUY ? <TrendingUp size={28}/> : <TrendingDown size={28}/>}
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-800">2. المقابل بالدينار العراقي</h4>
                <p className={`text-[10px] font-bold uppercase tracking-widest ${mode === ExchangeMode.BUY ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {mode === ExchangeMode.BUY ? 'يُضاف لحساب العميل' : 'يُخصم من حساب العميل'}
                </p>
              </div>
            </div>
            <div className="space-y-6">
              <div className="w-full p-8 bg-white border-2 border-slate-100 rounded-[2.5rem] font-black text-5xl text-slate-900 shadow-sm text-center min-h-[114px] flex items-center justify-center">
                {form.localAmount ? new Intl.NumberFormat('en-US').format(parseFloat(form.localAmount)) : '0'}
              </div>
              <div className="py-4 rounded-2xl text-center text-[10px] font-black bg-white border border-slate-100 text-slate-400 uppercase tracking-widest">العملة المحلية (IQD)</div>
            </div>
          </div>
        </div>

        <button onClick={handleExecute} className={`w-full py-11 rounded-[3.5rem] font-black text-3xl flex items-center justify-center gap-8 shadow-2xl active:scale-95 transition-all group ${mode === ExchangeMode.BUY ? 'bg-emerald-900 hover:bg-black text-white' : 'bg-blue-900 hover:bg-black text-white'}`}>
          <Scale className="group-hover:rotate-12 transition-transform duration-300" size={48} /> تأكيد القيد المزدوج
        </button>

        <div className="bg-slate-50 rounded-[3rem] p-10 border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">بيان العملية</label>
            <input className="w-full p-6 bg-white border border-slate-200 rounded-[2rem] font-bold text-lg outline-none focus:border-slate-500 shadow-sm" placeholder="اختياري: ملاحظات العملية..." value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4 flex items-center gap-2"><Calendar size={16} className="text-slate-400" /> تاريخ القيد</label>
            <input type="date" className="w-full p-6 bg-white border border-slate-200 rounded-[2rem] font-black text-lg outline-none cursor-pointer shadow-sm" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 text-slate-400 bg-slate-50/50 py-6 rounded-3xl border border-dashed border-slate-200">
          <Info size={18} />
          <p className="text-[10px] font-black uppercase tracking-widest">سيتم ترحيل هذه العملية تلقائياً لكشف حساب الصندوق وكشف حساب العميل</p>
        </div>
      </div>
    </div>
  );
};

export default ExchangeManager;
