
import React, { useState } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User } from '../types';
import { UI, MAIN_BOX_ID } from '../constants';
import { 
  ArrowDownCircle, 
  ArrowUpCircle, 
  CheckCircle, 
  ArrowLeftRight, 
  Wallet, 
  Calendar,
  Info
} from 'lucide-react';
import AmountInput from './AmountInput';

interface Props {
  user: User;
  onUpdate: () => void;
}

const TransactionManager: React.FC<Props> = ({ user, onUpdate }) => {
  const [type, setType] = useState<TransactionType>(TransactionType.RECEIPT);
  const accounts = db.getAccounts();

  const [form, setForm] = useState({
    accountId: MAIN_BOX_ID,
    destAccountId: '',
    amount: '', 
    currency: Currency.IQD,
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount.replace(/,/g, '')) || 0;
    if (amount <= 0) return alert("يرجى إدخال مبلغ صحيح");

    const targetAcc = form.accountId === MAIN_BOX_ID ? form.destAccountId : form.accountId;
    
    if (type === TransactionType.TRANSFER) {
      if (!form.destAccountId) return alert("يرجى اختيار الحساب المستلم");
      db.addTransaction({
        date: form.date,
        type: TransactionType.TRANSFER,
        accountId: form.accountId,
        relatedAccountId: form.destAccountId,
        amount: amount,
        currency: form.currency,
        description: form.description || `تحويل داخلي`,
        createdBy: user.username
      });
    } else {
      if (!targetAcc) return alert("يرجى اختيار حساب العميل");
      db.addTransaction({
        date: form.date,
        type: type,
        accountId: MAIN_BOX_ID,
        relatedAccountId: targetAcc,
        amount: amount,
        currency: form.currency,
        description: form.description || UI.TX_TYPES[type],
        createdBy: user.username
      });
    }

    onUpdate();
    setForm(prev => ({ ...prev, amount: '', description: '' }));
    alert("تم تثبيت العملية المالية في السجلات");
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn pb-24">
      {/* Tab Selector */}
      <div className="flex p-1.5 bg-slate-200/50 rounded-[2.2rem] border border-slate-200 backdrop-blur-md no-print">
        {[TransactionType.RECEIPT, TransactionType.PAYMENT, TransactionType.TRANSFER].map(t => (
          <button 
            key={t} 
            type="button"
            onClick={() => setType(t)} 
            className={`flex-1 py-4 rounded-[1.6rem] font-black text-xs flex flex-col items-center gap-1.5 transition-all duration-500 ${
              type === t 
                ? 'bg-white text-emerald-950 shadow-xl shadow-emerald-900/10 scale-[1.02] translate-y-[-2px]' 
                : 'text-slate-500 hover:text-emerald-700'
            }`}
          >
            {t === TransactionType.RECEIPT && <ArrowDownCircle size={18} className="text-emerald-600"/>}
            {t === TransactionType.PAYMENT && <ArrowUpCircle size={18} className="text-rose-600"/>}
            {t === TransactionType.TRANSFER && <ArrowLeftRight size={18} className="text-blue-600"/>}
            {UI.TX_TYPES[t]}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-[3.5rem] p-8 md:p-14 border border-slate-100 shadow-2xl space-y-12">
        <div className="space-y-12 animate-scaleIn">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-4 p-8 bg-slate-50/50 rounded-[2.5rem] border border-slate-100">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-2 flex items-center gap-2">
                <Wallet size={16} className="text-emerald-500" /> الحساب الأساسي
              </label>
              <select className="w-full p-6 bg-white border border-slate-200 rounded-3xl font-black text-lg outline-none appearance-none" value={form.accountId} onChange={e => setForm({...form, accountId: e.target.value})}>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div className="space-y-4 p-8 bg-slate-50/50 rounded-[2.5rem] border border-slate-100">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-2 flex items-center gap-2">
                <ArrowLeftRight size={16} className="text-blue-500" /> الطرف المقابل
              </label>
              <select className="w-full p-6 bg-white border border-slate-200 rounded-3xl font-black text-lg outline-none appearance-none" value={form.destAccountId} onChange={e => setForm({...form, destAccountId: e.target.value})}>
                <option value="">-- اختر الحساب من القائمة --</option>
                {accounts.filter(a => a.id !== (type === TransactionType.TRANSFER ? form.accountId : MAIN_BOX_ID)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>

          <div className="bg-slate-900 rounded-[3rem] p-10 flex flex-col md:flex-row items-center gap-10">
             <div className="flex-1 w-full space-y-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] block text-center">المبلغ النقدي</label>
                <AmountInput 
                  className={`w-full p-8 rounded-[2rem] font-black text-5xl shadow-2xl transition-all border-none ${
                    type === TransactionType.RECEIPT ? 'bg-emerald-500 text-emerald-950' :
                    type === TransactionType.PAYMENT ? 'bg-rose-500 text-rose-950' :
                    'bg-blue-500 text-blue-950'
                  }`}
                  value={form.amount} 
                  onChange={v => setForm({...form, amount: v})} 
                  placeholder="0.00" 
                />
             </div>
             <div className="w-full md:w-64 space-y-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] block text-center">العملة</label>
                <div className="grid grid-cols-3 gap-2 p-2 bg-white/5 rounded-2xl border border-white/10">
                  {Object.values(Currency).map(c => (
                    <button key={c} type="button" onClick={() => setForm({...form, currency: c})} className={`py-4 rounded-xl text-[10px] font-black transition-all ${form.currency === c ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-500 hover:text-white'}`}>{c}</button>
                  ))}
                </div>
             </div>
          </div>
        </div>

        <div className="bg-slate-50 rounded-[3rem] p-10 border border-slate-100 space-y-8">
          <div className="flex items-center gap-3 mb-2">
            <Info size={18} className="text-slate-400" />
            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">تفاصيل إضافية</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">ملاحظات / البيان</label>
              <input className="w-full p-6 bg-white border border-slate-200 rounded-[2rem] font-bold text-lg outline-none focus:border-emerald-500 shadow-sm" placeholder="اكتب بياناً واضحاً للعملية..." value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
            </div>
            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4 flex items-center gap-2"><Calendar size={16} className="text-emerald-500" /> التاريخ المالي</label>
              <input type="date" className="w-full p-6 bg-white border border-slate-200 rounded-[2rem] font-black text-lg outline-none cursor-pointer shadow-sm" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
            </div>
          </div>
        </div>

        <button type="submit" className="w-full bg-emerald-950 text-white py-11 rounded-[3.5rem] font-black text-3xl flex items-center justify-center gap-8 hover:bg-black transition-all shadow-2xl active:scale-95 group">
          <CheckCircle className="group-hover:rotate-12 transition-transform duration-300" size={48} /> 
          تثبيت القيد المالي
        </button>
      </form>
    </div>
  );
};

export default TransactionManager;
