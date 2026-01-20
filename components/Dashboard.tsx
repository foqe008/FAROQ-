
import React, { useMemo, useState } from 'react';
import { db } from '../services/db';
import { Currency } from '../types';
import { MAIN_BOX_ID } from '../constants';
import { Wallet, TrendingUp, TrendingDown, Activity, Landmark, ShieldCheck } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line } from 'recharts';

const Dashboard: React.FC = () => {
  const [netCur, setNetCur] = useState<Currency>(Currency.USD);
  const balances = useMemo(() => db.getAccountBalances(MAIN_BOX_ID), []);
  const netWorth = useMemo(() => db.getNetWorth(netCur), [netCur]);
  const txs = db.getTransactions().slice(-6).reverse();

  const chartData = [
    { name: 'دينار', value: balances.IQD / 1000, color: '#10b981' },
    { name: 'دولار', value: balances.USD, color: '#0ea5e9' },
    { name: 'يورو', value: balances.EUR, color: '#8b5cf6' }
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Header Stats */}
      <div className="bg-emerald-950 rounded-[3rem] p-10 text-white relative overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div>
            <p className="text-emerald-400 font-black text-xs uppercase tracking-widest mb-2">إجمالي السيولة المقومة</p>
            <div className="flex items-baseline gap-4">
              <h2 className="text-6xl font-black">{new Intl.NumberFormat('en-US').format(Math.round(netWorth))}</h2>
              <select 
                className="bg-emerald-800 text-white border-none rounded-xl px-4 py-2 font-black text-sm outline-none"
                value={netCur}
                onChange={e => setNetCur(e.target.value as Currency)}
              >
                {Object.values(Currency).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <p className="text-emerald-500/60 text-xs mt-4 font-bold">بناءً على أسعار الشراء الحالية في الإعدادات</p>
          </div>
          <div className="flex gap-4">
            <div className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/10">
              <p className="text-[10px] text-emerald-300 font-black mb-1">عدد العمليات</p>
              <p className="text-2xl font-black">{db.getTransactions().length}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/10">
              <p className="text-[10px] text-emerald-300 font-black mb-1">الحسابات النشطة</p>
              <p className="text-2xl font-black">{db.getAccounts().length}</p>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl -mr-20 -mt-20" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative group overflow-hidden">
          <p className="text-xs font-black text-slate-400 uppercase mb-2">الدينار العراقي</p>
          <h3 className="text-3xl font-black text-emerald-600">{new Intl.NumberFormat('ar-IQ').format(balances.IQD)}</h3>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-black text-emerald-500 bg-emerald-50 w-fit px-3 py-1 rounded-full">
            <TrendingUp size={12} /> متوفر حالياً
          </div>
          <Landmark className="absolute -right-4 -bottom-4 text-emerald-50 opacity-50 group-hover:scale-110 transition-transform" size={100} />
        </div>
        
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative group overflow-hidden">
          <p className="text-xs font-black text-slate-400 uppercase mb-2">الدولار الأمريكي</p>
          <h3 className="text-3xl font-black text-sky-600">${new Intl.NumberFormat('en-US').format(balances.USD)}</h3>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-black text-sky-500 bg-sky-50 w-fit px-3 py-1 rounded-full">
            <TrendingUp size={12} /> متوفر حالياً
          </div>
          <ShieldCheck className="absolute -right-4 -bottom-4 text-sky-50 opacity-50 group-hover:scale-110 transition-transform" size={100} />
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative group overflow-hidden">
          <p className="text-xs font-black text-slate-400 uppercase mb-2">اليورو الأوروبي</p>
          <h3 className="text-3xl font-black text-violet-600">€{new Intl.NumberFormat('en-US').format(balances.EUR)}</h3>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-black text-violet-500 bg-violet-50 w-fit px-3 py-1 rounded-full">
            <TrendingUp size={12} /> متوفر حالياً
          </div>
          <Activity className="absolute -right-4 -bottom-4 text-violet-50 opacity-50 group-hover:scale-110 transition-transform" size={100} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
          <div className="flex justify-between items-center mb-10">
            <h4 className="text-xl font-black flex items-center gap-3"><Activity className="text-emerald-500" /> تحليل الأرصدة</h4>
            <span className="text-[10px] font-black text-slate-300 uppercase">مقارنة السيولة المتوفرة</span>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 800, fill: '#64748b' }} />
                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="value" radius={[15, 15, 15, 15]} barSize={60}>
                  {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
          <h4 className="text-xl font-black mb-8">أحدث القيود</h4>
          <div className="space-y-4">
            {txs.map(tx => (
              <div key={tx.id} className="flex items-center gap-4 p-5 bg-slate-50/50 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-colors">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${tx.amount > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  {tx.amount > 0 ? '+' : '-'}
                </div>
                <div className="flex-1">
                  <p className="text-xs font-black text-slate-800 line-clamp-1">{tx.description}</p>
                  <p className="text-[9px] font-bold text-slate-400 mt-1">{tx.date}</p>
                </div>
                <div className="text-left font-black text-xs">
                  {new Intl.NumberFormat('en-US').format(Math.abs(tx.amount))}
                  <span className="text-[10px] text-slate-400 mr-1">{tx.currency}</span>
                </div>
              </div>
            ))}
            {txs.length === 0 && <div className="text-center py-20 text-slate-300 italic text-sm">لا توجد حركات مؤخراً</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
