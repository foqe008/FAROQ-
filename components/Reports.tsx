
import React, { useState, useMemo, useEffect } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User, Remittance, Transaction } from '../types';
import { APP_LOGO } from '../constants';
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  Calendar, 
  Search, 
  Send, 
  RefreshCw, 
  Download, 
  ArrowRightLeft,
  DollarSign,
  PieChart,
  Printer,
  ChevronDown
} from 'lucide-react';

const Reports: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'REMITTANCE' | 'EXCHANGE'>('REMITTANCE');
  const [dateFrom, setDateFrom] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  
  const [remittances, setRemittances] = useState<Remittance[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [rems, txs, s] = await Promise.all([
        db.getRemittances(),
        db.getTransactions(),
        db.getSettings()
      ]);
      setRemittances(rems);
      setTransactions(txs);
      setSettings(s);
      setLoading(false);
    };
    fetchData();
  }, []);

  // 1. Remittance Report Logic
  const remittanceReport = useMemo(() => {
    const filtered = remittances.filter(r => r.date >= dateFrom && r.date <= dateTo);
    
    let totalProfits = { [Currency.IQD]: 0, [Currency.USD]: 0, [Currency.EUR]: 0 };
    let totalVol = { [Currency.IQD]: 0, [Currency.USD]: 0, [Currency.EUR]: 0 };

    const items = filtered.map(r => {
      let profit = 0;
      if (r.type === 'OUTGOING') {
        profit = r.internalCommission;
      } else {
        // Incoming
        const netToCustomer = r.commissionPaidStatus === 'DEDUCTED' 
          ? r.amount - r.totalCommission 
          : r.amount;
        profit = r.amount - netToCustomer; // This captures any commission the office took from the incoming amount
      }
      
      totalProfits[r.currency] += profit;
      totalVol[r.currency] += r.amount;
      
      return { ...r, profit };
    });

    return { items, totalProfits, totalVol };
  }, [remittances, dateFrom, dateTo]);

  // 2. Exchange Report Logic
  const exchangeReport = useMemo(() => {
    if (!settings) return { items: [], totalProfitsIQD: 0, totalVolUSD: 0, totalVolEUR: 0 };
    // Exchange ops are stored as transactions
    const exchangeTxs = transactions.filter(t => 
      t.type === TransactionType.EXCHANGE && 
      t.status === 'COMPLETED' &&
      t.date >= dateFrom && 
      t.date <= dateTo
    );

    // Grouping into operations (house leg)
    const houseLegs = exchangeTxs.filter(t => t.description.includes('(داخل)') || t.description.includes('(خارج)'));

    let totalProfitsIQD = 0;
    let totalVolUSD = 0;
    let totalVolEUR = 0;

    const items = houseLegs.map(t => {
      const isIn = t.description.includes('(داخل)'); // BUY (Foreign In)
      const officialRate = settings.rates[t.currency].official;
      const rateUsed = t.rate || 1;
      
      let profit = 0;
      if (isIn) {
        // We bought foreign. Profit if we bought for less than official.
        profit = (officialRate - rateUsed) * t.amount;
      } else {
        // We sold foreign. Profit if we sold for more than official.
        profit = (rateUsed - officialRate) * t.amount;
      }

      totalProfitsIQD += profit;
      if (t.currency === Currency.USD) totalVolUSD += t.amount;
      if (t.currency === Currency.EUR) totalVolEUR += t.amount;

      return {
        id: t.id,
        date: t.date,
        type: isIn ? 'BUY' : 'SELL',
        currency: t.currency,
        amount: t.amount,
        rate: rateUsed,
        officialRate,
        profit,
        user: t.createdBy
      };
    });

    return { items, totalProfitsIQD, totalVolUSD, totalVolEUR };
  }, [transactions, settings, dateFrom, dateTo]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 animate-pulse bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 transition-colors">
        <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-400 font-black text-xs uppercase tracking-widest leading-loose">جاري تحليل البيانات وإصدار التقارير...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12 print:p-0">
      {/* Official Print Header */}
      <div className="hidden print:flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 bg-white rounded-xl p-1 border border-slate-200 flex items-center justify-center">
            <img src={APP_LOGO} alt="الفاروق" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">الفاروق للخدمات المالية والصيرفة</h1>
            <p className="text-[10px] font-bold text-slate-500">تقرير {activeSubTab === 'REMITTANCE' ? 'أرباح وعمليات الحوالات المالية' : 'أرباح وتداولات الصيرفة'}</p>
          </div>
        </div>
        <div className="text-left text-xs font-bold text-slate-600">
          <p>الفترة: من {dateFrom} إلى {dateTo}</p>
          <p className="text-[10px] text-slate-400">تاريخ التقرير: {new Date().toLocaleDateString('ar-IQ')}</p>
        </div>
      </div>

      {/* Header & Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-6 no-print transition-colors">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center shadow-sm">
            <PieChart size={32} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white">التقارير التحليلية</h2>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mt-1">تحليل الأرباح وحجم التداول</p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-2">من تاريخ</label>
            <input 
              type="date" 
              value={dateFrom} 
              onChange={e => setDateFrom(e.target.value)}
              className="px-5 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-bold text-xs outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-2">إلى تاريخ</label>
            <input 
              type="date" 
              value={dateTo} 
              onChange={e => setDateTo(e.target.value)}
              className="px-5 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-bold text-xs outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white transition-all"
            />
          </div>
          <button onClick={handlePrint} className="p-4 bg-slate-900 dark:bg-slate-700 text-white rounded-xl hover:bg-black dark:hover:bg-slate-600 transition-all shadow-lg active:scale-95">
            <Printer size={20} />
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-2 p-1 bg-slate-200/40 dark:bg-slate-800/40 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-700 w-fit no-print transition-colors">
        <button 
          onClick={() => setActiveSubTab('REMITTANCE')}
          className={`flex items-center gap-2 px-8 py-3 rounded-xl font-black text-xs transition-all ${activeSubTab === 'REMITTANCE' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
        >
          <ArrowRightLeft size={16} /> تقرير الحوالات
        </button>
        <button 
          onClick={() => setActiveSubTab('EXCHANGE')}
          className={`flex items-center gap-2 px-8 py-3 rounded-xl font-black text-xs transition-all ${activeSubTab === 'EXCHANGE' ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
        >
          <RefreshCw size={16} /> تقرير الصيرفة
        </button>
      </div>

      {activeSubTab === 'REMITTANCE' ? (
        <div className="space-y-6">
          {/* Remittance Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">إجمالي أرباح IQD</span>
                <div className="p-2 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg"><BarChart3 size={16} /></div>
              </div>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                {new Intl.NumberFormat('en-US').format(remittanceReport.totalProfits[Currency.IQD])}
                <span className="text-xs mr-2 opacity-40">د.ع</span>
              </h3>
            </div>
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">إجمالي أرباح USD</span>
                <div className="p-2 bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 rounded-lg"><DollarSign size={16} /></div>
              </div>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                {new Intl.NumberFormat('en-US').format(remittanceReport.totalProfits[Currency.USD])}
                <span className="text-xs mr-2 opacity-40">$</span>
              </h3>
            </div>
            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-xl shadow-slate-900/10 relative overflow-hidden group">
               <div className="relative z-10 flex flex-col justify-between h-full">
                  <span className="text-emerald-400 text-[10px] font-black uppercase tracking-widest mb-4">عدد الحوالات المنفذة</span>
                  <h3 className="text-5xl font-black">{remittanceReport.items.length}</h3>
                  <p className="text-slate-500 text-[10px] mt-2 font-bold uppercase tracking-widest">خلال الفترة المحددة</p>
               </div>
               <Send size={120} className="absolute -right-8 -bottom-8 text-white/5 group-hover:scale-110 transition-transform duration-700" />
            </div>
          </div>

          {/* Remittance Table */}
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-[10px] font-black uppercase text-slate-400 dark:text-slate-500">
                    <th className="px-8 py-6">التاريخ</th>
                    <th className="px-8 py-6">النوع</th>
                    <th className="px-8 py-6">المبلغ</th>
                    <th className="px-8 py-6">إجمالي العمولة</th>
                    <th className="px-8 py-6">عمولة الوكيل</th>
                    <th className="px-8 py-6 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/5">الربح الصافي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 font-bold text-xs text-slate-700 dark:text-slate-300">
                  {remittanceReport.items.length === 0 ? (
                    <tr><td colSpan={6} className="py-20 text-center text-slate-300 dark:text-slate-700 italic">لا توجد بيانات للفترة المحددة</td></tr>
                  ) : (
                    remittanceReport.items.map(r => (
                      <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-all">
                        <td className="px-8 py-4">{r.date}</td>
                        <td className="px-8 py-4">
                          <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black ${r.type === 'OUTGOING' ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-sky-100 dark:bg-sky-500/10 text-sky-700 dark:text-sky-400'}`}>
                            {r.type === 'OUTGOING' ? 'صادرة' : 'واردة'}
                          </span>
                        </td>
                        <td className="px-8 py-4">{new Intl.NumberFormat('en-US').format(r.amount)} {r.currency}</td>
                        <td className="px-8 py-4 text-slate-400 dark:text-slate-500">{new Intl.NumberFormat('en-US').format(r.totalCommission)}</td>
                        <td className="px-8 py-4 text-slate-400 dark:text-slate-500">{new Intl.NumberFormat('en-US').format(r.externalCommission)}</td>
                        <td className="px-8 py-4 text-emerald-600 dark:text-emerald-400 font-black bg-emerald-50/30 dark:bg-emerald-500/5">{new Intl.NumberFormat('en-US').format(r.profit)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Exchange Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
             <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">صافي الأرباح (د.ع)</span>
                <h3 className="text-3xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {new Intl.NumberFormat('en-US').format(exchangeReport.totalProfitsIQD)}
                </h3>
             </div>
             <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">حجم تداول USD</span>
                <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                  {new Intl.NumberFormat('en-US').format(exchangeReport.totalVolUSD)}
                </h3>
             </div>
             <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">حجم تداول EUR</span>
                <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                  {new Intl.NumberFormat('en-US').format(exchangeReport.totalVolEUR)}
                </h3>
             </div>
             <div className="bg-amber-600 dark:bg-amber-700 p-8 rounded-[2.5rem] text-white shadow-xl shadow-amber-600/20 relative overflow-hidden">
                <div className="relative z-10 h-full flex flex-col justify-between">
                   <span className="text-amber-200 text-[10px] font-black uppercase">عدد العمليات</span>
                   <h3 className="text-5xl font-black">{exchangeReport.items.length}</h3>
                </div>
                <RefreshCw size={100} className="absolute -right-4 -bottom-4 text-white/10 rotate-12" />
             </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-[10px] font-black uppercase text-slate-400 dark:text-slate-500">
                    <th className="px-8 py-6">التاريخ</th>
                    <th className="px-8 py-6">النوع</th>
                    <th className="px-8 py-6 text-center">العملة</th>
                    <th className="px-8 py-6">المبلغ</th>
                    <th className="px-8 py-6">سعر التنفيذ</th>
                    <th className="px-8 py-6">سعر التقييم (رسمي)</th>
                    <th className="px-8 py-6 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/5 text-left">الربح المقدر (IQD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 font-bold text-xs text-slate-700 dark:text-slate-300">
                  {exchangeReport.items.length === 0 ? (
                    <tr><td colSpan={7} className="py-20 text-center text-slate-300 dark:text-slate-700 italic">لا توجد بيانات للفترة المحددة</td></tr>
                  ) : (
                    exchangeReport.items.map(op => (
                      <tr key={op.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-all">
                        <td className="px-8 py-4">{op.date}</td>
                        <td className="px-8 py-4">
                           <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black ${op.type === 'BUY' ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-rose-100 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400'}`}>
                              {op.type === 'BUY' ? 'شراء' : 'بيع'}
                           </span>
                        </td>
                        <td className="px-8 py-4 text-center font-black">{op.currency}</td>
                        <td className="px-8 py-4">{new Intl.NumberFormat('en-US').format(op.amount)}</td>
                        <td className="px-8 py-4 tabular-nums">{new Intl.NumberFormat('en-US').format(op.rate)}</td>
                        <td className="px-8 py-4 opacity-40 tabular-nums">{new Intl.NumberFormat('en-US').format(op.officialRate)}</td>
                        <td className={`px-8 py-4 text-left font-black bg-emerald-50/30 dark:bg-emerald-500/5 ${op.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {new Intl.NumberFormat('en-US').format(Math.round(op.profit))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          
          <div className="bg-amber-50 dark:bg-amber-500/5 p-6 rounded-3xl border border-amber-100 dark:border-amber-900/30 flex items-start gap-4 transition-colors">
             <div className="p-2 bg-amber-100 dark:bg-amber-700 text-amber-700 dark:text-amber-100 rounded-xl"><DollarSign size={20} /></div>
             <div>
                <h4 className="text-sm font-black text-amber-900 dark:text-amber-100">كيفية احتساب أرباح الصيرفة</h4>
                <p className="text-xs font-bold text-amber-700/70 dark:text-amber-400/70 mt-1 leading-relaxed">
                  يتم احتساب الربح في هذا التقرير بمقارنة سعر التنفيذ للعملية مع (السعر الرسمي) المثبت في الإعدادات. 
                  <br/>
                  في حالة الشراء: الربح = (السعر الرسمي - سعر الشراء) × المبلغ.
                  <br/>
                  في حالة البيع: الربح = (سعر البيع - السعر الرسمي) × المبلغ.
                </p>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
