
import React, { useState, useMemo } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType } from '../types';
import { 
  RefreshCcw, 
  Calendar, 
  User as UserIcon, 
  Search, 
  ArrowUpDown, 
  TrendingUp, 
  TrendingDown,
  ArrowRight,
  FileSpreadsheet,
  SortAsc,
  SortDesc,
  ListFilter
} from 'lucide-react';

const ExchangeReport: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'date' | 'user' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterCurrency, setFilterCurrency] = useState<Currency | 'ALL'>('ALL');

  const txs = db.getTransactions();
  const settings = db.getSettings();
  
  const ops = useMemo(() => {
    const groups = txs.reduce((acc, t) => {
      if (t.type === TransactionType.EXCHANGE && t.exchangeGroupId) {
        if (!acc[t.exchangeGroupId]) acc[t.exchangeGroupId] = [];
        acc[t.exchangeGroupId].push(t);
      }
      return acc;
    }, {} as Record<string, any[]>);

    return Object.values(groups).map((g: any[]) => {
      // المنطق الجديد: "خارج" هو ما ندفعه (المباع أو المقابل)، و "داخل" هو ما نستلمه
      const outflow = g.find((t: any) => t.description.includes('(خارج)'));
      const inflow = g.find((t: any) => t.description.includes('(داخل)'));
      
      // تحديد نوع العملية بناءً على ما إذا كانت العملة الأجنبية "داخل" أو "خارج"
      const isPurchase = inflow && (inflow.currency === Currency.USD || inflow.currency === Currency.EUR);
      
      return { 
        outflow, 
        inflow, 
        isPurchase,
        id: inflow?.exchangeGroupId || outflow?.exchangeGroupId, 
        date: inflow?.date || outflow?.date, 
        user: inflow?.createdBy || outflow?.createdBy,
        timestamp: inflow?.createdAt || outflow?.createdAt
      };
    })
    .filter(op => {
      const matchSearch = op.user.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (op.inflow?.currency || '').includes(searchTerm.toUpperCase());
      const matchCurrency = filterCurrency === 'ALL' || 
                            op.inflow?.currency === filterCurrency || 
                            op.outflow?.currency === filterCurrency;
      return matchSearch && matchCurrency;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortField === 'date') comparison = a.timestamp - b.timestamp;
      else if (sortField === 'user') comparison = a.user.localeCompare(b.user);
      else if (sortField === 'amount') comparison = (a.inflow?.amount || 0) - (b.inflow?.amount || 0);
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [txs, searchTerm, sortField, sortOrder, filterCurrency]);

  const toggleSort = (field: 'date' | 'user' | 'amount') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const getSortIcon = (field: 'date' | 'user' | 'amount') => {
    if (sortField !== field) return <ArrowUpDown size={14} className="opacity-30" />;
    return sortOrder === 'asc' ? <SortAsc size={14} /> : <SortDesc size={14} />;
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 no-print">
        <div className="lg:col-span-2 bg-slate-900 rounded-[3rem] p-8 text-white shadow-2xl relative overflow-hidden group">
          <div className="relative z-10 flex flex-col justify-between h-full">
            <p className="text-emerald-400 text-[10px] font-black uppercase tracking-[0.3em] mb-4">سجل عمليات الصيرفة</p>
            <h2 className="text-5xl font-black">{ops.length} <span className="text-lg font-bold opacity-40">عملية تصريف</span></h2>
          </div>
          <RefreshCcw size={120} className="text-white/5 absolute -right-8 -bottom-8 group-hover:rotate-180 transition-all duration-1000" />
        </div>
        
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-between">
          <p className="text-slate-400 text-[10px] font-black uppercase mb-1">إجمالي المشتريات (عمليات)</p>
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shadow-sm"><TrendingUp size={24}/></div>
             <p className="text-3xl font-black text-slate-800">{ops.filter(o => o.isPurchase).length}</p>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-between">
          <p className="text-slate-400 text-[10px] font-black uppercase mb-1">إجمالي المبيعات (عمليات)</p>
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shadow-sm"><TrendingDown size={24}/></div>
             <p className="text-3xl font-black text-slate-800">{ops.filter(o => !o.isPurchase).length}</p>
          </div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex flex-wrap items-center gap-6 no-print">
        <div className="flex-1 min-w-[300px] relative">
          <Search className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
          <input 
            type="text" 
            placeholder="البحث باسم المحاسب أو تفاصيل العملية..." 
            className="w-full pr-14 pl-6 py-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-sm outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          <button onClick={() => setFilterCurrency('ALL')} className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${filterCurrency === 'ALL' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400'}`}>الكل</button>
          {Object.values(Currency).map(c => (
            <button key={c} onClick={() => setFilterCurrency(c)} className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${filterCurrency === c ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400'}`}>{c}</button>
          ))}
        </div>
      </div>

      {/* Ledger */}
      <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-xl overflow-hidden min-h-[500px]">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">
                <th className="px-10 py-8 cursor-pointer" onClick={() => toggleSort('date')}>التاريخ {getSortIcon('date')}</th>
                <th className="px-10 py-8">النوع</th>
                <th className="px-10 py-8">المبلغ المدفوع (خارج)</th>
                <th className="px-10 py-8 text-center">التدفق</th>
                <th className="px-10 py-8">المبلغ المستلم (داخل)</th>
                <th className="px-10 py-8">بواسطة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 font-bold">
              {ops.map((op: any) => (
                <tr key={op.id} className="hover:bg-slate-50/50 transition-all group">
                  <td className="px-10 py-8">
                    <div className="text-sm text-slate-800">{op.date}</div>
                    <div className="text-[9px] text-slate-300 font-black">Ref: {op.id.slice(-8)}</div>
                  </td>
                  <td className="px-10 py-8">
                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-black ${
                      op.isPurchase ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}>
                      {op.isPurchase ? 'شراء' : 'بيع'}
                    </span>
                  </td>
                  <td className="px-10 py-8">
                    <div className="text-rose-600 font-black">
                      {new Intl.NumberFormat('en-US').format(op.outflow?.amount || 0)}
                      <span className="text-[10px] text-slate-400 mr-2">{op.outflow?.currency}</span>
                    </div>
                  </td>
                  <td className="px-10 py-8 text-center">
                    <ArrowRight size={20} className="text-slate-200 inline-block group-hover:text-emerald-500 transition-colors" />
                  </td>
                  <td className="px-10 py-8">
                    <div className="text-emerald-600 font-black">
                      {new Intl.NumberFormat('en-US').format(op.inflow?.amount || 0)}
                      <span className="text-[10px] text-slate-400 mr-2">{op.inflow?.currency}</span>
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 text-[10px]">{op.user.charAt(0)}</div>
                       <span className="text-xs text-slate-600">{op.user}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ExchangeReport;
