
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User, Transaction, Account } from '../types';
import { MAIN_BOX_ID, UI, APP_LOGO } from '../constants';
import { Trash2, Search, Calendar, Landmark, Printer, Download, FileText, TrendingUp, TrendingDown, ArrowLeftRight, Edit2, X, Save, Eye, EyeOff, Loader2 } from 'lucide-react';
import AmountInput from './AmountInput';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import ConfirmModal from './ConfirmModal';
import { useToast } from './Toast';

interface Props {
  currentUser: User;
  onUpdate: () => void;
}

const AccountStatement: React.FC<Props> = ({ currentUser, onUpdate }) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const today = new Date().toISOString().split('T')[0];
  
  const [selectedId, setSelectedId] = useState(MAIN_BOX_ID);
  const [currency, setCurrency] = useState<Currency | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [isExporting, setIsExporting] = useState(false);
  
  const [showAccountant, setShowAccountant] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editForm, setEditForm] = useState({ amount: '', date: '', description: '' });

  const [confirmDelete, setConfirmDelete] = useState<{ isOpen: boolean; id: string | null }>({
    isOpen: false,
    id: null
  });

  const statementRef = useRef<HTMLDivElement>(null);

  // States for calculated data
  const [openingBalances, setOpeningBalances] = useState<Record<string, number>>({
    [Currency.IQD]: 0, [Currency.USD]: 0, [Currency.EUR]: 0
  });
  const [txs, setTxs] = useState<any[]>([]);
  const [statsByCurrency, setStatsByCurrency] = useState<Record<string, { debit: number; credit: number }>>({
    [Currency.IQD]: { debit: 0, credit: 0 },
    [Currency.USD]: { debit: 0, credit: 0 },
    [Currency.EUR]: { debit: 0, credit: 0 },
  });

  useEffect(() => {
    const fetchInit = async () => {
      const [accs, s] = await Promise.all([db.getAccounts(), db.getSettings()]);
      setAccounts(accs);
      setSettings(s);
      setShowAccountant(s.showAccountantName);
    };
    fetchInit();
  }, []);

  const getAccountEffect = (t: Transaction, accId: string) => {
    const isP = t.accountId === accId;
    const isR = t.relatedAccountId === accId;
    const effects: Record<string, { d: number; c: number }> = {
      [Currency.IQD]: { d: 0, c: 0 },
      [Currency.USD]: { d: 0, c: 0 },
      [Currency.EUR]: { d: 0, c: 0 },
    };

    const calc = (amt: number, cur: Currency, isPrimary: boolean, isRelated: boolean, type: TransactionType, desc: string) => {
      let d = 0, c = 0;
      if (type === TransactionType.RECEIPT || type === TransactionType.OPENING || type === TransactionType.REMITTANCE) {
        if (amt >= 0) c = amt; else d = Math.abs(amt);
      } else if (type === TransactionType.PAYMENT) {
        if (amt >= 0) d = amt; else c = Math.abs(amt);
      } else if (type === TransactionType.TRANSFER || type === TransactionType.MATCHING) {
        if (isRelated) c = amt; else d = amt;
      } else if (type === TransactionType.EXCHANGE) {
        const isIn = desc.includes('داخل');
        if (isPrimary) { if (isIn) c = amt; else d = amt; }
        if (isRelated) { if (isIn) d = amt; else c = amt; }
      }
      return { d, c };
    };

    const leg1 = calc(t.amount, t.currency, isP, isR, t.type, t.description);
    effects[t.currency].d += leg1.d;
    effects[t.currency].c += leg1.c;

    if (t.type === TransactionType.EXCHANGE && t.exchangeCurrency && t.exchangeAmount) {
      const isIn = t.description.includes('داخل');
      let deb = 0, cre = 0;
      if (isP) { if (isIn) deb = t.exchangeAmount; else cre = t.exchangeAmount; }
      if (isR) { if (isIn) cre = t.exchangeAmount; else deb = t.exchangeAmount; }
      effects[t.exchangeCurrency].d += deb;
      effects[t.exchangeCurrency].c += cre;
    }
    return effects;
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const all = await db.getTransactions();
      setTransactions(all);
      
      const openBal = all.reduce((acc, t) => {
        if (t.status === 'DELETED' || (dateFrom && t.date >= dateFrom)) return acc;
        const effects = getAccountEffect(t, selectedId);
        Object.keys(effects).forEach(cur => {
          acc[cur] += (effects[cur].c - effects[cur].d);
        });
        return acc;
      }, { [Currency.IQD]: 0, [Currency.USD]: 0, [Currency.EUR]: 0 } as Record<string, number>);

      setOpeningBalances(openBal);

      let currentBalance = currency !== 'ALL' ? openBal[currency as Currency] : 0;
      const filtered = all.filter(t => {
        const matchAccount = (t.accountId === selectedId || t.relatedAccountId === selectedId);
        const matchCurrency = currency === 'ALL' ? true : (t.currency === currency || t.exchangeCurrency === currency);
        const matchSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            t.seqId.toString().includes(searchTerm);
        const matchDateFrom = dateFrom ? t.date >= dateFrom : true;
        const matchDateTo = dateTo ? t.date <= dateTo : true;
        return matchAccount && matchCurrency && matchSearch && matchDateFrom && matchDateTo;
      }).sort((a, b) => a.createdAt - b.createdAt);

      const computedTxs = filtered.map(t => {
        const effects = getAccountEffect(t, selectedId);
        const amounts: Record<string, { debit: number; credit: number }> = {
          [Currency.IQD]: { debit: effects[Currency.IQD].d, credit: effects[Currency.IQD].c },
          [Currency.USD]: { debit: effects[Currency.USD].d, credit: effects[Currency.USD].c },
          [Currency.EUR]: { debit: effects[Currency.EUR].d, credit: effects[Currency.EUR].c },
        };
        
        if (currency !== 'ALL' && t.status !== 'DELETED') {
          currentBalance += (amounts[currency as Currency].credit - amounts[currency as Currency].debit);
        }
        return { ...t, amounts, balance: currentBalance };
      });

      setTxs(computedTxs);

      const stats = computedTxs.reduce((acc, t) => {
        if (t.status === 'DELETED') return acc;
        Object.keys(t.amounts).forEach(cur => {
          acc[cur].debit += t.amounts[cur].debit;
          acc[cur].credit += t.amounts[cur].credit;
        });
        return acc;
      }, {
        [Currency.IQD]: { debit: 0, credit: 0 },
        [Currency.USD]: { debit: 0, credit: 0 },
        [Currency.EUR]: { debit: 0, credit: 0 },
      } as Record<string, { debit: number; credit: number }>);

      setStatsByCurrency(stats);
      setLoading(false);
    };
    fetchData();
  }, [selectedId, currency, searchTerm, dateFrom, dateTo, onUpdate]);

  const accountInfo = accounts.find(a => a.id === selectedId);

  const handleExportPDF = async () => {
    if (!statementRef.current) return;
    setIsExporting(true);
    try {
      const canvas = await html2canvas(statementRef.current, { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`كشف_حساب_${accountInfo?.name || 'فاروق'}_${new Date().toLocaleDateString('ar-IQ')}.pdf`);
    } catch (error) {
      showToast('حدث خطأ أثناء تصدير الملف الرقمي', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleStartEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setEditForm({ amount: tx.amount.toString(), date: tx.date, description: tx.description });
  };

  const handleDelete = (id: string) => {
    if (!isAdmin) return;
    setConfirmDelete({ isOpen: true, id });
  };

  const executeDelete = async () => {
    if (confirmDelete.id) {
      await db.deleteTransaction(confirmDelete.id);
      onUpdate();
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !editingTx) return;
    const amount = parseFloat(editForm.amount.replace(/,/g, '')) || 0;
    await db.updateTransaction(editingTx.id, { amount, date: editForm.date, description: editForm.description });
    setEditingTx(null);
    onUpdate();
  };

  const toggleShowAccountant = async () => {
    const newVal = !showAccountant;
    setShowAccountant(newVal);
    if (settings) {
      await db.saveSettings({ ...settings, showAccountantName: newVal });
    }
  };

  const [balancesByAccount, setBalancesByAccount] = useState<Record<string, number>>({});
  useEffect(() => {
    const fetchBalances = async () => {
      const bals: Record<string, number> = {};
      if (currency === 'ALL') {
        for (const cur of Object.values(Currency)) {
          bals[cur] = await db.getAccountBalance(selectedId, cur);
        }
      } else {
        bals[currency] = await db.getAccountBalance(selectedId, currency as Currency);
      }
      setBalancesByAccount(bals);
    };
    fetchBalances();
  }, [selectedId, currency, transactions, onUpdate]);

  if (loading && txs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 animate-pulse bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 transition-colors">
        <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-400 font-black text-xs uppercase tracking-widest leading-loose">جاري استخراج السجلات...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Header with Print Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 no-print">
        <div>
          <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <FileText className="text-emerald-600 dark:text-emerald-400" size={20} /> كشف الحساب
          </h2>
          <p className="text-slate-400 dark:text-slate-500 font-bold text-[10px] mt-0.5">عرض وتحليل حركات الحساب</p>
        </div>
        <div className="flex gap-2">
           <button 
             onClick={toggleShowAccountant} 
             className={`px-3 py-2 rounded-xl border transition-all flex items-center gap-2 font-black text-[10px] ${showAccountant ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-100 dark:border-blue-500/30 text-blue-600 dark:text-blue-400' : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-400 dark:text-slate-500'}`}
           >
             {showAccountant ? <Eye size={14} /> : <EyeOff size={14} />}
             {showAccountant ? 'ظاهر' : 'مخفي'}
           </button>
           <button onClick={() => window.print()} className="bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center gap-2 font-black text-[10px]">
             <Printer size={14} /> طباعة
           </button>
           <button 
             disabled={isExporting}
             onClick={handleExportPDF} 
             className={`bg-emerald-900 dark:bg-emerald-800 text-white px-3 py-2 rounded-xl shadow-lg shadow-emerald-900/10 flex items-center gap-2 font-black text-[10px] hover:bg-black dark:hover:bg-emerald-700 transition-all disabled:opacity-50`}
           >
             {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
             PDF
           </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm no-print space-y-4 transition-colors">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-1.5 lg:col-span-2">
            <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 px-1 uppercase tracking-widest">الحساب</label>
            <select className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-100 dark:border-slate-700 rounded-xl font-black text-[11px] outline-none" value={selectedId} onChange={e => setSelectedId(e.target.value)}>
              {accounts.filter(a => a.type !== 'EMPLOYEE_BOX' || isAdmin).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 px-1 uppercase tracking-widest">العملة</label>
            <select className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-100 dark:border-slate-700 rounded-xl font-black text-[11px] outline-none" value={currency} onChange={e => setCurrency(e.target.value as any)}>
              <option value="ALL">الكل</option>
              {Object.values(Currency).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 px-1 uppercase tracking-widest">من</label>
            <input type="date" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-100 dark:border-slate-700 rounded-xl font-bold text-[11px] outline-none" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 px-1 uppercase tracking-widest">إلى</label>
            <input type="date" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-100 dark:border-slate-700 rounded-xl font-bold text-[11px] outline-none" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>
        </div>
        <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={14} />
            <input className="w-full pr-10 pl-3 py-2.5 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-100 dark:border-slate-700 rounded-xl font-bold text-[11px] outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600" placeholder="بحث..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* Printable Area */}
      <div ref={statementRef} className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-md overflow-hidden print:border-none print:shadow-none transition-colors">
        <div className="bg-slate-900 dark:bg-black text-white p-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white rounded-2xl p-1.5 flex items-center justify-center shadow-lg border border-slate-100 shrink-0">
              <img src={APP_LOGO} alt="الفاروق" className="w-full h-full object-contain" crossOrigin="anonymous" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black tracking-tight">{accountInfo?.name}</h2>
                <span className="text-[9px] bg-white/10 px-2 py-0.5 rounded-full font-bold text-emerald-400">كشف حساب رسمي</span>
              </div>
              <div className="flex gap-2 mt-1">
                <span className="text-[8px] bg-white/10 px-2 py-0.5 rounded-full font-bold">من: {dateFrom}</span>
                <span className="text-[8px] bg-white/10 px-2 py-0.5 rounded-full font-bold">إلى: {dateTo}</span>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 w-full md:w-auto">
            {currency === 'ALL' ? (
              Object.values(Currency).map(cur => (
                <div key={cur} className="bg-white/5 p-3 rounded-xl border border-white/10 text-center min-w-[80px]">
                  <p className="text-[8px] font-black text-emerald-400 mb-0.5">{cur}</p>
                  <p className="text-xs font-black">{new Intl.NumberFormat('en-US').format(balancesByAccount[cur] || 0)}</p>
                </div>
              ))
            ) : (
              <div className="col-span-3 bg-emerald-600 dark:bg-emerald-700 p-4 rounded-xl text-center min-w-[200px]">
                <p className="text-[9px] font-black text-emerald-100 mb-1">الرصيد ({currency})</p>
                <p className="text-2xl font-black">{new Intl.NumberFormat('en-US').format(balancesByAccount[currency] || 0)}</p>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase border-b border-slate-100 dark:border-slate-800">
                <th className="px-4 py-3 w-16">Seq</th>
                <th className="px-4 py-3 w-28">التاريخ</th>
                <th className="px-4 py-3">التفاصيل</th>
                {currency === 'ALL' ? (
                  <>
                    <th className="px-2 py-3 text-center text-rose-700 bg-rose-50/30 dark:bg-rose-500/5 border-r border-slate-100 dark:border-slate-800">دينار (عليه)</th>
                    <th className="px-2 py-3 text-center text-emerald-700 bg-emerald-50/30 dark:bg-emerald-500/5 border-l border-slate-100 dark:border-slate-800">دينار (له)</th>
                    <th className="px-2 py-3 text-center text-rose-700 bg-rose-50/30 dark:bg-rose-500/5 border-r border-slate-100 dark:border-slate-800">دولار (عليه)</th>
                    <th className="px-2 py-3 text-center text-emerald-700 bg-emerald-50/30 dark:bg-emerald-500/5 border-l border-slate-100 dark:border-slate-800">دولار (له)</th>
                    <th className="px-2 py-3 text-center text-rose-700 bg-rose-50/30 dark:bg-rose-500/5 border-r border-slate-100 dark:border-slate-800">يورو (عليه)</th>
                    <th className="px-2 py-3 text-center text-emerald-700 bg-emerald-50/30 dark:bg-emerald-500/5 border-l border-slate-100 dark:border-slate-800">يورو (له)</th>
                  </>
                ) : (
                  <>
                    <th className="px-4 py-3 text-center text-rose-700 dark:border-slate-800 bg-rose-50/20 dark:bg-rose-500/5 font-black">مدين (عليه)</th>
                    <th className="px-4 py-3 text-center text-emerald-700 dark:border-slate-800 bg-emerald-50/20 dark:bg-emerald-500/5 font-black">دائن (له)</th>
                    <th className="px-4 py-3 text-center text-slate-900 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/50 font-black">الرصيد التراكمي</th>
                  </>
                )}
                <th data-html2canvas-ignore className="px-4 py-3 text-center no-print">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800 text-[11px] font-bold">
              {txs.length === 0 ? (
                <tr><td colSpan={10} className="py-20 text-center">
                  <div className="flex flex-col items-center gap-2 text-slate-200 dark:text-slate-800">
                    <Search size={40} />
                    <p className="text-[10px] italic text-slate-300 dark:text-slate-700">لا توجد حركات</p>
                  </div>
                </td></tr>
              ) : (
                txs.map(row => (
                  <tr key={row.id} className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-all group ${row.status === 'DELETED' ? 'opacity-40 grayscale bg-slate-50/50 dark:bg-slate-800/50' : ''}`}>
                    <td className="px-4 py-3 text-[9px] text-slate-300 dark:text-slate-600 font-black">#{row.seqId}</td>
                    <td className="px-4 py-3 text-[10px] whitespace-nowrap text-slate-500 dark:text-slate-400">{row.date}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-start gap-2">
                          {row.type === TransactionType.REMITTANCE && (
                            <span className="text-[7px] font-black bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 rounded uppercase flex items-center gap-1 shrink-0 mt-0.5">
                               <ArrowLeftRight size={8} /> حوالة
                            </span>
                          )}
                          <div className={`text-slate-800 dark:text-slate-200 leading-tight ${row.status === 'DELETED' ? 'line-through decoration-rose-500 decoration-2' : ''}`}>{row.description}</div>
                        </div>
                        {row.status === 'DELETED' && (
                          <span className="text-[8px] font-black text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-500/10 px-1.5 py-0.5 rounded w-fit animate-pulse">حركة محذوفة</span>
                        )}
                      </div>
                    </td>
                    
                    {currency === 'ALL' ? (
                      <>
                        <td className="px-2 py-3 text-center text-rose-600/70 font-black border-r border-slate-50 dark:border-slate-800 bg-rose-50/5">
                          {row.amounts[Currency.IQD].debit > 0 ? new Intl.NumberFormat('en-US').format(row.amounts[Currency.IQD].debit) : '-'}
                        </td>
                        <td className="px-2 py-3 text-center text-emerald-600/70 font-black border-l border-slate-50 dark:border-slate-800 bg-emerald-50/5">
                          {row.amounts[Currency.IQD].credit > 0 ? new Intl.NumberFormat('en-US').format(row.amounts[Currency.IQD].credit) : '-'}
                        </td>
                        <td className="px-2 py-3 text-center text-rose-600/70 font-black border-r border-slate-50 dark:border-slate-800 bg-rose-50/5">
                          {row.amounts[Currency.USD].debit > 0 ? new Intl.NumberFormat('en-US').format(row.amounts[Currency.USD].debit) : '-'}
                        </td>
                        <td className="px-2 py-3 text-center text-emerald-600/70 font-black border-l border-slate-50 dark:border-slate-800 bg-emerald-50/5">
                          {row.amounts[Currency.USD].credit > 0 ? new Intl.NumberFormat('en-US').format(row.amounts[Currency.USD].credit) : '-'}
                        </td>
                        <td className="px-2 py-3 text-center text-rose-600/70 font-black border-r border-slate-50 dark:border-slate-800 bg-rose-50/5">
                          {row.amounts[Currency.EUR].debit > 0 ? new Intl.NumberFormat('en-US').format(row.amounts[Currency.EUR].debit) : '-'}
                        </td>
                        <td className="px-2 py-3 text-center text-emerald-600/70 font-black border-l border-slate-50 dark:border-slate-800 bg-emerald-50/5">
                          {row.amounts[Currency.EUR].credit > 0 ? new Intl.NumberFormat('en-US').format(row.amounts[Currency.EUR].credit) : '-'}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3 text-center text-rose-600 dark:text-rose-400 font-black">
                          {row.amounts[currency as Currency].debit > 0 ? new Intl.NumberFormat('en-US').format(row.amounts[currency as Currency].debit) : '-'}
                        </td>
                        <td className="px-4 py-3 text-center text-emerald-600 dark:text-emerald-400 font-black">
                          {row.amounts[currency as Currency].credit > 0 ? new Intl.NumberFormat('en-US').format(row.amounts[currency as Currency].credit) : '-'}
                        </td>
                        <td className={`px-4 py-3 text-center font-black transition-all ${row.balance < 0 ? 'bg-rose-50/50 dark:bg-rose-500/10 text-rose-800 dark:text-rose-300' : 'bg-emerald-50/50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'}`}>
                          <div className="flex flex-col items-center">
                            <span className="text-[12px] tabular-nums">{new Intl.NumberFormat('en-US').format(Math.abs(row.balance))}</span>
                            <span className={`text-[7px] px-2 py-0.5 rounded-full mt-0.5 ${row.balance < 0 ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400' : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'}`}>
                              {row.balance < 0 ? 'عليه (مطلوب)' : 'له (فائض)'}
                            </span>
                          </div>
                        </td>
                      </>
                    )}
                    <td data-html2canvas-ignore className="px-4 py-3 text-center no-print">
                       <div className="flex items-center justify-center gap-1.5">
                         {showAccountant && (
                           <span className="text-[8px] text-slate-400 dark:text-slate-500 px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">{row.createdBy}</span>
                         )}
                         {isAdmin && row.status !== 'DELETED' && (
                           <div className="flex gap-1 transition-all opacity-0 group-hover:opacity-100">
                            <button onClick={() => handleStartEdit(row)} className="text-blue-400 hover:text-blue-600 dark:hover:text-blue-300 p-1.5 bg-blue-50 dark:bg-blue-500/10 rounded-lg"><Edit2 size={12}/></button>
                            <button onClick={() => handleDelete(row.id)} className="text-rose-300 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 bg-rose-50 dark:bg-rose-500/10 rounded-lg"><Trash2 size={12}/></button>
                           </div>
                         )}
                       </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Stats */}
        {txs.length > 0 && (
          <div className="bg-slate-50 dark:bg-slate-800/50 p-6 border-t border-slate-100 dark:border-slate-800 transition-colors">
            {currency === 'ALL' ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {Object.values(Currency).map(cur => {
                  const periodBalance = statsByCurrency[cur].credit - statsByCurrency[cur].debit;
                  const finalBalance = openingBalances[cur] + periodBalance;
                  return (
                    <div key={cur} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-3 transition-colors">
                      <p className="text-center text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest border-b dark:border-slate-800 pb-2">{cur}</p>
                      
                      <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 dark:text-slate-400">
                        <span>الرصيد السابق:</span>
                        <span className="tabular-nums">{new Intl.NumberFormat('en-US').format(Math.abs(openingBalances[cur]))} {openingBalances[cur] >= 0 ? 'له' : 'عليه'}</span>
                      </div>

                      <div className="flex justify-between items-center px-1 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <p className="text-[9px] font-black text-rose-500 dark:text-rose-400">عليه: {new Intl.NumberFormat('en-US').format(statsByCurrency[cur].debit)}</p>
                        <p className="text-[9px] font-black text-emerald-600 dark:text-emerald-400">له: {new Intl.NumberFormat('en-US').format(statsByCurrency[cur].credit)}</p>
                      </div>

                      <div className="pt-2 border-t dark:border-slate-800 flex justify-between items-center text-slate-900 dark:text-white">
                        <span className="text-[9px] font-black">الصافي النهائي:</span>
                        <p className={`text-md font-black ${finalBalance >= 0 ? 'text-emerald-900 dark:text-emerald-400' : 'text-rose-900 dark:text-rose-400'}`}>
                          {new Intl.NumberFormat('en-US').format(Math.abs(finalBalance))}
                          <span className="text-[8px] mr-1">{finalBalance >= 0 ? 'له' : 'عليه'}</span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
                  <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1">الرصيد السابق</p>
                  <p className={`text-sm font-black ${openingBalances[currency as Currency] >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                    {new Intl.NumberFormat('en-US').format(Math.abs(openingBalances[currency as Currency]))}
                    <span className="text-[8px] mr-1">{openingBalances[currency as Currency] >= 0 ? 'له' : 'عليه'}</span>
                  </p>
                </div>
                <div className="text-center p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
                  <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1">إجمالي السحوبات</p>
                  <p className="text-lg font-black text-rose-600 dark:text-rose-400">{new Intl.NumberFormat('en-US').format(statsByCurrency[currency as Currency].debit)}</p>
                </div>
                <div className="text-center p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
                  <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1">إجمالي الإيداعات</p>
                  <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{new Intl.NumberFormat('en-US').format(statsByCurrency[currency as Currency].credit)}</p>
                </div>
                <div className="text-center p-3 bg-emerald-900 dark:bg-emerald-800 text-white rounded-xl shadow-lg">
                  <p className="text-[8px] font-black text-emerald-300 uppercase mb-1">الرصيد الختامي</p>
                  <p className="text-lg font-black italic">
                    {new Intl.NumberFormat('en-US').format(Math.abs(openingBalances[currency as Currency] + (statsByCurrency[currency as Currency].credit - statsByCurrency[currency as Currency].debit)))}
                    <span className="text-[10px] mr-1">{(openingBalances[currency as Currency] + (statsByCurrency[currency as Currency].credit - statsByCurrency[currency as Currency].debit)) >= 0 ? 'له' : 'عليه'}</span>
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
        {/* Edit Modal */}
        {editingTx && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4 no-print">
            <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl animate-scaleIn border border-white/20 flex flex-col max-h-[90vh]">
              <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center shrink-0">
                <h3 className="text-xl font-black text-slate-900 dark:text-white">تعديل الحركة المالية</h3>
                <button onClick={() => setEditingTx(null)} className="p-2 bg-slate-50 dark:bg-slate-800 rounded-full text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-all"><X size={20}/></button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 pt-4">
                <form onSubmit={handleSaveEdit} className="space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">المبلغ الجديد</label>
                    <AmountInput 
                      className="w-full p-4 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-100 dark:border-slate-700 rounded-2xl font-black text-2xl text-center focus:ring-4 focus:ring-blue-500/10 outline-none"
                      value={editForm.amount}
                      onChange={v => setEditForm({...editForm, amount: v})}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">التاريخ</label>
                    <input 
                      type="date"
                      className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-100 dark:border-slate-700 rounded-2xl font-bold text-sm outline-none"
                      value={editForm.date}
                      onChange={e => setEditForm({...editForm, date: e.target.value})}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">البيان / ملاحظات</label>
                    <input 
                      className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 dark:text-white border border-slate-100 dark:border-slate-700 rounded-2xl font-bold text-sm outline-none"
                      value={editForm.description}
                      onChange={e => setEditForm({...editForm, description: e.target.value})}
                    />
                  </div>

                  <button type="submit" className="w-full py-4 bg-blue-900 dark:bg-blue-800 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-3 shadow-xl hover:bg-black dark:hover:bg-blue-700 transition-all">
                    <Save size={20} /> حفظ التعديلات
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={confirmDelete.isOpen}
        onClose={() => setConfirmDelete({ isOpen: false, id: null })}
        onConfirm={executeDelete}
        title="تأكيد حذف الحركة"
        message={UI.DELETE_CONFIRM}
      />
    </div>
  );
};

export default AccountStatement;
