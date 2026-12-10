
import React, { useState, useMemo, useEffect } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User, Transaction } from '../types';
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
  ListFilter,
  Trash2
} from 'lucide-react';
import { UI } from '../constants';
import ConfirmModal from './ConfirmModal';

interface Props {
  user: User;
  onUpdate: () => void;
}

const ExchangeReport: React.FC<Props> = ({ user, onUpdate }) => {
  const isAdmin = user.role === 'ADMIN';
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'date' | 'user' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterCurrency, setFilterCurrency] = useState<Currency | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<any>(null);

  const [confirmDelete, setConfirmDelete] = useState<{ isOpen: boolean; op: any | null }>({
    isOpen: false,
    op: null
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [txs, s] = await Promise.all([db.getTransactions(), db.getSettings()]);
      setTransactions(txs);
      setSettings(s);
      setLoading(false);
    };
    fetchData();
  }, [onUpdate]);

  const ops = useMemo(() => {
    const exchangeOps = transactions.filter(t => {
      const isEx = t.type === TransactionType.EXCHANGE;
      if (!isEx) return false;
      if (isAdmin) return true;
      return t.createdBy === user.username;
    });
    
    // Group double-record operations
    const groups = exchangeOps.reduce((acc, t) => {
      if (t.exchangeGroupId) {
        if (!acc[t.exchangeGroupId]) acc[t.exchangeGroupId] = [];
        acc[t.exchangeGroupId].push(t);
      }
      return acc;
    }, {} as Record<string, any[]>);

    const processedGroups = Object.values(groups).map((g: any[]) => {
      const outflow = g.find((t: any) => t.description.includes('(خارج)'));
      const inflow = g.find((t: any) => t.description.includes('(داخل)'));
      const isPurchase = inflow && (inflow.currency === Currency.USD || inflow.currency === Currency.EUR);
      
      const isDeleted = g.some(t => t.status === 'DELETED');
      
      return { 
        outflow, 
        inflow, 
        isPurchase,
        id: inflow?.exchangeGroupId || outflow?.exchangeGroupId || g[0]?.exchangeGroupId || Math.random().toString(), 
        date: inflow?.date || outflow?.date || g[0]?.date || '', 
        user: inflow?.createdBy || outflow?.createdBy || g[0]?.createdBy || '',
        timestamp: inflow?.createdAt || outflow?.createdAt || g[0]?.createdAt || 0,
        isDeleted
      };
    });

    // Handle single-record operations
    const singles = exchangeOps.filter(t => !t.exchangeGroupId && t.exchangeAmount).map(t => {
      const isIn = t.description.includes('داخل');
      // If "In" -> House receives "Amount/Currency", gives "ExchangeAmount/ExchangeCurrency"
      const inflow = isIn ? { amount: t.amount, currency: t.currency } : { amount: t.exchangeAmount, currency: t.exchangeCurrency };
      const outflow = isIn ? { amount: t.exchangeAmount, currency: t.exchangeCurrency } : { amount: t.amount, currency: t.currency };
      const isPurchase = (isIn && (t.currency === Currency.USD || t.currency === Currency.EUR)) || (!isIn && (t.exchangeCurrency === Currency.USD || t.exchangeCurrency === Currency.EUR));
      const isDeleted = t.status === 'DELETED';

      return {
        id: t.id,
        date: t.date,
        user: t.createdBy,
        timestamp: t.createdAt,
        inflow,
        outflow,
        isPurchase,
        isDeleted
      };
    });

    return [...processedGroups, ...singles]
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
  }, [transactions, searchTerm, sortField, sortOrder, filterCurrency]);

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

  const handleDelete = (op: any) => {
    if (!isAdmin) return;
    setConfirmDelete({ isOpen: true, op });
  };

  const executeDelete = async () => {
    const { op } = confirmDelete;
    if (!op) return;
    
    // Handle grouped records
    if (op.inflow?.id && op.inflow.id.startsWith('TX_')) {
      await db.deleteTransaction(op.inflow.id);
    }
    if (op.outflow?.id && op.outflow.id.startsWith('TX_')) {
      await db.deleteTransaction(op.outflow.id);
    }
    // Handle single-record
    if (op.id && op.id.startsWith('TX_')) {
      await db.deleteTransaction(op.id);
    }
    onUpdate();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 animate-pulse bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 transition-colors">
        <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-400 font-black text-xs uppercase tracking-widest leading-loose">جاري استرجاع سجلات الصيرفة...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Header Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 no-print">
        <div className="lg:col-span-2 bg-slate-900 rounded-[2rem] p-6 text-white shadow-xl relative overflow-hidden group">
          <div className="relative z-10 flex flex-col justify-between h-full">
            <p className="text-emerald-400 text-[9px] font-black uppercase tracking-[0.2em] mb-2">سجل عمليات الصيرفة</p>
            <h2 className="text-3xl font-black">{ops.length} <span className="text-xs font-bold opacity-40">عملية تصريف</span></h2>
          </div>
          <RefreshCcw size={80} className="text-white/5 absolute -right-4 -bottom-4 group-hover:rotate-180 transition-all duration-1000" />
        </div>
        
        <div className="bg-white dark:bg-slate-900 p-5 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between transition-colors">
          <p className="text-slate-400 dark:text-slate-500 text-[9px] font-black uppercase mb-1">المشتريات</p>
          <div className="flex items-center gap-2">
             <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center shadow-sm"><TrendingUp size={20}/></div>
             <p className="text-2xl font-black text-slate-800 dark:text-slate-100">{ops.filter(o => o.isPurchase).length}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between transition-colors">
          <p className="text-slate-400 dark:text-slate-500 text-[9px] font-black uppercase mb-1">المبيعات</p>
          <div className="flex items-center gap-2">
             <div className="w-10 h-10 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl flex items-center justify-center shadow-sm"><TrendingDown size={20}/></div>
             <p className="text-2xl font-black text-slate-800 dark:text-slate-100">{ops.filter(o => !o.isPurchase).length}</p>
          </div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-4 no-print transition-colors">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={16} />
          <input 
            type="text" 
            placeholder="البحث..." 
            className="w-full pr-10 pl-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-bold text-xs outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white transition-all"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors">
          <button onClick={() => setFilterCurrency('ALL')} className={`px-4 py-2 rounded-lg text-[9px] font-black transition-all ${filterCurrency === 'ALL' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}>الكل</button>
          {Object.values(Currency).map(c => (
            <button key={c} onClick={() => setFilterCurrency(c)} className={`px-4 py-2 rounded-lg text-[9px] font-black transition-all ${filterCurrency === c ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}>{c}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-lg overflow-hidden min-h-[400px] transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 text-[9px] font-black uppercase text-slate-400 dark:text-slate-500">
                <th className="px-6 py-4 cursor-pointer" onClick={() => toggleSort('date')}>التاريخ {getSortIcon('date')}</th>
                <th className="px-6 py-4">النوع</th>
                <th className="px-6 py-4">المبلغ المخرج</th>
                <th className="px-6 py-4 text-center">التدفق</th>
                <th className="px-6 py-4">المبلغ المدخل</th>
                <th className="px-6 py-4">بواسطة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800 font-bold text-[11px]">
              {ops.map((op: any, idx: number) => (
                <tr key={op.id || `op-${idx}`} className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-all group ${op.isDeleted ? 'opacity-40 grayscale line-through' : ''}`}>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <div className="text-slate-800 dark:text-slate-200">{op.date}</div>
                      <div className="text-[8px] text-slate-300 dark:text-slate-600 font-black">Ref: {op.id?.slice(-8) || ''}</div>
                      {op.isDeleted && (
                         <span className="text-[7px] font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 px-1 py-0.5 rounded w-fit mt-1">حركة محذوفة</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black ${
                      op.isPurchase ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-100 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400'
                    }`}>
                      {op.isPurchase ? 'شراء' : 'بيع'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-rose-600 dark:text-rose-400 font-black">
                      {new Intl.NumberFormat('en-US').format(op.outflow?.amount || 0)}
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 mr-1.5">{op.outflow?.currency}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <ArrowRight size={14} className="text-slate-200 dark:text-slate-700 inline-block group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors" />
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-emerald-600 dark:text-emerald-400 font-black">
                      {new Intl.NumberFormat('en-US').format(op.inflow?.amount || 0)}
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 mr-1.5">{op.inflow?.currency}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-between gap-2">
                       <div className="flex items-center gap-2">
                         <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-600 text-[8px]">{op.user.charAt(0)}</div>
                         <span className="text-[10px] text-slate-600 dark:text-slate-400">{op.user}</span>
                       </div>
                       {isAdmin && !op.isDeleted && (
                         <button onClick={() => handleDelete(op)} className="p-1.5 bg-rose-50 dark:bg-rose-500/10 text-rose-300 dark:text-rose-400 hover:text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900 rounded-lg transition-all">
                           <Trash2 size={12}/>
                         </button>
                       )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ConfirmModal
        isOpen={confirmDelete.isOpen}
        onClose={() => setConfirmDelete({ isOpen: false, op: null })}
        onConfirm={executeDelete}
        title="تأكيد حذف عملية الصرف"
        message={UI.DELETE_CONFIRM}
      />
    </div>
  );
};

export default ExchangeReport;
