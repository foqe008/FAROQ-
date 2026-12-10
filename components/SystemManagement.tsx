
import React, { useState, useEffect } from 'react';
import { db } from '../services/db';
import { Session, BlockedItem } from '../types';
import { 
  ShieldAlert, 
  Activity, 
  Globe, 
  Smartphone, 
  Monitor, 
  Clock, 
  Ban, 
  Trash2, 
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Fingerprint
} from 'lucide-react';

const SystemManagement: React.FC = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [blocklist, setBlocklist] = useState<BlockedItem[]>([]);
  const [activeTab, setActiveTab] = useState<'SESSIONS' | 'BLOCKLIST'>('SESSIONS');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [s, b] = await Promise.all([db.getSessions(), db.getBlocklist()]);
      setSessions(s);
      setBlocklist(b);
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleBlock = async (value: string, reason: string = 'تعليق أمني') => {
    await db.blockItem({ 
      id: Math.random().toString(36).substr(2, 9),
      type: 'IP', 
      value, 
      reason,
      blockedAt: Date.now()
    });
    setBlocklist(await db.getBlocklist());
  };

  const handleUnblock = async (id: string) => {
    await db.unblockItem(id);
    setBlocklist(await db.getBlocklist());
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 animate-pulse bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 transition-colors">
        <div className="w-16 h-16 border-4 border-rose-500/20 border-t-rose-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-400 font-black text-xs uppercase tracking-widest leading-loose">جاري فحص السجلات الأمنية...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn min-h-[70vh] flex flex-col justify-center py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden transition-colors text-right">
        <div className="relative z-10">
          <h2 className="text-2xl font-black text-slate-800 dark:text-white flex items-center gap-3">
            <div className="p-2.5 bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-2xl shadow-sm">
              <ShieldAlert size={24} />
            </div>
            إدارة أمن النظام والمراقبة
          </h2>
          <p className="text-slate-400 dark:text-slate-500 font-bold text-[10px] mt-1 pr-14">متابعة سجلات الدخول وإدارة الوصول للأجهزة والـ IP</p>
        </div>

        <div className="flex gap-2 p-1 bg-slate-50 dark:bg-slate-800 rounded-2xl relative z-10 w-fit">
          <button 
            onClick={() => setActiveTab('SESSIONS')}
            className={`px-6 py-2.5 rounded-xl font-black text-xs transition-all flex items-center gap-2 ${activeTab === 'SESSIONS' ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-md transform scale-105' : 'text-slate-400 opacity-60'}`}
          >
            <Activity size={16} /> سجل الجلسات
          </button>
          <button 
            onClick={() => setActiveTab('BLOCKLIST')}
            className={`px-6 py-2.5 rounded-xl font-black text-xs transition-all flex items-center gap-2 ${activeTab === 'BLOCKLIST' ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-md transform scale-105' : 'text-slate-400 opacity-60'}`}
          >
            <Ban size={16} /> قائمة المحظورين
          </button>
        </div>
      </div>

      {activeTab === 'SESSIONS' ? (
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
          <div className="p-6 border-b border-slate-50 dark:border-slate-800">
            <h3 className="text-lg font-black flex items-center gap-2 dark:text-white"><Globe className="text-blue-500" size={20} /> آخر محاولات تسجيل الدخول</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-800/50 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                  <th className="px-6 py-4">المستخدم</th>
                  <th className="px-6 py-4">عنوان IP</th>
                  <th className="px-6 py-4">الجهاز / المتصفح</th>
                  <th className="px-6 py-4">وقت الدخول</th>
                  <th className="px-6 py-4 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                {sessions.map((s, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 font-black text-[10px]">
                           {s.username[0]}
                        </div>
                        <span className="font-black text-sm text-slate-900 dark:text-slate-200">{s.username}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {s.ip}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-slate-600 dark:text-slate-300">{s.deviceType}</span>
                        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 truncate max-w-[200px]" title={s.userAgent}>{s.userAgent}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                       <span className="text-xs font-black text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                         <Clock size={12} className="opacity-40" /> {new Date(s.loginAt).toLocaleString('ar-IQ')}
                       </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                       <button 
                         onClick={() => handleBlock(s.ip)}
                         className="p-2 bg-rose-50 dark:bg-rose-500/10 text-rose-500 dark:text-rose-400 hover:bg-rose-600 dark:hover:bg-rose-500 dark:hover:text-white rounded-xl transition-all shadow-sm group-hover:scale-110"
                         title="حظر عنوان IP"
                       >
                         <Ban size={16} />
                       </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {blocklist.length === 0 ? (
            <div className="col-span-full py-20 text-center bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-dashed border-slate-100 dark:border-slate-800 transition-colors">
               <CheckCircle2 className="mx-auto text-emerald-100 dark:text-emerald-950 mb-4" size={60} />
               <p className="text-slate-300 dark:text-slate-700 font-black text-lg">لا يوجد أجهزة محظورة حالياً</p>
            </div>
          ) : (
            blocklist.map(item => (
              <div key={item.id} className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm relative group overflow-hidden animate-scaleIn transition-colors">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-2xl">
                    <AlertTriangle size={24} />
                  </div>
                  <button 
                    onClick={() => handleUnblock(item.id)}
                    className="p-2 bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:bg-emerald-600 hover:text-white rounded-xl transition-all"
                    title="فك الحظر"
                  >
                    <RotateCcw size={16} />
                  </button>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-300 dark:text-slate-600 uppercase tracking-widest mb-1">IP Address</p>
                  <p className="text-xl font-black text-rose-600 dark:text-rose-400 font-mono tracking-tight">{item.value}</p>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between text-[10px] font-black text-slate-400 dark:text-slate-500 transition-colors">
                   <span className="flex items-center gap-1.5"><Clock size={12} /> {new Date(item.blockedAt).toLocaleDateString('ar-IQ')}</span>
                   <span className="bg-rose-50 dark:bg-rose-500/20 px-2 py-0.5 rounded-full text-[8px] text-rose-600 dark:text-rose-400">{item.reason || 'تعليق أمني'}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default SystemManagement;
