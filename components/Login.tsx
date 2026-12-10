
import React, { useState } from 'react';
import { User } from '../types';
import { APP_NAME, APP_LOGO } from '../constants';
import { ShieldCheck, Ban, Loader2, User as UserIcon, Lock } from 'lucide-react';
import { db } from '../services/db';

interface Props {
  onLogin: (u: User) => void;
}

const Login: React.FC<Props> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isBlocked, setIsBlocked] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const users = await db.getUsers();
      const user = users.find(u => 
        u.username.toUpperCase() === username.toUpperCase() && 
        u.password === password
      );

      if (user) {
        onLogin(user);
      } else {
        setError('اسم المستخدم أو كلمة المرور غير صحيحة');
      }
    } catch (err: any) {
      setError('حدث خطأ أثناء الاتصال. يرجى المحاولة لاحقاً.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (isBlocked) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden font-tajawal transition-colors" dir="rtl">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[3.5rem] p-12 shadow-2xl relative z-10 text-center animate-scaleIn border border-white/5">
          <div className="w-24 h-24 bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-rose-100/50 transition-colors">
            <Ban size={60} strokeWidth={2.5} />
          </div>
          <h2 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight mb-4 transition-colors">الدخول محظور!</h2>
          <div className="p-6 bg-rose-50 dark:bg-rose-500/10 rounded-3xl border border-rose-100 dark:border-rose-500/20 mb-8 transition-colors">
             <p className="text-rose-600 dark:text-rose-400 font-bold leading-relaxed">لقد تم حظر هذا الجهاز من الوصول إلى النظام لأسباب أمنية. يرجى مراجعة إدارة الفاروق للمحاسبة.</p>
          </div>
          <p className="text-[10px] font-black text-slate-300 dark:text-slate-600 uppercase tracking-widest leading-loose transition-colors">يرجى التواصل مع مسؤول النظام لفك الحظر عن عنوان الـ IP الخاص بك.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#052c20] dark:bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden font-tajawal transition-colors" dir="rtl">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-400/10 dark:bg-emerald-400/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-emerald-900/40 dark:bg-emerald-900/20 rounded-full blur-[100px]" />
      
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[3.5rem] p-10 md:p-12 shadow-2xl relative z-10 animate-scaleIn border border-white/20 dark:border-white/5 transition-colors">
        <div className="text-center mb-8">
          <div className="bg-white rounded-3xl p-3 shadow-xl border border-slate-100 max-w-[260px] mx-auto mb-4 transition-transform hover:scale-105 duration-300">
             <img 
               src={APP_LOGO} 
               alt="الفاروق للخدمات المالية والصيرفة" 
               className="w-full h-auto object-contain max-h-24 mx-auto"
             />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight transition-colors">الفاروق للخدمات المالية والصيرفة</h2>
          <p className="text-slate-400 dark:text-slate-500 font-bold text-xs mt-1.5 transition-colors">نظام إدارة الحسابات والصيرفة والحوالات</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-2 transition-colors">اسم المستخدم</label>
            <div className="relative">
              <UserIcon className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={20} />
              <input 
                required
                className="w-full pr-14 pl-6 py-5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold dark:text-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all outline-none"
                value={username}
                onChange={e => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-2 transition-colors">كلمة المرور</label>
            <div className="relative">
              <Lock className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={20} />
              <input 
                type="password"
                required
                className="w-full pr-14 pl-6 py-5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold dark:text-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all outline-none"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          </div>

          {error && <p className="text-center text-rose-500 font-black text-sm animate-pulse">{error}</p>}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-emerald-900 dark:bg-emerald-800 text-white py-6 rounded-2xl font-black text-xl shadow-2xl shadow-emerald-900/40 dark:shadow-none hover:bg-black transition-all active:scale-95 transform mt-4 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            {loading ? <Loader2 className="animate-spin" size={24} /> : 'دخول النظام'}
          </button>
        </form>

        <div className="mt-12 pt-8 border-t border-slate-50 dark:border-slate-800 text-center transition-colors">
          <p className="text-[10px] font-black text-slate-300 dark:text-slate-600 uppercase tracking-widest leading-relaxed">بواسطة نظام الفاروق المتطور © 2026</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
