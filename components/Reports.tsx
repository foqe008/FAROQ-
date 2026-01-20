
import React, { useState, useMemo } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType } from '../types';
import { UI, MAIN_BOX_ID } from '../constants';
import { Printer, FileText, Filter, Calendar, TrendingUp } from 'lucide-react';

const Reports: React.FC = () => {
  const [accountId, setAccountId] = useState(MAIN_BOX_ID);
  const [currency, setCurrency] = useState(Currency.IQD);
  const accounts = db.getAccounts();
  const txs = db.getTransactions();

  const filteredTxs = useMemo(() => {
    return txs.filter(t => t.accountId === accountId && t.currency === currency)
              .sort((a, b) => a.createdAt - b.createdAt);
  }, [txs, accountId, currency]);

  const summary = useMemo(() => {
    let running = 0;
    return filteredTxs.map(t => {
      let debit = 0, credit = 0;
      if (t.type === TransactionType.RECEIPT || t.type === TransactionType.OPENING) {
        credit = t.amount;
        running += t.amount;
      } else if (t.type === TransactionType.PAYMENT) {
        debit = t.amount;
        running -= t.amount;
      }
      return { ...t, debit, credit, running };
    });
  }, [filteredTxs]);

  const totalBalance = db.getAccountBalance(accountId, currency);

  return (
    <div className="animate-fadeIn space-y-8 print:p-0 print:bg-white">
      <div className="no-print bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex flex-wrap items-end gap-6">
        <div className="flex-1 min-w-[250px] space-y-2">
           <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">الحساب المعني</label>
           <select 
             className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-sm"
             value={accountId}
             onChange={e => setAccountId(e.target.value)}
           >
             {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
           </select>
        </div>
        <div className="space-y-2">
           <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">العملة</label>
           <div className="flex gap-2">
             {[Currency.IQD, Currency.USD, Currency.EUR].map(c => (
               <button 
                 key={c}
                 onClick={() => setCurrency(c)}
                 className={`px-6 py-4 rounded-2xl font-black text-xs transition-all ${currency === c ? 'bg-emerald-900 text-white shadow-lg shadow-emerald-900/20' : 'bg-slate-50 text-slate-400'}`}
               >
                 {c}
               </button>
             ))}
           </div>
        </div>
        <button onClick={() => window.print()} className="bg-slate-900 text-white p-5 rounded-2xl hover:bg-black transition-all shadow-xl active:scale-95">
          <Printer size={24} />
        </button>
      </div>

      <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden min-h-[600px]">
        <div className="bg-slate-900 text-white p-12 flex justify-between items-center">
          <div>
            <div className="flex items-center gap-3 mb-2 opacity-60">
               <FileText size={18} />
               <span className="text-[10px] font-black uppercase tracking-[0.4em]">Statement of Account</span>
            </div>
            <h2 className="text-5xl font-black">{accounts.find(a => a.id === accountId)?.name}</h2>
          </div>
          <div className="text-left">
            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2">الرصيد النهائي ({currency})</p>
            <h3 className="text-5xl font-black">{new Intl.NumberFormat('en-US').format(Math.abs(totalBalance))}</h3>
            <p className="text-xs font-bold text-slate-400 mt-2">{totalBalance >= 0 ? 'رصيد دائن' : 'رصيد مدين'}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100">
                <th className="px-8 py-6 w-20"># القيد</th>
                <th className="px-8 py-6 w-32">التاريخ</th>
                <th className="px-8 py-6">البيان</th>
                <th className="px-8 py-6 text-center text-rose-600 bg-rose-50/20">مدين (-)</th>
                <th className="px-8 py-6 text-center text-emerald-600 bg-emerald-50/20">دائن (+)</th>
                <th className="px-8 py-6 text-center font-black">الرصيد التراكمي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
              {summary.length === 0 ? (
                <tr><td colSpan={6} className="py-32 text-center text-slate-300 italic">لا توجد حركات مسجلة لهذا الحساب</td></tr>
              ) : (
                summary.map(row => (
                  <tr key={row.id} className="hover:bg-slate-50/50">
                    <td className="px-8 py-6 text-xs text-slate-300 font-black">{row.seqId}</td>
                    <td className="px-8 py-6 text-xs whitespace-nowrap">{row.date}</td>
                    <td className="px-8 py-6 font-black">{row.description}</td>
                    <td className="px-8 py-6 text-center text-rose-600">{row.debit > 0 ? new Intl.NumberFormat('en-US').format(row.debit) : '-'}</td>
                    <td className="px-8 py-6 text-center text-emerald-600">{row.credit > 0 ? new Intl.NumberFormat('en-US').format(row.credit) : '-'}</td>
                    <td className="px-8 py-6 text-center bg-slate-50/50 font-black text-slate-900">{new Intl.NumberFormat('en-US').format(Math.abs(row.running))}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;
