
import React, { useState, useMemo } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User, Transaction } from '../types';
import { MAIN_BOX_ID, UI } from '../constants';
import { Trash2, Search, Calendar, Landmark, Printer, Download, FileText, TrendingUp, TrendingDown, ArrowLeftRight, Edit2, X, Save, Eye, EyeOff } from 'lucide-react';
import AmountInput from './AmountInput';

interface Props {
  currentUser: User;
  onUpdate: () => void;
}

const AccountStatement: React.FC<Props> = ({ currentUser, onUpdate }) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const accounts = db.getAccounts();
  const settings = db.getSettings();
  const today = new Date().toISOString().split('T')[0];
  
  const [selectedId, setSelectedId] = useState(MAIN_BOX_ID);
  const [currency, setCurrency] = useState<Currency | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  
  // التحكم المحلي في إظهار اسم المحاسب في الكشف
  const [showAccountant, setShowAccountant] = useState(settings.showAccountantName);

  // حالة التعديل
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editForm, setEditForm] = useState({ amount: '', date: '', description: '' });

  const txs = useMemo(() => {
    const all = db.getTransactions();
    let balance = 0;
    
    const filtered = all.filter(t => {
      const matchAccount = (t.accountId === selectedId || t.relatedAccountId === selectedId);
      const matchCurrency = currency === 'ALL' ? true : (t.currency === currency);
      const matchSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          t.seqId.toString().includes(searchTerm);
      const matchDateFrom = dateFrom ? t.date >= dateFrom : true;
      const matchDateTo = dateTo ? t.date <= dateTo : true;
      return matchAccount && matchCurrency && matchSearch && matchDateFrom && matchDateTo;
    }).sort((a, b) => a.createdAt - b.createdAt);

    return filtered.map(t => {
      let debit = 0, credit = 0;
      const isBox = selectedId === MAIN_BOX_ID || accounts.find(a => a.id === selectedId)?.type === 'CASH_BOX';
      const isPrimary = t.accountId === selectedId;
      const isRelated = t.relatedAccountId === selectedId;

      if (isBox) {
        if (isPrimary) {
          if (t.type === TransactionType.RECEIPT || t.type === TransactionType.OPENING) credit = t.amount;
          else if (t.type === TransactionType.PAYMENT || t.type === TransactionType.TRANSFER) debit = t.amount;
          else if (t.type === TransactionType.EXCHANGE) {
            if (t.description.includes('ناتج')) credit = t.amount;
            else debit = t.amount;
          }
        } else if (isRelated && t.type === TransactionType.TRANSFER) {
          credit = t.amount;
        }
      } else {
        if (t.type === TransactionType.OPENING && isPrimary) credit = t.amount;
        else if (t.type === TransactionType.RECEIPT) { if (isRelated) credit = t.amount; else debit = t.amount; }
        else if (t.type === TransactionType.PAYMENT) { if (isRelated) debit = t.amount; else credit = t.amount; }
        else if (t.type === TransactionType.TRANSFER) { if (isRelated) credit = t.amount; else debit = t.amount; }
        else if (t.type === TransactionType.EXCHANGE && isPrimary) {
          if (t.description.includes('ناتج')) debit = t.amount; else credit = t.amount;
        }
      }
      
      balance += (credit - debit);
      return { ...t, debit, credit, balance };
    });
  }, [selectedId, currency, searchTerm, dateFrom, dateTo, onUpdate, accounts]);

  const stats = useMemo(() => {
    return txs.reduce((acc, t) => {
      acc.totalDebit += t.debit;
      acc.totalCredit += t.credit;
      return acc;
    }, { totalDebit: 0, totalCredit: 0 });
  }, [txs]);

  const accountInfo = accounts.find(a => a.id === selectedId);

  const handleStartEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setEditForm({
      amount: tx.amount.toString(),
      date: tx.date,
      description: tx.description
    });
  };

  const handleSaveEdit = () => {
    if (!editingTx) return;
    const amount = parseFloat(editForm.amount);
    if (isNaN(amount) || amount <= 0) return alert("يرجى إدخال مبلغ صحيح");
    
    db.updateTransaction(editingTx.id, {
      amount: amount,
      date: editForm.date,
      description: editForm.description
    });

    setEditingTx(null);
    onUpdate();
    alert(UI.EDIT_SUCCESS);
  };

  const handleDelete = (id: string) => {
    if (confirm(UI.DELETE_CONFIRM)) {
      db.deleteTransaction(id);
      onUpdate();
    }
  };

  const toggleShowAccountant = () => {
    const newVal = !showAccountant;
    setShowAccountant(newVal);
    // تحديث الإعدادات العامة أيضاً للمزامنة
    db.saveSettings({ ...settings, showAccountantName: newVal });
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header with Print Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 no-print">
        <div>
          <h2 className="text-3xl font-black text-slate-800 flex items-center gap-3">
            <FileText className="text-emerald-600" /> كشف الحساب التفصيلي
          </h2>
          <p className="text-slate-400 font-bold mt-1">عرض وتحليل كافة الحركات المالية للحساب</p>
        </div>
        <div className="flex gap-3">
           <button 
             onClick={toggleShowAccountant} 
             title={showAccountant ? "إخفاء اسم المحاسب" : "إظهار اسم المحاسب"}
             className={`p-4 rounded-2xl border transition-all flex items-center gap-2 font-black text-xs ${showAccountant ? 'bg-blue-50 border-blue-100 text-blue-600' : 'bg-slate-50 border-slate-100 text-slate-400'}`}
           >
             {showAccountant ? <Eye size={18} /> : <EyeOff size={18} />}
             {showAccountant ? 'اسم المحاسب: ظاهر' : 'اسم المحاسب: مخفي'}
           </button>
           <button onClick={() => window.print()} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2 font-black text-xs">
             <Printer size={18} /> طباعة الكشف
           </button>
           <button className="bg-emerald-900 text-white p-4 rounded-2xl shadow-xl shadow-emerald-900/20 flex items-center gap-2 font-black text-xs hover:bg-black transition-all">
             <Download size={18} /> تصدير PDF
           </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm no-print space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="space-y-2 lg:col-span-2">
            <label className="text-[10px] font-black text-slate-400 px-2 uppercase tracking-widest">اختر الحساب</label>
            <select className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm outline-none focus:ring-2 focus:ring-emerald-500/20" value={selectedId} onChange={e => setSelectedId(e.target.value)}>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 px-2 uppercase tracking-widest">العملة</label>
            <select className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm outline-none focus:ring-2 focus:ring-emerald-500/20" value={currency} onChange={e => setCurrency(e.target.value as any)}>
              <option value="ALL">كافة العملات</option>
              {Object.values(Currency).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 px-2 uppercase tracking-widest">من تاريخ</label>
            <input type="date" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-sm outline-none" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 px-2 uppercase tracking-widest">إلى تاريخ</label>
            <input type="date" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-sm outline-none" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>
        </div>
        <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
            <input className="w-full pr-12 pl-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-sm outline-none focus:border-emerald-500" placeholder="بحث في البيان، رقم القيد، أو ملاحظات الموظف..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* Ledger Display */}
      <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-xl overflow-hidden">
        <div className="bg-slate-900 text-white p-12 flex flex-col lg:flex-row justify-between items-center gap-10">
          <div className="flex items-center gap-8">
            <div className="w-20 h-20 bg-emerald-700 rounded-3xl flex items-center justify-center shadow-2xl shadow-emerald-900/50 rotate-3">
              <Landmark size={40} />
            </div>
            <div>
              <p className="text-emerald-400 text-[10px] font-black uppercase tracking-[0.3em] mb-1">Financial Data Repository</p>
              <h2 className="text-4xl font-black tracking-tight">{accountInfo?.name}</h2>
              <div className="flex gap-4 mt-3">
                <span className="text-[10px] bg-white/10 px-3 py-1 rounded-full font-bold">من: {dateFrom}</span>
                <span className="text-[10px] bg-white/10 px-3 py-1 rounded-full font-bold">إلى: {dateTo}</span>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 w-full lg:w-auto">
            {currency === 'ALL' ? (
              Object.values(Currency).map(cur => (
                <div key={cur} className="bg-white/5 backdrop-blur-md p-6 rounded-[2rem] border border-white/10 text-center">
                  <p className="text-[10px] font-black text-emerald-400 uppercase mb-1">{cur}</p>
                  <p className="text-xl font-black">{new Intl.NumberFormat('en-US').format(db.getAccountBalance(selectedId, cur))}</p>
                </div>
              ))
            ) : (
              <div className="col-span-3 bg-emerald-600 p-8 rounded-[2.5rem] shadow-2xl shadow-emerald-900/20 text-center min-w-[300px]">
                <p className="text-[10px] font-black text-emerald-100 uppercase mb-2 tracking-widest">الرصيد النهائي الحالي ({currency})</p>
                <p className="text-5xl font-black">{new Intl.NumberFormat('en-US').format(db.getAccountBalance(selectedId, currency as Currency))}</p>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase border-b border-slate-100">
                <th className="px-8 py-6 w-20">Seq</th>
                <th className="px-8 py-6 w-32">التاريخ</th>
                <th className="px-8 py-6">البيان / تفاصيل القيد</th>
                {currency === 'ALL' && <th className="px-8 py-6 text-center">العملة</th>}
                <th className="px-8 py-6 text-center text-rose-600 bg-rose-50/20">عليه (-)</th>
                <th className="px-8 py-6 text-center text-emerald-600 bg-emerald-50/20">له (+)</th>
                {currency !== 'ALL' && <th className="px-8 py-6 text-center text-slate-900">الرصيد</th>}
                <th className="px-8 py-6 text-center no-print">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm font-bold">
              {txs.length === 0 ? (
                <tr><td colSpan={10} className="py-40 text-center">
                  <div className="flex flex-col items-center gap-4 text-slate-200">
                    <Search size={64} />
                    <p className="italic text-slate-300">لا توجد حركات مالية لعرضها ضمن الفلاتر المحددة</p>
                  </div>
                </td></tr>
              ) : (
                txs.map(row => (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition-all group">
                    <td className="px-8 py-6 text-[10px] text-slate-300 font-black">#{row.seqId}</td>
                    <td className="px-8 py-6 text-xs whitespace-nowrap text-slate-500 font-tajawal">{row.date}</td>
                    <td className="px-8 py-6">
                      <div className="text-slate-800">{row.description}</div>
                      {row.type === TransactionType.EXCHANGE && <div className="text-[9px] text-blue-500 mt-1 uppercase font-black">Currency Exchange Operation</div>}
                    </td>
                    {currency === 'ALL' && <td className="px-8 py-6 text-center">
                      <span className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-black">{row.currency}</span>
                    </td>}
                    <td className="px-8 py-6 text-center text-rose-600 font-tajawal text-base">
                      {row.debit > 0 ? new Intl.NumberFormat('en-US').format(row.debit) : '-'}
                    </td>
                    <td className="px-8 py-6 text-center text-emerald-600 font-tajawal text-base">
                      {row.credit > 0 ? new Intl.NumberFormat('en-US').format(row.credit) : '-'}
                    </td>
                    {currency !== 'ALL' && (
                      <td className={`px-8 py-6 text-center bg-slate-50/50 font-black text-sm ${row.balance < 0 ? 'text-rose-700' : 'text-emerald-900'}`}>
                        {new Intl.NumberFormat('en-US').format(Math.abs(row.balance))}
                        <span className="mr-1 text-[9px]">{row.balance < 0 ? 'عليه' : 'له'}</span>
                      </td>
                    )}
                    <td className="px-8 py-6 text-center no-print">
                       <div className="flex items-center justify-center gap-2">
                         {showAccountant && (
                           <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-1 rounded-md">{row.createdBy}</span>
                         )}
                         {isAdmin && (
                           <>
                            <button onClick={() => handleStartEdit(row)} className="text-blue-400 hover:text-blue-600 transition-all p-2 bg-blue-50 rounded-lg"><Edit2 size={14}/></button>
                            <button onClick={() => handleDelete(row.id)} className="text-rose-300 hover:text-rose-600 transition-all p-2 bg-rose-50 rounded-lg"><Trash2 size={14}/></button>
                           </>
                         )}
                       </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Statistics */}
      {currency !== 'ALL' && txs.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 no-print">
          <div className="bg-rose-50 p-8 rounded-[2.5rem] border border-rose-100 flex justify-between items-center">
            <div>
              <p className="text-[10px] font-black text-rose-400 uppercase mb-1">إجمالي السحب / عليه</p>
              <p className="text-3xl font-black text-rose-700">{new Intl.NumberFormat('en-US').format(stats.totalDebit)}</p>
            </div>
            <TrendingDown size={32} className="text-rose-200" />
          </div>
          <div className="bg-emerald-50 p-8 rounded-[2.5rem] border border-emerald-100 flex justify-between items-center">
            <div>
              <p className="text-[10px] font-black text-emerald-400 uppercase mb-1">إجمالي الإيداع / له</p>
              <p className="text-3xl font-black text-emerald-700">{new Intl.NumberFormat('en-US').format(stats.totalCredit)}</p>
            </div>
            <TrendingUp size={32} className="text-emerald-200" />
          </div>
          <div className="bg-slate-900 p-8 rounded-[2.5rem] shadow-xl flex justify-between items-center">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase mb-1">صافي حركة الفترة</p>
              <p className="text-3xl font-black text-white">{new Intl.NumberFormat('en-US').format(Math.abs(stats.totalCredit - stats.totalDebit))} {stats.totalCredit - stats.totalDebit > 0 ? 'له' : 'عليه'}</p>
            </div>
            <ArrowLeftRight size={32} className="text-slate-700" />
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountStatement;
